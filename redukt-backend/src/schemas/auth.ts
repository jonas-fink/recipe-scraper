import { z } from 'zod';

export const signupSchema = z.object({
    name: z.string().optional(),
    email: z.email('Ungültige E-Mail-Adresse'),
    password: z.string().min(8, 'Mindestens 8 Zeichen'),
});

export const loginSchema = z.object({
    email: z.email(),
    password: z.string().min(1),
});

export const changeEmailSchema = z.object({
    email: z.email('Ungültige E-Mail-Adresse'),
    currentPassword: z.string().min(1, 'Pflichtfeld'),
});

export const changePasswordSchema = z.object({
    currentPassword: z.string().min(1, 'Pflichtfeld'),
    newPassword: z.string().min(8, 'Mindestens 8 Zeichen'),
});

export const mcpTokenSchema = z.object({
    currentPassword: z.string().min(1, 'Pflichtfeld'),
});

export type RegisterInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ChangeEmailInput = z.infer<typeof changeEmailSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
