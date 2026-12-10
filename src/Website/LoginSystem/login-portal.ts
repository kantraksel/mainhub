import { Request, Response, Router } from 'express';
import AccountStore from '../Stores/AccountStore.js';
import LoginError from './login-error.js';
import { random } from '../../Systems/crypto.js';
import validators from '../../Systems/validators.js';
import IdentityAuth from '../../Systems/Discord/IdentityAuth.js';
import RouteLimit from '../../Systems/Rate/route-limit.js';
import { RootPath } from '../../Main/proxy-router.js';
import config from '../../config.js';

export default class LoginPortal {
    private discord: IdentityAuth;
    private accountStore: AccountStore;
    private authorizeLimit: RouteLimit;

    public constructor(app: Router, accountStore: AccountStore) {
        if (!process.env.DISCORD_SECRET || process.env.DISCORD_SECRET.length < 22) {
            throw new Error('DISCORD_SECRET is too short - expected at least 22 characters');
        }

        this.discord = new IdentityAuth(config.discord.id, process.env.DISCORD_SECRET, `${RootPath}/authorize`);
        this.accountStore = accountStore;

        app.get('/login', this.onLogin.bind(this));
        app.get('/authorize', this.onAuthorize.bind(this));
        app.get('/logout', this.onLogout.bind(this));

        this.authorizeLimit = new RouteLimit(config.discord.authorizeLimit);
        logger.info('Constructed LoginPortal');
    }

    private onLogin(req: Request, res: Response): void {
        if (req.session.ACCOUNT) {
            res.redirect('/');
            return;
        }

        req.session.AUTH_ERROR = null;

        const id = random(22);
        req.session.AUTH_STATE = id;
        this.discord.request(id, res);
    }

    private async onAuthorize(req: Request, res: Response): Promise<void> {
        if (!await this.authorizeLimit.consumeAccess(req, res)) {
            return;
        }

        if (req.session.ACCOUNT || req.session.AUTH_ERROR) {
            res.redirect('/');
            return;
        }

        if (!req.session.AUTH_STATE || !validators.isQueryValid(req.query)) {
            if (!await res.rateLimit!.consumeError(req, res)) {
                return;
            }
            req.session.AUTH_ERROR = new LoginError(null, false);
            res.redirect('/');
            return;
        }
        
        const result = await this.discord.response(req, req.session.AUTH_STATE);
        if (result?.object) {
            // for some reason snowflakes contain comma
            result.object.id = result.object.id.replace(/,/g, '');

            if (await this.accountStore.login(req.session, result.object.id)) {
                logger.info(`[${req.sessionID}] ${req.session.ACCOUNT!.eid} authenticated successfully`);
            } else {
                req.session.AUTH_ERROR = new LoginError(null, true);
            }
        } else {
            req.session.AUTH_ERROR = new LoginError(result, false);
        }

        if (req.session.AUTH_ERROR && !req.session.AUTH_ERROR.cancelByUser) {
            if (!await res.rateLimit!.consumeError(req, res)) {
                return;
            }

            if (result) {
                let id;
                if (result.object) {
                    id = result.object.id;
                } else {
                    id = req.clientIp!;
                }
                logger.warn(`${id} tried to authenticate: ${req.session.AUTH_ERROR.type} ${req.session.AUTH_ERROR.code} ${req.session.AUTH_ERROR.statusCode}`);
            }
        }
        res.redirect('/');
    }

    private onLogout(req: Request, res: Response): void {
        const account = req.session.ACCOUNT;
        if (this.accountStore.logout(req.session)) {
            logger.info(`[${req.sessionID}] ${account!.eid} logged out`);
        }

        req.session.AUTH_ERROR = null;
        res.redirect('/');
    }
}
