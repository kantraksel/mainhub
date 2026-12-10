import { Application, NextFunction, Request, Response, Router } from 'express';
import config from '../config.js';

function proxyMiddleware(_req: Request, res: Response, next: NextFunction): void {
    const orig = res.redirect;

    res.redirect = (param1: unknown, param2?: unknown): void => {
        let url: string;
        let status = 302;
        if (typeof(param1) == 'string') {
            url = param1;
        } else if (typeof(param1) == 'number' && typeof(param2) == 'string') {
            url = param2;
            status = param1;
        } else {
            throw new TypeError('proxyRedirect: Invalid params');
        }

        if (!url.startsWith('/')) {
            orig.call(res, status, url);
        } else {
            orig.call(res, status, `${config.proxy.path}${url}`);
        }
    };
    next();
}

function proxyRouter(app: Application): Router {
    // eslint-disable-next-line new-cap
    const r = Router();
    
    app.use(config.proxy.path, r);
    r.use(proxyMiddleware);
    logger.info(`Set proxy to ${config.proxy.path}`);
    return r;
}

function stubRouter(app: Application): Router {
    // eslint-disable-next-line new-cap
    const r = Router();
    
    app.use(r);
    logger.info('Proxy is disabled');
    return r;
}

let ProxyRouter = stubRouter;
let ProxyPath = '';
let RootPath = config.server.friendlyHost as string;
// eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
if (config.proxy.enable) {
    ProxyRouter = proxyRouter;
    ProxyPath = config.proxy.path;
    RootPath = `${config.proxy.host}${config.proxy.path}`;
}

export default ProxyRouter;
export { ProxyPath, RootPath };
