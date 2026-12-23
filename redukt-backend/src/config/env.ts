import { z } from 'zod';

// Fail fast on boot instead of throwing at request time when a secret is missing.
const schema = z
    .object({
        MONGO_URI: z.string().min(1),
        // >= 32 Zeichen (z. B. `openssl rand -base64 32`), getrennte Secrets.
        JWT_ACCESS_SECRET: z.string().min(32),
        JWT_REFRESH_SECRET: z.string().min(32),
        CLIENT_URL: z.string().min(1),
        GEMINI_API_KEY: z.string().min(1),
        CLOUDINARY_NAME: z.string().min(1),
        CLOUDINARY_KEY: z.string().min(1),
        CLOUDINARY_SECRET: z.string().min(1),
        SIGNUPS_ENABLED: z.enum(['true', 'false']).optional(),
        EXTRACT_DAILY_LIMIT: z.coerce.number().int().min(0).optional(),
    })
    .refine((e) => e.JWT_ACCESS_SECRET !== e.JWT_REFRESH_SECRET, {
        message:
            'JWT_ACCESS_SECRET und JWT_REFRESH_SECRET müssen sich unterscheiden',
        path: ['JWT_REFRESH_SECRET'],
    });

export const validateEnv = (): void => {
    const result = schema.safeParse(process.env);
    if (!result.success) {
        console.error(
            'Missing/invalid environment variables:\n',
            z.prettifyError(result.error),
        );
        process.exit(1);
    }
};
