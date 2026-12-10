import { OAuth2API, RESTPostOAuth2AccessTokenResult, RESTPostOAuth2AccessTokenURLEncodedData } from '@discordjs/core';
import { REST, makeURLSearchParams } from '@discordjs/rest';
import { Request, Response } from 'express';
import AuthorizationError from './AuthorizationError.js';
import { compare } from '../crypto.js';

interface ResponseQuery {
    code?: string;
    state?: string;
    error?: string;
    error_description?: string;
}

interface DiscordUser {
    discriminator: string;
    id: string;
    username: string;
}

interface AuthInfo {
    object?: DiscordUser,
    error?: Error,
    cancelled: boolean
}

export default class IdentityAuth {
    private rest: REST;
    private oauth: OAuth2API;

    private id: string;
    private secret: string;
    private callback: string;

	public constructor(id: string, secret: string, callback: string) {
        this.rest = new REST();
        this.oauth = new OAuth2API(this.rest);

        this.id = id;
        this.secret = secret;
        this.callback = callback;
	}

	public request(requestId: string, res: Response): void {
		res.redirect(this.oauth.generateAuthorizationURL({
            state: requestId,
            client_id: this.id,
            redirect_uri: this.callback,
            response_type: 'code',
            scope: 'identify',
        }));
	}

	public async response(req: Request, requestId: string): Promise<AuthInfo | null> {
		const { code, state, error, error_description } = req.query as ResponseQuery;

		if (!compare(requestId, state)) {
			return null;
		}

		const result: AuthInfo = {
			cancelled: false,
		};

		if (error != null) {
			result.error = new AuthorizationError(error, error_description);
			result.cancelled = error === 'access_denied';
		} else if (code != null) {
			try {
                let response = await this.tokenExchange({
                    code,
                    client_id: this.id,
                    client_secret: this.secret,
                    grant_type: 'authorization_code',
                    redirect_uri: this.callback,
                });
                if (response.scope !== 'identify') {
                    result.error = new AuthorizationError('access_denied', 'User granted access for different scopes than expected');
                } else {
                    result.object = await this.getUser(response.access_token);
                }
			} catch (error: unknown) {
				result.error = error as Error;
			}
		} else {
			return null;
		}
		return result;
	}

    private async tokenExchange(data: Required<RESTPostOAuth2AccessTokenURLEncodedData>): Promise<RESTPostOAuth2AccessTokenResult> {
        return this.rest.post('/oauth2/token', {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: makeURLSearchParams(data),
            passThroughBody: true,
            auth: false,
        }) as Promise<RESTPostOAuth2AccessTokenResult>;
    }

    private async getUser(accessToken: string): Promise<DiscordUser> {
        return await this.rest.get('/users/@me', {
            auth: false,
            headers: {
                'Authorization': `Bearer ${accessToken}`,
            },
        }) as DiscordUser;
    }
}
