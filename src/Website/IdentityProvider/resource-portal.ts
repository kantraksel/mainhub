import { Request, Response, Router } from 'express';
import validators from '../../Systems/validators.js';
import IdentityProviderPortal from './identity-portal.js';
import AccountStore from '../Stores/AccountStore.js';
import RouteLimit from '../../Systems/Rate/route-limit.js';
import config from '../../config.js';

export default class ResourcePortal {
    private idProvider: IdentityProviderPortal;
    private store: AccountStore;
    private endpointLimit: RouteLimit;

    public constructor(apiRouter: Router, accountStore: AccountStore, idProviderPortal: IdentityProviderPortal) {
        this.idProvider = idProviderPortal;
        this.store = accountStore;

        apiRouter.get('/user/:service', this.onCurrentUser.bind(this));

        this.endpointLimit = new RouteLimit(config.apiLimits.endpointLimiter);
        logger.info('Constructed ResourcePortal');
    }

    private async onCurrentUser(req: Request, res: Response): Promise<void> {
        if (!await this.endpointLimit.consumeAccess(req, res)) {
            return;
        }

        const accountId = await this.idProvider.getAccountId(req);
        if (accountId == null) {
            await res.rateLimit!.consumeError(req, res, 401);
            return;
        }

        const { service } = req.params as { service: string };
        if (!validators.isServiceNameValid(service)) {
            await res.rateLimit!.consumeError(req, res, 400);
            return;
        }

        const account = await this.store.getAccount(accountId);
        if (!account) {
            await res.rateLimit!.consumeError(req, res, 400);
            return;
        }
        const connId = account.connections.get(service);
        if (!connId || connId.length == 0) {
            await res.rateLimit!.consumeError(req, res, 400);
            return;
        }

        const user = { service, userId: connId };
        res.status(200).send(user);
    }
}
