import { readFile } from 'fs';
import { NextFunction, Request, Response, Router, static as staticFiles } from 'express';
import config from '../config.js';
import validators from '../Systems/validators.js';
import { ProxyPath } from '../Main/proxy-router.js';
import ApplicationStore from './Stores/ApplicationStore.js';

interface ManifestEntry {
    file: string;
    name: string;
    src?: string;
    isEntry?: boolean;
    imports?: string[];
    dynamicImports?: string[];
    css?: string[];
}

interface SiteInfo {
    scripts: string[];
    site: string;
    styles: string[];
}

interface PersonalQuery {
    service?: string;
}

export default class ReactPortal {
    private mainInfo?: SiteInfo;
    private appStore: ApplicationStore;

    public constructor(app: Router, appStore: ApplicationStore) {
        this.appStore = appStore;
    
        this.loadManifest();
        this.registerHandlers(app);
        logger.info('Constructed ReactPortal');
    }

    private loadManifest(): void {
        readFile(config.frontend.reactManifest, 'utf-8', (err: unknown, data: string) => {
            if (err) throw (err as Error);

            const obj = JSON.parse(data) as Record<string, ManifestEntry>;
            this.mainInfo = this.resolveEntry(obj, 'index.html');
        });
    }

    private resolveEntry(manifest: Record<string, ManifestEntry>, file: string): SiteInfo {
        const entry = manifest[file];
        const object = {
            scripts: [] as string[],
            site: entry.file,
            styles: [] as string[],
        };

        if (entry.css && entry.css.length > 0) {
            for (let i = 0; i < entry.css.length; i++) {
                object.styles.push(entry.css[i]);
            }
        }

        if (entry.imports && entry.imports.length > 0) {
            for (let i = 0; i < entry.imports.length; i++) {
                let addon = manifest[entry.imports[i]];
                object.scripts.push(addon.file);

                if (addon.css && addon.css.length > 0) {
                    for (let i = 0; i < addon.css.length; i++) {
                        object.styles.push(addon.css[i]);
                    }
                }
            }
        }

        return object;
    }

    private registerHandlers(app: Router): void {
        app.use('/assets', staticFiles(config.frontend.react, {
            dotfiles: 'ignore',
            extensions: false,
            fallthrough: true,
            index: false,
            redirect: true,
        }));
    
        app.get('/', this.onGetIndex.bind(this));
        app.get('/dashboard{/*path}', this.onGetDashboard.bind(this));
        app.get('/personal/', this.onGetPersonal.bind(this));

        app.use((_req: Request, res: Response, _next: NextFunction) => {
            this.sendErrorPage(res, 404, 'Not Found');
        });

        app.use((err: Error, req: Request, res: Response, _next: NextFunction) => {
            logger.logError(err, req.clientIp);
            this.sendErrorPage(res, 500, 'Internal Server Error');
        });
    }

    private onGetIndex(req: Request, res: Response): void {
        if (req.session.ACCOUNT) {
            res.redirect('/personal/');
            return;
        }

        const serverInfo = {} as { authError?: string };
        if (req.session.AUTH_ERROR) {
            if (req.session.AUTH_ERROR.cancelByUser) {
                serverInfo.authError = 'You have cancelled sign-in request';
            } else {
                serverInfo.authError = 'Your account does not exist';
            }
        }

        res.render('main', {
            proxyPath: ProxyPath,
            reactInfo: this.mainInfo,
            serverInfo,
        });
    }

    private async onGetPersonal(req: Request, res: Response): Promise<void> {
        if (!req.session.ACCOUNT) {
            res.redirect('/');
            return;
        }

        let serviceInfo = null;
        const query = req.query as PersonalQuery;
        if (query.service) {
            if (!validators.isIdValid(query.service)) {
                await res.rateLimit!.consumeError(req, res, 400);
                return;
            }

            const app = await this.appStore.getApplication(query.service);
            if (!app) {
                await res.rateLimit!.consumeError(req, res, 400);
                return;
            }

            serviceInfo = { name: app.name, url: app.login_url };
        }

        const serverInfo = {
            profileName: req.session.ACCOUNT.name,
            service: serviceInfo,
        };
        res.render('main', {
            proxyPath: ProxyPath,
            reactInfo: this.mainInfo,
            serverInfo,
        });
    }

    private onGetDashboard(req: Request, res: Response, next: NextFunction): void {
        const { path } = req.params;
        if (path instanceof Array && path.filter(value => value.length > 0).length > 1) {
            next();
            return;
        }

        if (!req.session.ACCOUNT) {
            res.redirect('/');
            return;
        }
        
        const serverInfo = {
            account: req.session.ACCOUNT,
        };
        res.render('main', {
            proxyPath: ProxyPath,
            reactInfo: this.mainInfo,
            serverInfo,
        });
    }

    public sendErrorPage(res: Response, status: number, statusText: string): void {
        const serverInfo = {
            serverResponse: {
                status,
                statusText,
            },
        };
        res.status(status).render('main', {
            proxyPath: ProxyPath,
            reactInfo: this.mainInfo,
            serverInfo,
        });
    }
}
