import config from '../../config.js';
import RateLimit from './rate-limit.js';
import AppDatabase from '../database.js';

export default class RateLimitApi extends RateLimit {
    public constructor(database: AppDatabase) {
        const limits = config.apiLimits;
        super(database, limits.accessLimiter, limits.errorLimiter);
        this.showAccessLimit = true;
    }
}
