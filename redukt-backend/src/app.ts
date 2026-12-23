import path from 'node:path';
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
import mcpRouter from './mcp.ts';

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
        'X-Robots-Tag': 'noindex, nofollow',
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
// Chat-Clients (Claude & Co.) per persönlichem Token, siehe src/mcp.ts.
app.use('/api/v1/mcp', mcpRouter);

// Self-Hosting: STATIC_DIR zeigt auf den gebauten Client → eine Origin für alles.
// Ohne STATIC_DIR bleibt es eine reine API.
if (process.env.STATIC_DIR) {
    const root = path.resolve(process.env.STATIC_DIR);
    // Die API-CSP (default-src 'none') würde die Seite selbst blockieren.
    const pageCsp = "frame-ancestors 'none'";
    app.use(
        express.static(root, {
            setHeaders: (res, file) => {
                res.setHeader('Content-Security-Policy', pageCsp);
                // Vite hängt Hashes an die Dateinamen in assets/.
                if (file.startsWith(path.join(root, 'assets') + path.sep))
                    res.setHeader(
                        'Cache-Control',
                        'public, max-age=31536000, immutable',
                    );
            },
        }),
    );
    // SPA-Fallback für Client-Routen; API und fehlende Assets bleiben 404.
    app.get(/^\/(?!api(\/|$)|assets\/)/, (_req, res) => {
        res.set('Content-Security-Policy', pageCsp);
        res.sendFile(path.join(root, 'index.html'));
    });
}

// errorHandler muss NACH allen Routen stehen, sonst fängt er nichts.
app.use('*splat', (req, res) =>
    res.status(404).json({ message: 'Nicht gefunden' }),
);
app.use(errorHandler);

export default app;
