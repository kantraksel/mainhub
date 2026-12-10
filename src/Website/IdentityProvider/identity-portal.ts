import { Request, Response, Router } from 'express';
import validators from '../../Systems/validators.js';
import TokenStore from '../Stores/TokenStore.js';
import * as crypto from '../../Systems/crypto.js';
import RouteLimit from '../../Systems/Rate/route-limit.js';
import * as tokens from './tokens.js';
import config from '../../config.js';
import { urlencodedBody } from '../../Systems/dynamic-bodies.js'; 
import ApplicationStore from '../Stores/ApplicationStore.js';
import { ProxyPath } from '../../Main/proxy-router.js';

interface AuthRequest {
    response_type?: string;
    client_id?: string;
    scope?: string;
    redirect_uri?: string;
    state?: string;
}

interface TokenRequest {
    client_id?: string;
    client_secret?: string;
    grant_type?: string;
    code?: string;
    refresh_token?: string;
    redirect_uri?: string;
}

interface TokenRevokeRequest {
    client_id?: string;
    client_secret?: string;
    token?: string;
}

export default class IdentityProviderPortal {
    private store: TokenStore;
    private appStore: ApplicationStore;
    private accessKey: Uint8Array;
    private refreshKey: Uint8Array;
    private codeKey: Uint8Array;
    private authorizeLimit: RouteLimit;
    private tokenLimit: RouteLimit;
    private tokenRevokeLimit: RouteLimit;
    private cleanTask: NodeJS.Timeout;

    private codeExpiresIn: number;
    private tokenExpiresIn: number;

    public constructor(api: Router, tokenStore: TokenStore, appStore: ApplicationStore) {
        this.store = tokenStore;
        this.appStore = appStore;

        this.codeExpiresIn = config.identityProvider.codeExpiresIn;
        this.tokenExpiresIn = config.identityProvider.tokenExpiresIn;

        api.get('/oauth/authorize', this.onAuthorize.bind(this));
        api.post('/oauth/token', urlencodedBody(this.onToken.bind(this)));
        api.post('/oauth/token/revoke', urlencodedBody(this.onTokenRevoke.bind(this)));

        this.accessKey = this.loadKey(process.env.IP_ACCESS_SECRET);
        this.refreshKey = this.loadKey(process.env.IP_REFRESH_SECRET);
        this.codeKey = this.loadKey(process.env.IP_CODE_SECRET);
        this.authorizeLimit = new RouteLimit(config.apiLimits.endpointLimiter);
        this.tokenLimit = new RouteLimit(config.apiLimits.endpointLimiter);
        this.tokenRevokeLimit = new RouteLimit(config.apiLimits.endpointLimiter);

        this.cleanTask = setInterval(() => this.cleanStores(), config.identityProvider.checkInterval);

        logger.info('Constructed IdentityProviderPortal');
    }

    public shutdown(): void {
        clearInterval(this.cleanTask);
        logger.info('Cancelled clean task (IdentityProviderPortal)');
    }

    private async onAuthorize(req: Request, res: Response): Promise<void> {
        if (!await this.authorizeLimit.consumeAccess(req, res)) {
            return;
        }

        if (!req.session.ACCOUNT) {
            if (!await res.rateLimit!.consumeError(req, res)) {
                return;
            }

            const params = new URLSearchParams();
            params.append('redirect_to', `${ProxyPath}${req.originalUrl}`);
            res.redirect(`/?${params.toString()}`);
            return;
        }

        const request = req.query as AuthRequest;
        if (!validators.isAuthRequestValid(request)) {
            if (!await res.rateLimit!.consumeError(req, res)) {
                return;
            }
            res.redirect('/');
            return;
        }

        const app = await this.appStore.getApplication(request.client_id!);
        if (!app) {
            if (!await res.rateLimit!.consumeError(req, res)) {
                return;
            }
            res.redirect('/');
            return;
        }

        if (!crypto.compare(app.redirect_uri, request.redirect_uri)) {
            if (!await res.rateLimit!.consumeError(req, res)) {
                return;
            }
            res.redirect('/');
            return;
        }

        const code = tokens.generateToken(this.codeKey, app.id);
        if (!code) {
            res.status(500).send();
            return;
        }

        const codeInfo = {
            id: app.id,
            uid: code.uid,
            scope: request.scope!,
            expires: Math.ceil(Date.now() / 1000) + this.codeExpiresIn,
            accountId: req.session.ACCOUNT.id,
            refreshValid: false,
        };
        await this.store.addCode(codeInfo);

        let state = '';
        if (request.state != null) {
            state = `&state=${request.state}`;
        }
        res.redirect(`${request.redirect_uri}?code=${code.token}${state}`);
    }

    private async onToken(req: Request, res: Response): Promise<void> {
        if (!await this.tokenLimit.consumeAccess(req, res)) {
            return;
        }

        if (!req.is('application/x-www-form-urlencoded')) {
            await res.rateLimit!.consumeError(req, res, 400);
            return;
        }

        const request = req.body as TokenRequest;
        if (!validators.isTokenRequestValid(request)) {
            await res.rateLimit!.consumeError(req, res, 400);
            return;
        }

        const app = await this.appStore.getApplication(request.client_id!);
        if (!app) {
            await res.rateLimit!.consumeError(req, res, 401);
            return;
        }

        if (!crypto.compare(app.secret, request.client_secret)) {
            await res.rateLimit!.consumeError(req, res, 401);
            return;
        }

        if (!crypto.compare(app.redirect_uri, request.redirect_uri)) {
            await res.rateLimit!.consumeError(req, res, 400);
            return;
        }

        let authSource;
        if (request.grant_type === 'authorization_code') {
            const token = tokens.decryptToken(request.code!, this.codeKey);
            if (!token || token.id != app.id) {
                await res.rateLimit!.consumeError(req, res, 400);
                return;
            }
            const code = await this.store.getDeleteCode(token);
            if (!code) {
                await res.rateLimit!.consumeError(req, res, 400);
                return;
            }

            if (code.expires <= (Date.now() / 1000)) {
                await res.rateLimit!.consumeError(req, res, 400);
                return;
            }

            authSource = code;
        } else if (request.grant_type == 'refresh_token') {
            const token = tokens.decryptToken(request.refresh_token!, this.refreshKey);
            if (!token || token.id != app.id) {
                await res.rateLimit!.consumeError(req, res, 400);
                return;
            }
            const refreshInfo = await this.store.getToken(token);
            if (!refreshInfo) {
                await res.rateLimit!.consumeError(req, res, 400);
                return;
            }
            // non-RFC behaviour - revoke access token with refresh token
            await this.store.deleteToken(refreshInfo);

            authSource = refreshInfo;
        } else {
            await res.rateLimit!.consumeError(req, res, 400);
            return;
        }
        
        const pair = tokens.generateTokenPair(this.accessKey, this.refreshKey, app.id);
        if (!pair) {
            res.status(500).send();
            return;
        }

        const expiresIn = this.tokenExpiresIn;
        const tokenInfo = {
            id: app.id,
            uid: pair.uid,
            accountId: authSource.accountId,
            scope: authSource.scope,
            expires: Math.ceil(Date.now() / 1000) + expiresIn,
            refreshValid: true,
        };
        await this.store.addToken(tokenInfo);

        const response = {
            token_type: 'Bearer',
            access_token: pair.accessToken,
            refresh_token: pair.refreshToken,
            scope: tokenInfo.scope,
            expires_in: expiresIn,
        };
        res.status(200).send(response);
    }

    private async onTokenRevoke(req: Request, res: Response): Promise<void> {
        if (!await this.tokenRevokeLimit.consumeAccess(req, res)) {
            return;
        }

        if (!req.is('application/x-www-form-urlencoded')) {
            await res.rateLimit!.consumeError(req, res, 400);
            return;
        }

        const request = req.body as TokenRevokeRequest;
        if (!validators.isTokenRevokeRequestValid(request)) {
            await res.rateLimit!.consumeError(req, res, 400);
            return;
        }

        const app = await this.appStore.getApplication(request.client_id!);
        if (!app) {
            await res.rateLimit!.consumeError(req, res, 401);
            return;
        }

        if (!crypto.compare(app.secret, request.client_secret)) {
            await res.rateLimit!.consumeError(req, res, 401);
            return;
        }

        let token = tokens.decryptToken(request.token!, this.accessKey);
        if (!token) {
            token = tokens.decryptToken(request.token!, this.refreshKey);
            if (!token) {
                res.status(200).send();
                return;
            }
        }
        if (app.id != token.id) {
            res.status(200).send();
            return;
        }

        const info = await this.store.getToken(token);
        if (!info) {
            res.status(200).send();
            return;
        }

        await this.store.deleteToken(info);
        res.status(200).send();
    }

    public async getAccountId(req: Request): Promise<number | null> {
        const auth = tokens.getTokenFromHeader(req.header('Authorization'));
        if (!auth || !validators.isHeaderTokenValid(auth)) {
            return null;
        }

        const token = tokens.decryptToken(auth.token, this.accessKey);
        if (!token) {
            return null;
        }
        
        const access = await this.store.getToken(token);
        if (!access) {
            return null;
        }

        if (access.expires <= Math.ceil(Date.now() / 1000)) {
            await this.store.deleteToken(access);
            return null;
        }

        return access.accountId;
    }

    private loadKey(key?: string): Uint8Array {
        try {
            if (!key)
                throw new Error('Secret key not specified');
            const secret = crypto.fromBase64(key);
            if (secret.length != crypto.SECRET_KEY_SIZE)
                throw new Error(`Invalid secret key size - expected ${crypto.SECRET_KEY_SIZE}, got ${secret.length}`);
            return secret;
        } catch (err) {
            console.error('Invalid secret key');
            throw err;
        }
    }

    private async cleanStores(): Promise<void> {
        await this.store.deleteExpiredTokens();
    }
}
