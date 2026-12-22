import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { errorHandler, globalRateLimiter } from '#middlewares';
import {
    recipeRouter,
    userRouter,
    authRouter,
    cartRouter,
    mealPlanRouter,
} from '#routes';

const app = express();

// Hinter Reverse-Proxy: Anzahl Hops via TRUST_PROXY (z. B. 1), sonst teilen sich
// alle Clients eine IP im Rate-Limiter.
if (process.env.TRUST_PROXY)
    app.set('trust proxy', Number(process.env.TRUST_PROXY));
app.disable('x-powered-by');
// ponytail: Header von Hand statt helmet — reine JSON-API braucht nur diese.
app.use((_req, res, next) => {
    res.set({
        'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'Referrer-Policy': 'no-referrer',
        ...(process.env.NODE_ENV === 'production' && {
            'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
        }),
    });
    next();
});

app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));

app.use(express.json({ limit: '200kb' }));
app.use(cookieParser());
app.use('/api', globalRateLimiter);

app.use('/api/v1/auth', authRouter);
app.use('/api/v1/user', userRouter);

app.use('/api/v1/recipes', recipeRouter);
app.use('/api/v1/cart', cartRouter);
app.use('/api/v1/mealplan', mealPlanRouter);

// errorHandler muss NACH allen Routen stehen, sonst fängt er nichts.
app.use('*splat', (req, res) =>
    res.status(404).json({ message: 'Nicht gefunden' }),
);
app.use(errorHandler);

export default app;
