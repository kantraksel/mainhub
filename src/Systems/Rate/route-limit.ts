import { Request, Response } from 'express';
import config from '../../config.js';

interface Config {
    points: number;
    duration: number;
}

export default class RouteLimit {
    private limit: number;
    private hits: number;
    private limitDuration: number;
    private resetTime: number;

    public constructor(cfg: Config) {
        this.hits = 0;
        this.limit = cfg.points;
        this.limitDuration = cfg.duration * 1000;
        this.resetTime = Date.now() + this.limitDuration;
    }

    public async consumeAccess(req: Request, res: Response): Promise<boolean> {
        if (req.clientIp === config.whitelistedIp) {
            return true;
        }

        const now = Date.now();
        if (this.resetTime < now) {
            this.resetTime = now + this.limitDuration;
            this.hits = 0;
        }

        if (this.hits >= this.limit) {
            try {
                await res.globalRateLimit!.consumeError(req, res);
            } catch {
            }

            res.setHeader('Retry-After', Math.ceil((this.resetTime - now) / 1000));
            res.sendError?.call(null, 429, 'Too Many Requests');
            return false;
        }

        this.hits++;
        return true;
    }
}
