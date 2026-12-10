import { NextFunction, Request, Response, urlencoded } from 'express';

type NextHandlerFunction = (req: Request, res: Response, next: NextFunction) => void;

const parseUrlencoded = urlencoded({
    extended: false,
    limit: "1kb",
    parameterLimit: 10,
});

export function urlencodedBody(callback: (req: Request, res: Response, next: NextFunction) => void): NextHandlerFunction {
    return (req: Request, res: Response, next: NextFunction) => {
        parseUrlencoded(req, res, (err: unknown) => {
            if (err) {
                next(err);
            } else {
                callback(req, res, next);
            }
        });
    };
}
