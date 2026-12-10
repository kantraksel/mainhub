import { NextFunction, Request, Response } from "express";
import GlobalScope from "./global-scope.js";

export function userErrorMiddleware(globalScope: GlobalScope) {
    return (_req: Request, res: Response, next: NextFunction) => {
        const react = globalScope.reactPortal;
        res.sendError = (status: number, statusText: string) => {
            react.sendErrorPage(res, status, statusText);
        };
        next();
    };
}

export function defaultErrorMiddleware() {
    return (_req: Request, res: Response, next: NextFunction) => {
        res.sendError = (status: number, statusText: string) => {
            res.status(status).send(`${status} ${statusText}`);
        };
        next();
    };
}
