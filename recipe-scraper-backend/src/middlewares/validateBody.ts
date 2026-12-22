import type { RequestHandler } from 'express';
import type { ZodObject, ZodPipe } from 'zod';
import { formatZodError } from '#schemas';

const validateBody =
    (zodSchema: ZodObject | ZodPipe): RequestHandler =>
    (req, res, next) => {
        if (!req.body) {
            return next(
                new Error('Anfragedaten fehlen', {
                    cause: { status: 400 },
                }),
            );
        }
        const { data, error, success } = zodSchema.safeParse(req.body);
        if (!success) {
            next(new Error(formatZodError(error), { cause: { status: 400 } }));
        } else {
            req.body = data;
            next();
        }
    };

export default validateBody;
