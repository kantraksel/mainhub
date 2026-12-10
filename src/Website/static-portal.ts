import { Router, static as staticFiles } from 'express';
import config from '../config.js';

export default function staticPortal(app: Router): void {
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    if (config.frontend.staticEnabled) {
        app.use(staticFiles(config.frontend.static, {
            dotfiles: 'ignore',
            extensions: false,
            fallthrough: true,
            index: 'index.html',
            redirect: true,
        }));

        logger.info('Added StaticPortal');
    } else {
        logger.info('StaticPortal is disabled');
    }
}
