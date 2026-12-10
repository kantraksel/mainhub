import config from '../../config.js';
import RateLimit from './rate-limit.js';
import AppDatabase from '../database.js';

export default class RateLimitGlobal extends RateLimit {
    public constructor(database: AppDatabase) {
        const limits = config.globalLimits;
        super(database, limits.accessLimiter, limits.errorLimiter);
    }
}
