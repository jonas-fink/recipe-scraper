import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { Recipe, User } from '#models';
import { saveRecipeSchema, updateRecipeSchema } from '#schemas';

// Persönliche Zugriffstokens für Chat-Clients: nur der sha256-Hash liegt in der DB.
export const newMcpToken = () => `rdk_${randomBytes(32).toString('base64url')}`;
export const hashMcpToken = (token: string) =>
    createHash('sha256').update(token).digest('hex');

const tokenAuth: RequestHandler = async (req, res, next) => {
    const token = req.headers.authorization?.match(/^Bearer (rdk_\S+)$/)?.[1];
    const user =
        token &&
        (await User.findOne({ mcpTokenHash: hashMcpToken(token) }).select(
            '_id',
        ));
    if (!user) {
        res.status(401).json({ message: 'Ungültiges MCP-Token' });
        return;
    }
    req.userId = String(user._id);
    next();
};

const json = (data: unknown) => ({
    content: [{ type: 'text' as const, text: JSON.stringify(data) }],
});
const fail = (text: string) => ({
    content: [{ type: 'text' as const, text }],
    isError: true,
});

const id = z
    .string()
    .regex(/^[a-f\d]{24}$/i)
    .describe('Rezept-ID aus list_recipes');

// Bild und Veröffentlichung bleiben der App vorbehalten (Cloudinary-Aufräumen,
// Community-Duplikatprüfung laufen im PATCH-Controller).
const editable = updateRecipeSchema.omit({
    imageUrl: true,
    isPublished: true,
});

/** Ein Server pro Request (stateless), alle Tools auf den Token-Nutzer beschränkt. */
const buildServer = (userId: string) => {
    const server = new McpServer({ name: 'redukt', version: '1.0.0' });
    const own = (recipeId: string) => Recipe.findOne({ _id: recipeId, userId });

    server.registerTool(
        'list_recipes',
        {
            description:
                'Listet die Rezepte der Bibliothek (neueste zuerst). Optional nach Titel, Kategorie oder eigener Liste filtern.',
            inputSchema: {
                query: z.string().max(200).optional(),
                category: z.string().max(50).optional(),
                list: z.string().max(40).optional(),
            },
            annotations: { readOnlyHint: true },
        },
        async ({ query, category, list }) => {
            const q = query?.toLowerCase();
            // ponytail: Filter in JS über die eigene Bibliothek; Mongo-Textindex, falls Bibliotheken groß werden.
            const recipes = await Recipe.find({ userId })
                .select(
                    'title category cookTimeMinutes servings isFavorite lists',
                )
                .sort({ createdAt: -1 });
            return json(
                recipes.filter(
                    (r) =>
                        (!q || r.title.toLowerCase().includes(q)) &&
                        (!category || r.category === category) &&
                        (!list || r.lists.includes(list)),
                ),
            );
        },
    );

    server.registerTool(
        'get_recipe',
        {
            description: 'Ein Rezept mit Zutaten und Schritten.',
            inputSchema: { id },
            annotations: { readOnlyHint: true },
        },
        async ({ id }) => {
            const recipe = await own(id);
            return recipe ? json(recipe) : fail('Rezept nicht gefunden');
        },
    );

    server.registerTool(
        'create_recipe',
        {
            description:
                'Legt ein Rezept in der Bibliothek an. Ohne sourceUrl gilt es als im Chat erstellt. Kategorien: Breakfast, Lunch, Dinner, Dessert, Snack, Drink, Vegetarian, Vegan.',
            inputSchema: saveRecipeSchema.shape,
        },
        async ({ sourceUrl = `mcp://${randomUUID()}`, ...recipe }) => {
            if (await Recipe.exists({ userId, sourceUrl }))
                return fail('Rezept ist bereits in der Bibliothek');
            const saved = await Recipe.create({
                ...recipe,
                sourceUrl,
                userId,
                status: 'saved',
            });
            return json(saved);
        },
    );

    server.registerTool(
        'update_recipe',
        {
            description:
                'Ändert Felder eines eigenen Rezepts; nicht angegebene Felder bleiben. Zutaten und Schritte werden als Ganzes ersetzt.',
            inputSchema: { id, ...editable.shape },
        },
        async ({ id, ...patch }) => {
            const recipe = await Recipe.findOneAndUpdate(
                { _id: id, userId },
                patch,
                { returnDocument: 'after', runValidators: true },
            );
            return recipe ? json(recipe) : fail('Rezept nicht gefunden');
        },
    );

    return server;
};

const mcpRouter = Router();

mcpRouter.post('/', tokenAuth, async (req, res) => {
    const server = buildServer(req.userId!);
    const transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: undefined,
        enableJsonResponse: true,
    });
    res.on('close', () => {
        void transport.close();
        void server.close();
    });
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
});

// Stateless: keine SSE-Streams, keine Sessions zum Beenden.
mcpRouter.all('/', (_req, res) => {
    res.status(405).set('Allow', 'POST').json({ message: 'Nur POST' });
});

export default mcpRouter;
