import type { RequestHandler } from 'express';
import { randomUUID } from 'node:crypto';
import { unlink } from 'node:fs/promises';
import {
    extractText,
    parseRecipe,
    extractCache,
    takeExtraction,
    deleteImageByUrl,
    getCloudinary,
} from '#services';
import { Recipe, MealPlan } from '#models';

/** POST /api/v1/recipes/extract — scrapen + parsen, NICHT speichern (Preview-Draft). */
export const extract: RequestHandler = async (req, res) => {
    const { url } = req.body as { url: string };

    const cached = extractCache.get(url);
    if (cached) {
        res.json({ data: { ...cached, sourceUrl: url, status: 'draft' } });
        return;
    }

    if (!takeExtraction()) {
        res.status(429).json({
            message: 'Tageslimit für Analysen erreicht - bitte morgen erneut versuchen',
        });
        return;
    }

    const { text } = await extractText(url);
    const recipe = await parseRecipe(text);
    extractCache.set(url, recipe);
    res.json({ data: { ...recipe, sourceUrl: url, status: 'draft' } });
};

/** POST /api/v1/recipes — vom User bestätigtes/editiertes Rezept speichern. */
export const create: RequestHandler = async (req, res) => {
    // ponytail: sourceUrl is the recipe identity — no two library copies of the same source.
    // Selbst erstellte Rezepte (ohne Link) bekommen eine eindeutige manual://-ID.
    const sourceUrl =
        (req.body as { sourceUrl?: string }).sourceUrl ??
        `manual://${randomUUID()}`;
    if (await Recipe.exists({ userId: req.userId, sourceUrl })) {
        res.status(409).json({
            message: 'Rezept ist bereits in deiner Bibliothek',
        });
        return;
    }
    const saved = await Recipe.create({
        ...req.body,
        sourceUrl,
        userId: req.userId,
        status: 'saved',
    });
    res.status(201).json({ data: saved });
};

/** GET /api/v1/recipes — eigene Rezepte (neueste zuerst). */
export const list: RequestHandler = async (req, res) => {
    const recipes = await Recipe.find({ userId: req.userId }).sort({
        createdAt: -1,
    });
    res.json({ data: recipes });
};

/** GET /api/v1/recipes/:id — eigenes Rezept. */
export const getOne: RequestHandler = async (req, res) => {
    const recipe = await Recipe.findOne({
        _id: req.params.id,
        userId: req.userId,
    });
    if (!recipe) {
        res.status(404).json({ message: 'Rezept nicht gefunden' });
        return;
    }
    res.json({ data: recipe });
};

type Score = { taste?: number; difficulty?: number; nutrition?: number };
type RatingEntry = Score & { userId: unknown };
const AXES = ['taste', 'difficulty', 'nutrition'] as const;

/** Rohe Bewertungen → Durchschnitte (1 Nachkommastelle); `mine` nur für Einzelansicht. */
const summarize = (ratings: RatingEntry[], userId?: string) => {
    const avg = (k: keyof Score) => {
        const v = ratings.flatMap((r) => r[k] ?? []);
        return v.length
            ? Math.round((v.reduce((s, x) => s + x, 0) / v.length) * 10) / 10
            : null;
    };
    const mine = userId
        ? ratings.find((r) => String(r.userId) === userId)
        : undefined;
    return {
        count: ratings.length,
        taste: avg('taste'),
        difficulty: avg('difficulty'),
        nutrition: avg('nutrition'),
        ...(userId && {
            mine: mine
                ? Object.fromEntries(AXES.map((k) => [k, mine[k] ?? null]))
                : null,
        }),
    };
};

const withRating = (
    doc: { toJSON(): Record<string, unknown> },
    userId?: string,
) => {
    const { ratings = [], ...recipe } = doc.toJSON() as {
        ratings?: RatingEntry[];
    };
    return { ...recipe, rating: summarize(ratings, userId) };
};

// Listen sind privat → nie in Community-Antworten.
const findPublished = (id: unknown) =>
    Recipe.findOne({ _id: id, isPublished: true })
        .select('+ratings -lists')
        .populate('userId', 'name');

/** GET /api/v1/recipes/community/:id — ein veröffentlichtes Rezept. */
export const communityOne: RequestHandler = async (req, res) => {
    const recipe = await findPublished(req.params.id);
    if (!recipe) {
        res.status(404).json({ message: 'Rezept nicht gefunden' });
        return;
    }
    res.json({ data: withRating(recipe, req.userId) });
};

/** PUT /api/v1/recipes/community/:id/rating — eigene Bewertung setzen/ändern. */
export const rate: RequestHandler = async (req, res) => {
    const recipe = await Recipe.findOne({
        _id: req.params.id,
        isPublished: true,
    });
    if (!recipe) {
        res.status(404).json({ message: 'Rezept nicht gefunden' });
        return;
    }
    if (String(recipe.userId) === req.userId) {
        res.status(403).json({
            message: 'Eigene Rezepte kannst du nicht bewerten',
        });
        return;
    }
    // Atomar: angegebene Achsen in die vorhandene Bewertung mergen, sonst anhängen
    // (nie doppelt pro Nutzer).
    const entry = { userId: req.userId, ...req.body };
    const replaced = await Recipe.updateOne(
        { _id: recipe._id, 'ratings.userId': req.userId },
        {
            $set: Object.fromEntries(
                Object.entries(req.body).map(([k, v]) => [`ratings.$.${k}`, v]),
            ),
        },
    );
    if (!replaced.matchedCount)
        await Recipe.updateOne(
            { _id: recipe._id, 'ratings.userId': { $ne: req.userId } },
            { $push: { ratings: entry } },
        );
    communityCache = null;
    const fresh = await Recipe.findById(recipe._id).select('+ratings');
    res.json({
        data: summarize((fresh?.ratings ?? []) as RatingEntry[], req.userId),
    });
};

/** PATCH /api/v1/recipes/:id — eigene Rezept-Metadaten aktualisieren. */
export const update: RequestHandler = async (req, res) => {
    // Prevent publishing a recipe the community already has (same source).
    if (req.body.isPublished === true) {
        const recipe = await Recipe.findOne({
            _id: req.params.id,
            userId: req.userId,
        });
        if (!recipe) {
            res.status(404).json({ message: 'Rezept nicht gefunden' });
            return;
        }
        const dup = await Recipe.exists({
            _id: { $ne: recipe._id },
            isPublished: true,
            sourceUrl: recipe.sourceUrl,
        });
        if (dup) {
            res.status(409).json({
                message:
                    'Dieses Rezept ist bereits in der Community veröffentlicht',
            });
            return;
        }
    }
    const updated = await Recipe.findOneAndUpdate(
        { _id: req.params.id, userId: req.userId },
        req.body,
        { returnDocument: 'after' },
    );
    if (!updated) {
        res.status(404).json({ message: 'Rezept nicht gefunden' });
        return;
    }
    communityCache = null; // publish/favorite may change the community list
    res.json({ data: updated });
};

/** PATCH /api/v1/recipes/lists/:name — eigene Liste umbenennen (Zusammenführen erlaubt). */
export const renameList: RequestHandler = async (req, res) => {
    const from = String(req.params.name);
    const { name } = req.body as { name: string };
    // Zwei Schritte, weil $addToSet und $pull nicht dasselbe Feld in einem Update treffen dürfen.
    const filter = { userId: req.userId, lists: from };
    const ids = await Recipe.find(filter).distinct('_id');
    await Recipe.updateMany({ _id: { $in: ids } }, { $addToSet: { lists: name } });
    if (name !== from)
        await Recipe.updateMany({ _id: { $in: ids } }, { $pull: { lists: from } });
    res.json({ data: { name, count: ids.length } });
};

/** DELETE /api/v1/recipes/lists/:name — eigene Liste auflösen (Rezepte bleiben). */
export const deleteList: RequestHandler = async (req, res) => {
    await Recipe.updateMany(
        { userId: req.userId, lists: req.params.name },
        { $pull: { lists: req.params.name } },
    );
    res.status(204).end();
};

/** DELETE /api/v1/recipes/:id — eigenes Rezept löschen. */
export const remove: RequestHandler = async (req, res) => {
    const deleted = await Recipe.findOneAndDelete({
        _id: req.params.id,
        userId: req.userId,
    });
    if (!deleted) {
        res.status(404).json({ message: 'Rezept nicht gefunden' });
        return;
    }
    await deleteImageIfUnused(deleted.imageUrl, req.userId!);
    await MealPlan.deleteMany({ recipeId: deleted._id }); // Wochenplan-Einträge mitlöschen
    communityCache = null;
    res.status(204).end();
};

/** Cloudinary-Asset nur löschen, wenn kein anderes Rezept (z. B. Community-Kopie) es noch nutzt. */
const deleteImageIfUnused = async (
    url: string | null | undefined,
    userId: string,
) => {
    if (url && !(await Recipe.exists({ imageUrl: url }))) {
        await deleteImageByUrl(url, userId);
    }
};

/** POST /api/v1/recipes/:id/image — Ownership prüfen, dann zu Cloudinary hochladen und imageUrl setzen. */
export const uploadImage: RequestHandler = async (req, res) => {
    const path = res.locals.uploadPath as string | undefined;
    if (!path) {
        res.status(400).json({ message: 'Kein Bild hochgeladen' });
        return;
    }
    try {
        const recipe = await Recipe.findOne({
            _id: req.params.id,
            userId: req.userId,
        });
        if (!recipe) {
            res.status(404).json({ message: 'Rezept nicht gefunden' });
            return;
        }
        const result = await getCloudinary()
            .uploader.upload(path, {
                folder: `recipes/user_${req.userId}`,
                public_id: `recipe_${Date.now()}`,
                resource_type: 'image',
                allowed_formats: ['jpg', 'jpeg', 'png', 'webp', 'avif'],
            })
            .catch((err) => {
                console.error('Cloudinary upload failed:', err); // sonst unsichtbar
                throw new Error('Bild-Upload fehlgeschlagen', {
                    cause: { status: 400 },
                });
            });
        const oldUrl = recipe.imageUrl;
        recipe.imageUrl = result.secure_url;
        await recipe.save();
        await deleteImageIfUnused(oldUrl, req.userId!);
        communityCache = null;
        res.json({ data: recipe });
    } finally {
        await unlink(path).catch(() => {});
    }
};

// single shared response, short TTL — cheaper than per-publish invalidation.
let communityCache: { data: unknown; expires: number } | null = null;
const COMMUNITY_TTL_MS = 60 * 1000;

/** GET /api/v1/recipes/community — publizierte Rezepte (nur angemeldet). */
export const community: RequestHandler = async (_req, res) => {
    if (communityCache && communityCache.expires > Date.now()) {
        res.json({ data: communityCache.data });
        return;
    }
    const recipes = (
        await Recipe.find({ isPublished: true })
            .select('+ratings -lists')
            .populate('userId', 'name')
            .sort({ createdAt: -1 })
            // ponytail: feste Obergrenze statt Pagination; Cursor-Pagination, wenn die Community wächst.
            .limit(200)
    ).map((r) => withRating(r));
    communityCache = { data: recipes, expires: Date.now() + COMMUNITY_TTL_MS };
    res.json({ data: recipes });
};
