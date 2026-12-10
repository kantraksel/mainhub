import dotnev from 'dotenv';
import { exit } from 'process';
import createDebugShutdown from './Main/dev-shutdown.js';
import Logger from './Main/logger.js';
import GlobalScope from './Systems/global-scope.js';

console.log("Initializing app");
dotnev.config({ path: process.env.ENV_FILE, quiet: true });

declare global {
    var logger: Logger;
}
global.logger = new Logger();
const globalScope = await GlobalScope.init();

logger.info('Starting server');
globalScope.server.listen();

let stopDate = 0;
async function stop(signal: NodeJS.Signals): Promise<void> {
    logger.info(`[SIGNAL] ${signal} received, closing server`);
    if (stopDate > 0) {
        if ((stopDate + 1000) > Date.now()) {
            return;
        }
        logger.info('[SIGNAL] Terminating process. Bye!');
        exit(1);
    }
    stopDate = Date.now();
    await globalScope.shutdown();

    logger.info('[SIGNAL] Server closed. Systems may still be closing');
    logger.info('[SIGNAL] Next signal will terminate process');
}

process.on('SIGTERM', stop);
process.on('SIGINT', stop);
// execute global function 'shutdownDebug()' in debug terminal
createDebugShutdown(stop);
