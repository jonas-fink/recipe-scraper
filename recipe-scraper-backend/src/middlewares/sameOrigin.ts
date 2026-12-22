import type { RequestHandler } from 'express';

// CSRF-Schutz für cookie-authentifizierte Routen (/refresh, /logout): das
// refreshToken-Cookie ist in Prod sameSite=none, also Cross-Site-Requests mit
// fremdem Origin abweisen. Browser senden Origin bei POST immer mit.
const sameOrigin: RequestHandler = (req, res, next) => {
    const origin = req.headers.origin;
    if (origin && origin !== process.env.CLIENT_URL) {
        res.status(403).json({ message: 'Herkunft nicht erlaubt' });
        return;
    }
    next();
};

export default sameOrigin;
