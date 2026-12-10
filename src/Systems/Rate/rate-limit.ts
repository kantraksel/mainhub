import { NextFunction, Request, Response } from 'express';
import { RateLimiterMongo, RateLimiterRes } from 'rate-limiter-flexible';
import AppDatabase from '../database.js';
import config from '../../config.js';
import http from 'node:http';

interface HttpError {
    code: number;
    message: string;
}

interface LimiterConfig {
    dbName: string,
    keyPrefix: string,
    points: number,
    duration: number,
    blockDuration: number,
}

export default class RateLimit {
    protected errorLimiter: RateLimiterMongo;
    protected accessLimiter: RateLimiterMongo;
    protected showAccessLimit: boolean;

    protected constructor(database: AppDatabase, access: LimiterConfig, error: LimiterConfig) {
        this.errorLimiter = new RateLimiterMongo({
            storeClient: database.client,
            ...access,
        });
        
        this.accessLimiter = new RateLimiterMongo({
            storeClient: database.client,
            ...error,
        });

        this.showAccessLimit = false;
    }

    public async consumeAccess(req: Request, res: Response): Promise<boolean> {
        if (req.clientIp === config.whitelistedIp) {
            return true;
        }
        try {
            const info = await this.accessLimiter.consume(req.clientIp!);
            this.setHeaders(res, info);
            return true;
        } catch (error: unknown) {
            this.setHeaders(res, error as RateLimiterRes);
            this.rejectRequest(res, error as RateLimiterRes);
            return false;
        }
    }

    public async consumeError(req: Request, res: Response, error?: number | HttpError): Promise<boolean> {
        if (req.clientIp !== config.whitelistedIp) {
            try {
                await this.errorLimiter.consume(req.clientIp!);
            } catch (error: unknown) {
                this.rejectRequest(res, error as RateLimiterRes);
                return false;
            }
        }

        if (error != null) {
            if (typeof error == 'number') {
                res.sendError?.call(null, error, http.STATUS_CODES[error] ?? '');
            } else {
                res.sendError?.call(null, error.code, error.message);
            }
        }
        return true;
    }

    public async applyErrorLimit(req: Request, res: Response): Promise<boolean> {
        const info = await this.errorLimiter.get(req.clientIp!);
        if (info != null && info.remainingPoints == 0) {
            this.rejectRequest(res, info);
            return true;
        }

        return false;
    }

    private setHeaders(res: Response, info: RateLimiterRes): void {
        if (!this.showAccessLimit) {
            return;
        }
        res.setHeader('X-RateLimit-Limit', info.remainingPoints + info.consumedPoints);
        res.setHeader('X-RateLimit-Remaining', info.remainingPoints);
        res.setHeader('X-RateLimit-Reset', Math.ceil((Date.now() + info.msBeforeNext) / 1000));
    }

    private rejectRequest(res: Response, info: RateLimiterRes): void {
        res.setHeader('Retry-After', Math.ceil(info.msBeforeNext / 1000));
        res.sendError?.call(null, 429, 'Too Many Requests');
    }
}

export function rateLimitMiddleware(rateLimit: RateLimit): (req: Request, res: Response, next: NextFunction) => Promise<void> {
    return async function(req: Request, res: Response, next: NextFunction): Promise<void> {
        res.rateLimit = rateLimit;
        if (res.globalRateLimit == null) {
            res.globalRateLimit = rateLimit;
        }

        if (await res.rateLimit.applyErrorLimit(req, res) || !await res.rateLimit.consumeAccess(req, res)) {
            return;
        }
    
        next();
    };
}
