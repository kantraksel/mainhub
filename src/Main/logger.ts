import winston from "winston";
import config from '../config.js';
import fs from 'fs';

function stringifyError(err: unknown): string | null {
    if (err == null || !(err instanceof Error)) {
        return null;
    }

    let properties;
    if (Object.keys(err).length > 0) {
        // eslint-disable-next-line @typescript-eslint/no-misused-spread
        let obj = {...err};
        properties = `\nProperties: ${JSON.stringify(obj)}`;
    } else {
        properties = '';
    }
    
    let cause;
    if (err.cause != null) {
        cause = `\nCaused by: ${stringifyError(err.cause)}`;
    } else {
        cause = '';
    }
    
    return `${err.stack}${properties}${cause}`;
}

export default class Logger {
    private logger: winston.Logger;

    public constructor() {
        try {
            fs.mkdirSync('logs');
        } catch {
        }

        this.logger = winston.createLogger({
            transports: [ new winston.transports.File({ filename: config.logs.runtimeFile }) ],
            handleExceptions: true,
            format: winston.format.combine(winston.format.timestamp(), winston.format.printf((info) => {
                return `[${info.timestamp}] [${info.level}] ${info.message}`;
            })),
        })
    }

    public info(message?: unknown): void {
        console.log(message);
        this.logger.info(message);
    }
    public warn(message?: unknown): void {
        console.warn(message);
        this.logger.warn(message);
    }
    public error(message?: unknown): void {
        console.error(message);
        this.logger.error(message);
    }
    public logError(error: Error, meta?: string): void {
        this.error(`${meta}: ${stringifyError(error)}`);
    }
}
