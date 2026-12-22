import { z } from 'zod';

export const updateUserSchema = z
    .object({
        name: z.string().min(1).optional(),
        email: z.email('Ungültige E-Mail-Adresse').optional(),
        password: z.string().min(8, 'Mindestens 8 Zeichen').optional(),
        role: z.enum(['user', 'admin']).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
        message: 'Mindestens ein Feld erforderlich',
    });

export type UpdateUserInput = z.infer<typeof updateUserSchema>;
