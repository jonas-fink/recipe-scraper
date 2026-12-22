import type { ErrorRequestHandler } from 'express';

const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
    if (process.env.NODE_ENV !== 'production') {
        console.error(`\x1b[31m${err.stack}\x1b[0m`);
    } else {
        console.error({
            message: err.message,
            stack: err.stack,
            status: err.status,
        });
    }

    // body-parser-Fehler (englische Meldungen) übersetzen.
    if (err.type === 'entity.too.large') {
        res.status(413).json({ message: 'Anfrage zu groß' });
        return;
    }
    if (err.type === 'entity.parse.failed') {
        res.status(400).json({ message: 'Ungültiges JSON' });
        return;
    }

    // Mongoose duplicate key (e.g. unique email on register) → 409.
    if (err.code === 11000) {
        res.status(409).json({ message: 'Existiert bereits' });
        return;
    }

    const statusCode =
        err.status ||
        err.cause?.status ||
        (err.name === 'ValidationError' || err.name === 'CastError'
            ? 400
            : 500);

    // 5xx-Details (Stack, SDK-Fehlertexte) nicht an Clients in Prod leaken.
    const hide = statusCode >= 500 && process.env.NODE_ENV === 'production';
    res.status(statusCode).json({
        message: (!hide && err.message) || 'Interner Serverfehler',
        ...(process.env.NODE_ENV !== 'production' && { stack: err.stack }),
    });
};

export default errorHandler;
