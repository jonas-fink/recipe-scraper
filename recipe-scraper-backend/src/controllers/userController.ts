import type { RequestHandler } from 'express';
import { User, RefreshToken, Recipe, Cart, MealPlan } from '#models';
import { deleteImageByUrl } from '#services';
import type { UpdateUserInput } from '#schemas';

export const getUsers: RequestHandler = async (_req, res) => {
    const users = await User.find({ role: 'user' }).sort({ name: 1, email: 1 });
    res.json({ data: users });
};

export const updateUser: RequestHandler<
    { id: string },
    {},
    UpdateUserInput
> = async (req, res) => {
    const user = await User.findById(req.params.id);
    if (!user) {
        res.status(404).json({ message: 'Benutzer nicht gefunden' });
        return;
    }

    const { name, email, password, role } = req.body;

    if (email !== undefined) {
        const normalized = email.toLowerCase();
        if (normalized !== user.email) {
            const taken = await User.findOne({ email: normalized });
            if (taken) {
                res.status(409).json({
                    message: 'E-Mail-Adresse wird bereits verwendet',
                });
                return;
            }
            user.email = normalized;
        }
    }

    if (name !== undefined) user.name = name;
    if (role !== undefined) user.role = role;
    if (password !== undefined) user.password = password;

    await user.save();
    // Rolle/Passwort geändert → bestehende Sessions beenden.
    if (role !== undefined || password !== undefined) {
        await RefreshToken.deleteMany({ userId: user._id });
    }
    res.json({ data: user });
};

export const deleteUser: RequestHandler<{ id: string }> = async (req, res) => {
    const user = await User.findById(req.params.id);
    if (!user) {
        res.status(404).json({ message: 'Benutzer nicht gefunden' });
        return;
    }

    if (user.id === req.userId) {
        res.status(400).json({
            message: 'Eigenes Konto kann nicht gelöscht werden',
        });
        return;
    }

    // Kaskade: Sessions, Rezepte (+ eigene Cloudinary-Bilder), Warenkorb, Wochenplan.
    const recipes = await Recipe.find({ userId: user._id }, 'imageUrl');
    await Promise.all([
        RefreshToken.deleteMany({ userId: user._id }),
        Recipe.deleteMany({ userId: user._id }),
        Cart.deleteMany({ userId: user._id }),
        MealPlan.deleteMany({ userId: user._id }),
    ]);
    // Bilder nur löschen, wenn keine Community-Kopie sie noch nutzt.
    for (const { imageUrl } of recipes) {
        if (imageUrl && !(await Recipe.exists({ imageUrl }))) {
            await deleteImageByUrl(imageUrl, user.id).catch(() => {});
        }
    }
    await user.deleteOne();

    res.status(204).end();
};
