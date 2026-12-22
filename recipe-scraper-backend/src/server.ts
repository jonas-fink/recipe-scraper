import mongoose from 'mongoose';
import { connectDB, validateEnv } from '#config';
import app from './app.ts';

validateEnv();

const PORT = process.env.PORT || 8080;

await connectDB(); // beendet den Prozess selbst bei Fehler

const server = app.listen(PORT, () =>
    console.log(`Server läuft auf Port ${PORT}`),
);

// Graceful shutdown: keine neuen Verbindungen, laufende Requests fertig, dann DB zu.
const shutdown = (signal: string) => {
    console.log(`${signal} empfangen, fahre herunter…`);
    server.close(async () => {
        await mongoose.disconnect();
        process.exit(0);
    });
    server.closeIdleConnections();
    setTimeout(() => process.exit(1), 10_000).unref();
};
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
