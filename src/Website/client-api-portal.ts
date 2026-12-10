import { Request, Response, Router } from 'express';
import RouteLimit from '../Systems/Rate/route-limit.js';
import config from '../config.js';
import ApplicationStore from './Stores/ApplicationStore.js';

export default class ClientApiPortal {
    private appStore: ApplicationStore;
    private endpointLimit: RouteLimit;

    public constructor(apiRouter: Router, appStore: ApplicationStore) {
        this.appStore = appStore;

        apiRouter.get('/client/user', this.onGetUser.bind(this));

        this.endpointLimit = new RouteLimit(config.apiLimits.endpointLimiter);
        logger.info('Constructed ClientApiPortal');
    }

    private async onGetUser(req: Request, res: Response): Promise<void> {
        if (!await this.endpointLimit.consumeAccess(req, res)) {
            return;
        }

        const user = req.session.ACCOUNT;
        if (!user) {
            await res.rateLimit!.consumeError(req, res, 401);
            return;
        }

        const serviceNames = Array.from(user.connections.keys());
        const apps = await this.appStore.getApplications({ id2: { $in: serviceNames }});
        if (!apps) {
            await res.rateLimit!.consumeError(req, res, 500);
            return;
        }

        const result = {
            id: user.id,
            eid: user.eid,
            name: user.name,
            createTime: user.createTime,
            connections: user.connections,
            sessions: user.sessions,
            services: apps.map(app => ({ name: app.name, link: app.login_url })),
        };

        const str = JSON.stringify(result, (_key: string, value: unknown) => {
            if (value instanceof Map) {
                const obj: Record<string, unknown> = {};
                value.forEach((value: unknown, key: string) => {
                    obj[key] = value;
                });
                return obj;
            }

            return value;
        });
        res.contentType('application/json').status(200).send(str);
    }
}
