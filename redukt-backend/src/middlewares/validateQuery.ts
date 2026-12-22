import type { RequestHandler } from 'express';
import type { z } from 'zod';
import { formatZodError } from '#schemas';

const validateQuery = <T extends z.ZodType>(schema: T): RequestHandler => {
    return (req, _res, next): void => {
        const result = schema.safeParse(req.query);

        if (!result.success) {
            next(
                new Error(formatZodError(result.error), {
                    cause: { status: 400 },
                }),
            );
            return;
        }

        Object.defineProperty(req, 'query', {
            value: result.data,
            writable: true,
            configurable: true,
            enumerable: true,
        });
        next();
    };
};

export default validateQuery;
