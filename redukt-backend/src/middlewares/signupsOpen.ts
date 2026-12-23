import type { RequestHandler } from 'express';

// Private Instanz: Registrierung ist zu, außer SIGNUPS_ENABLED=true.
const signupsOpen: RequestHandler = (_req, res, next) => {
    if (process.env.SIGNUPS_ENABLED !== 'true') {
        res.status(403).json({
            message: 'Registrierung ist derzeit geschlossen',
        });
        return;
    }
    next();
};

export default signupsOpen;
