import express, { Application, NextFunction, Request, Response, Router } from 'express';
import helmet from 'helmet';
import http from 'http';
import session from 'express-session';
import config from '../config.js';
import morgan from 'morgan';
import AppDatabase from '../Systems/database.js';
import * as rfs from 'rotating-file-stream';
import { rateLimitMiddleware } from '../Systems/Rate/rate-limit.js';
import RateLimitGlobal from '../Systems/Rate/rate-limit-global.js';
import proxyRouter from './proxy-router.js';
import HybridStore from './hybrid-store.js';
import ejs from 'ejs';

export default class AppServer {
    public app: Router;
    public server: http.Server;
    private sessionStore: HybridStore;

    public constructor(database: AppDatabase) {
        this.sessionStore = new HybridStore(database);

        const { app, router } = this.createApp(database);
        
        if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 44) {
            throw new Error('SESSION_SECRET is too short - at least 44 chars required');
        }

        router.use(session({
            resave: false,
            saveUninitialized: false,
            secret: process.env.SESSION_SECRET,
            name: config.session.cookie,
            store: this.sessionStore,
            cookie: {
                secure: config.session.secure,
                httpOnly: true,
                maxAge: config.session.maxAge,
            },
        }));

        this.app = router;
        this.server = http.createServer(app);
    }

    private createApp(database: AppDatabase): {app: Application, router: Router} {
        // configure app
        const app: Application = express();
        app.disable('x-powered-by');
        app.set('trust proxy', config.proxy.enable);
        app.engine('html', ejs.renderFile);
        app.set('views', config.frontend.ejs);
        app.set('view engine', 'html'); //add .html extension in render()

        // add middlewares: ip cache, logging, header setup, rate limit, session
        app.use((req: Request, res, next) => {
            req.clientIp = req.ip;
            if (!req.clientIp) {
                logger.error('502 Bad Gateway Config - no ip address associated with the request');
                res.status(502).send("502 Bad Gateway Config");
            } else {
                next();
            }
        });

        morgan.token('sessionId', (req) => {
            const express = req as Request as { sessionID?: string };
            return express.sessionID ?? '-';
        });

        app.use(morgan(config.logs.format, {
            stream: rfs.createStream(config.logs.accessFile, {
                interval: config.logs.fileRotateInterval,
                compress: 'gzip',
            }),
        }));
        app.use(morgan(config.logs.format, {
            skip: (_, res) => { return res.statusCode < 400 || res.statusCode == 404; },
            stream: rfs.createStream(config.logs.errorFile, {
                interval: config.logs.fileRotateInterval,
                compress: 'gzip',
            }),
        }));

        app.use(helmet(config.helmet));
        app.use(rateLimitMiddleware(new RateLimitGlobal(database)));
        const router = proxyRouter(app);

        app.use((_req: Request, res: Response, _next: NextFunction) => {
            logger.error('502 Bad Gateway Config - request path does not match proxy path');
            res.status(502).send("502 Bad Gateway Config");
        });
        app.use((err: Error, req: Request, res: Response, _next: NextFunction) => {
            logger.logError(err, req.clientIp);
            res.status(500).send('500 Internal Server Error');
        });
        return { app, router };
    }

    public listen(): void {
        // endpoint not found, must be set up at very least point
        this.app.use((_req: Request, res: Response, _next: NextFunction) => {
            res.status(404).send("404 Not Found");
        });

        this.server.listen(config.server.port, config.server.ip);
        logger.info(`Listening on ${config.server.ip}:${config.server.port}`);
    }

    public async stop(): Promise<void> {
        await new Promise<void>((resolve, reject) => {
            this.server.close((err) => {
                if (err != null) {
                    reject(err);
                } else {
                    resolve();
                }
            });
        });

        this.sessionStore.close();
    }
}
