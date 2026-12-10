import { Router } from 'express';
import RateLimitApi from '../Systems/Rate/rate-limit-api.js';
import { rateLimitMiddleware } from '../Systems/Rate/rate-limit.js';
import AppDatabase from '../Systems/database.js';

export default function apiRouter(app: Router, database: AppDatabase) : Router {
    // eslint-disable-next-line new-cap
    let r = Router();
    app.use('/api', r);

    r.use(rateLimitMiddleware(new RateLimitApi(database)));
    return r;
}
