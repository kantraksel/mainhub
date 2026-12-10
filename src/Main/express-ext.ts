import { Account } from "../Website/Stores/AccountStore.js";
import LoginError from "../Website/LoginSystem/login-error.js";
import RateLimit from "../Systems/Rate/rate-limit.js";

declare module "express-session" {
    interface Session {
        ACCOUNT_ID: number | null;
        ACCOUNT: Account | null;
        AUTH_ERROR: LoginError | null;
        AUTH_STATE: string | null;
    }
}

declare module "express" {
    interface Request {
        /**
         * Returns remote address. Never undefined.
         */
        clientIp?: string;
    }
    
    interface Response {
        /**
         * Last set rate limiter. Never undefined.
         * Because access points are reduced when the var is set, it affects only error points.
         * Default value is globalRateLimit.
         */
        rateLimit?: RateLimit;

        /**
         * Rate limiter applied to every request per user. Never undefined.
         * Also accumulates errors from per-route limiters.
         */
        globalRateLimit?: RateLimit;

        /**
         * Sends server error code in appropriate format (user site or api string). Not undefined inside GlobalScope.
         * @param status HTTP status code
         * @param statusText HTTP status message
         */
        sendError?: (status: number, statusText: string) => void;
    }
}
