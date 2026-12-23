// API-Integrationstests gegen eine Wegwerf-mongod (temp dbpath, freier Port).
// Ohne installiertes mongod (z. B. CI ohne Mongo) wird übersprungen.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import mongoose from 'mongoose';

if (spawnSync('mongod', ['--version']).error) {
    console.log('api: mongod nicht gefunden – übersprungen');
    process.exit(0);
}

const port = 27000 + Math.floor(Math.random() * 1000);
const dbpath = await mkdtemp(join(tmpdir(), 'rs-test-'));
const mongod = spawn(
    'mongod',
    [
        '--dbpath',
        dbpath,
        '--port',
        String(port),
        '--bind_ip',
        '127.0.0.1',
        '--quiet',
    ],
    { stdio: 'ignore' },
);

Object.assign(process.env, {
    CLIENT_URL: 'http://localhost:5173',
    JWT_ACCESS_SECRET: 'a'.repeat(40),
    JWT_REFRESH_SECRET: 'r'.repeat(40),
    CLOUDINARY_NAME: 'test',
    SIGNUPS_ENABLED: 'true',
});

const { default: app } = await import('./app.ts');
let server: ReturnType<typeof app.listen> | undefined;

try {
    await mongoose.connect(`mongodb://127.0.0.1:${port}/test`, {
        serverSelectionTimeoutMS: 15_000,
    });
    await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
    server = app.listen(0);
    await new Promise((r) => server!.once('listening', r));
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/v1`;

    const call = async (
        path: string,
        opts: {
            method?: string;
            body?: unknown;
            token?: string;
            cookie?: string;
            headers?: Record<string, string>;
        } = {},
    ) => {
        const res = await fetch(base + path, {
            method: opts.method ?? 'GET',
            headers: {
                'content-type': 'application/json',
                ...(opts.token && { authorization: `Bearer ${opts.token}` }),
                ...(opts.cookie && { cookie: opts.cookie }),
                ...opts.headers,
            },
            body:
                opts.body === undefined ? undefined : JSON.stringify(opts.body),
        });
        const cookie = res.headers
            .getSetCookie()
            .find((c) => c.startsWith('refreshToken='))
            ?.split(';')[0];
        const json = res.status === 204 ? null : await res.json();
        return { status: res.status, json, cookie, headers: res.headers };
    };

    const register = async (email: string) => {
        const r = await call('/auth/register', {
            method: 'POST',
            body: {
                name: 'T',
                email,
                password: 'Passw0rd!x',
                confirmPassword: 'Passw0rd!x',
            },
        });
        assert.equal(r.status, 201, JSON.stringify(r.json));
        return { token: r.json.data.accessToken as string, cookie: r.cookie! };
    };

    // --- Security-Header
    const h = await call('/recipes/community');
    assert.equal(h.status, 401, 'Community nur angemeldet');
    assert.match(h.headers.get('x-robots-tag')!, /noindex/);
    assert.equal(h.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(h.headers.get('x-powered-by'), null);

    // --- Auth: falsches Passwort, Refresh-Rotation + Reuse-Erkennung, CSRF
    const a = await register('a@test.de');
    assert.equal(
        (
            await call('/auth/login', {
                method: 'POST',
                body: { email: 'a@test.de', password: 'falsch123' },
            })
        ).status,
        401,
    );
    assert.equal(
        (
            await call('/auth/refresh', {
                method: 'POST',
                cookie: a.cookie,
                headers: { origin: 'https://evil.example' },
            })
        ).status,
        403,
        'fremder Origin abgelehnt',
    );
    const r1 = await call('/auth/refresh', {
        method: 'POST',
        cookie: a.cookie,
    });
    assert.equal(r1.status, 200);
    assert.notEqual(r1.cookie, a.cookie);
    const replay = await call('/auth/refresh', {
        method: 'POST',
        cookie: a.cookie,
    });
    assert.equal(replay.status, 403, 'rotiertes Token wiederverwendet');
    assert.equal(
        (await call('/auth/refresh', { method: 'POST', cookie: r1.cookie }))
            .status,
        403,
        'ganze Token-Familie widerrufen',
    );

    // --- Ownership-Grenzen
    const b = await register('b@test.de');
    const recipe = {
        title: 'Pasta',
        ingredients: [{ name: 'Mehl', amount: 100, unit: 'g' }],
        instructions: ['Kochen'],
        category: null,
        cookTimeMinutes: null,
        servings: 2,
        sourceUrl: 'https://example.com/pasta',
    };
    const created = await call('/recipes', {
        method: 'POST',
        token: a.token,
        body: recipe,
    });
    assert.equal(created.status, 201);
    const id = created.json.data._id;
    assert.equal(
        (await call(`/recipes/${id}`, { token: a.token })).status,
        200,
    );
    assert.equal(
        (await call(`/recipes/${id}`, { token: b.token })).status,
        404,
    );
    assert.equal(
        (
            await call(`/recipes/${id}`, {
                method: 'PATCH',
                token: b.token,
                body: { title: 'x' },
            })
        ).status,
        404,
    );
    assert.equal(
        (await call(`/recipes/${id}`, { method: 'DELETE', token: b.token }))
            .status,
        404,
    );
    assert.equal(
        (await call(`/recipes/community/${id}`, { token: a.token })).status,
        404,
        'unveröffentlicht',
    );

    // --- Community-Bewertung: eine pro Nutzer, nicht fürs eigene Rezept
    const rateIt = (token: string, body: unknown) =>
        call(`/recipes/community/${id}/rating`, { method: 'PUT', token, body });
    const stars = { taste: 4, difficulty: 2, nutrition: 3 };
    assert.equal(
        (await rateIt(b.token, stars)).status,
        404,
        'unveröffentlicht',
    );
    await call(`/recipes/${id}`, {
        method: 'PATCH',
        token: a.token,
        body: { isPublished: true },
    });
    assert.equal((await rateIt(a.token, stars)).status, 403, 'eigenes Rezept');
    assert.equal((await rateIt(b.token, { ...stars, taste: 6 })).status, 400);
    assert.equal((await rateIt(b.token, {})).status, 400);
    await rateIt(b.token, stars);
    const rated = await rateIt(b.token, { taste: 5 }); // Teilbewertung mergt
    assert.deepEqual(rated.json.data, {
        count: 1,
        taste: 5,
        difficulty: 2,
        nutrition: 3,
        mine: { taste: 5, difficulty: 2, nutrition: 3 },
    });
    const listed = await call('/recipes/community', { token: a.token });
    const card = listed.json.data.find((r: { _id: string }) => r._id === id);
    assert.equal(card.rating.taste, 5);
    assert.equal(card.ratings, undefined, 'Rohdaten bleiben intern');
    assert.equal(card.lists, undefined, 'Listen bleiben privat');
    assert.equal(
        (await call(`/recipes/${id}`, { token: a.token })).json.data.ratings,
        undefined,
    );
    await call(`/recipes/${id}`, {
        method: 'PATCH',
        token: a.token,
        body: { isPublished: false },
    });

    // --- Selbst erstellt (ohne Link): eigene manual://-ID, kein Duplikat-Konflikt
    const { sourceUrl: _src, ...manual } = recipe;
    const m1 = await call('/recipes', { method: 'POST', token: a.token, body: manual });
    const m2 = await call('/recipes', { method: 'POST', token: a.token, body: manual });
    assert.equal(m1.status, 201, JSON.stringify(m1.json));
    assert.equal(m2.status, 201);
    assert.match(m1.json.data.sourceUrl, /^manual:\/\//);
    assert.notEqual(m1.json.data.sourceUrl, m2.json.data.sourceUrl);

    // --- Eigene Listen: setzen, umbenennen (mergen), auflösen; fremde bleiben unberührt
    const setLists = (rid: string, lists: string[]) =>
        call(`/recipes/${rid}`, { method: 'PATCH', token: a.token, body: { lists } });
    await setLists(id, ['Woche', 'Gäste']);
    await setLists(m1.json.data._id, ['Woche']);
    const listsOf = async (rid: string) =>
        (await call(`/recipes/${rid}`, { token: a.token })).json.data.lists;
    assert.equal(
        (
            await call(`/recipes/lists/${encodeURIComponent('Woche')}`, {
                method: 'PATCH',
                token: b.token,
                body: { name: 'x' },
            })
        ).json.data.count,
        0,
        'fremde Listen',
    );
    await call('/recipes/lists/Woche', {
        method: 'PATCH',
        token: a.token,
        body: { name: 'Gäste' },
    });
    assert.deepEqual(await listsOf(id), ['Gäste']);
    assert.deepEqual(await listsOf(m1.json.data._id), ['Gäste']);
    assert.equal(
        (await call('/recipes/lists/G%C3%A4ste', { method: 'DELETE', token: a.token }))
            .status,
        204,
    );
    assert.deepEqual(await listsOf(id), []);

    // Upload auf fremdes Rezept: 404 vor jedem Cloudinary-Call
    const form = new FormData();
    form.append(
        'image',
        new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], {
            type: 'image/png',
        }),
        'x.png',
    );
    const up = await fetch(`${base}/recipes/${id}/image`, {
        method: 'POST',
        headers: { authorization: `Bearer ${b.token}` },
        body: form,
    });
    assert.equal(up.status, 404);

    // URL-Schemata
    assert.equal(
        (
            await call('/recipes', {
                method: 'POST',
                token: b.token,
                body: { ...recipe, sourceUrl: 'javascript:alert(1)' },
            })
        ).status,
        400,
    );

    // --- Races: Controller in-process parallel aufrufen. Über HTTP kommen die
    // Requests lokal seriell an, dann tritt der Race nie auf.
    const { addToCart, create } = await import('#controllers');
    const userId = String(
        (await mongoose.model('User').findOne({ email: 'b@test.de' }))!._id,
    );
    // Status wie im errorHandler: 11000 → 409, sonst 500.
    const run = (handler: (...a: never[]) => unknown, body: unknown) =>
        new Promise<number>((resolve) => {
            const fail = (e: { code?: number }) =>
                resolve(e?.code === 11000 ? 409 : 500);
            const res = {
                statusCode: 200,
                status(c: number) {
                    this.statusCode = c;
                    return this;
                },
                json() {
                    resolve(this.statusCode);
                },
            };
            Promise.resolve(
                handler({ userId, body } as never, res as never, fail as never),
            ).catch(fail);
        });
    const times = <T>(n: number, f: () => Promise<T>) =>
        Promise.all(Array.from({ length: n }, f));

    // Paralleles Speichern derselben Quelle → genau ein 201 (Unique-Index).
    const dup = await times(3, () =>
        run(create, { ...recipe, sourceUrl: 'https://example.com/race' }),
    );
    assert.deepEqual(dup.sort(), [201, 409, 409]);

    // Paralleles addToCart: keine verlorenen Updates (VersionError + Retry).
    const adds = await times(5, () =>
        run(addToCart, {
            ingredients: [{ name: 'Mehl', amount: 100, unit: 'g' }],
        }),
    );
    assert.deepEqual(adds, Array(5).fill(200));
    const cart = await call('/cart', { token: b.token });
    assert.deepEqual(
        cart.json.data.map((i: { amount: number }) => i.amount),
        [500],
    );

    // --- MCP: Token-Auth, Tools nur auf eigene Rezepte
    const { hashMcpToken, newMcpToken } = await import('./mcp.ts');
    const mcpToken = newMcpToken();
    await mongoose
        .model('User')
        .updateOne(
            { email: 'b@test.de' },
            { mcpTokenHash: hashMcpToken(mcpToken) },
        );
    const mcp = async (name: string, args: object, token = mcpToken) => {
        const res = await fetch(`${base}/mcp`, {
            method: 'POST',
            headers: {
                'content-type': 'application/json',
                accept: 'application/json, text/event-stream',
                authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
                jsonrpc: '2.0',
                id: 1,
                method: 'tools/call',
                params: { name, arguments: args },
            }),
        });
        if (res.status !== 200) return { status: res.status };
        const { result } = (await res.json()) as {
            result: { isError?: boolean; content: { text: string }[] };
        };
        const text = result.content[0].text;
        return {
            status: 200,
            isError: !!result.isError,
            data: result.isError ? text : JSON.parse(text),
        };
    };
    assert.equal((await mcp('list_recipes', {}, 'rdk_falsch')).status, 401);
    const made = await mcp('create_recipe', {
        title: 'Chat-Curry',
        ingredients: [{ name: 'Reis', amount: 200, unit: 'g' }],
        instructions: ['Kochen'],
        category: 'Dinner',
        cookTimeMinutes: 30,
        servings: 2,
    });
    assert.equal(made.isError, false);
    assert.match(made.data.sourceUrl, /^mcp:\/\//);
    const patched = await mcp('update_recipe', {
        id: made.data._id,
        servings: 4,
    });
    assert.equal(patched.data.servings, 4);
    assert.equal(patched.data.title, 'Chat-Curry');
    const found = await mcp('list_recipes', { query: 'curry' });
    assert.deepEqual(
        found.data.map((r: { title: string }) => r.title),
        ['Chat-Curry'],
    );
    assert.equal(
        (await mcp('get_recipe', { id })).isError,
        true,
        'fremdes Rezept',
    );
    assert.equal(
        (await mcp('update_recipe', { id, title: 'x' })).isError,
        true,
    );

    // Token aus den Einstellungen: Passwort nötig, ersetzt das alte, widerrufbar
    const hasToken = async () =>
        (await call('/auth/me', { token: b.token })).json.data.hasMcpToken;
    assert.equal(await hasToken(), true, 'Token aus dem Skript');
    const me = await call('/auth/me', { token: b.token });
    assert.equal(me.json.data.mcpTokenHash, undefined, 'Hash bleibt intern');
    const mint = (currentPassword: string) =>
        call('/auth/mcp-token', {
            method: 'POST',
            token: b.token,
            body: { currentPassword },
        });
    assert.equal((await mint('falsch')).status, 403);
    const minted = await mint('Passw0rd!x');
    assert.equal(minted.status, 201);
    const fresh = minted.json.data.token as string;
    assert.equal(
        (await mcp('list_recipes', {}, mcpToken)).status,
        401,
        'altes Token ersetzt',
    );
    assert.equal((await mcp('list_recipes', {}, fresh)).status, 200);
    await call('/auth/mcp-token', { method: 'DELETE', token: b.token });
    assert.equal(
        (await mcp('list_recipes', {}, fresh)).status,
        401,
        'widerrufen',
    );
    assert.equal(await hasToken(), false);

    // --- SSRF über die API
    assert.equal(
        (
            await call('/recipes/extract', {
                method: 'POST',
                token: b.token,
                body: { url: 'http://[::1]/' },
            })
        ).status,
        400,
    );

    // --- Private Instanz: Login-Pflicht, Tageslimit, geschlossene Registrierung
    const extract = (token?: string) =>
        call('/recipes/extract', {
            method: 'POST',
            token,
            body: { url: 'http://[::1]/' },
        });
    assert.equal((await extract()).status, 401, 'Extraktion nur angemeldet');
    assert.equal((await call(`/recipes/community/${id}`)).status, 401);
    assert.equal(
        (await call('/recipes/community', { token: b.token })).status,
        200,
    );
    process.env.EXTRACT_DAILY_LIMIT = '2'; // eine Extraktion oben verbraucht
    assert.equal((await extract(b.token)).status, 400);
    assert.equal((await extract(b.token)).status, 429, 'Tageslimit');
    process.env.SIGNUPS_ENABLED = 'false';
    const closed = await call('/auth/register', {
        method: 'POST',
        body: { name: 'T', email: 'c@test.de', password: 'Passw0rd!x' },
    });
    assert.equal(closed.status, 403, 'Registrierung geschlossen');

    console.log('api: alle Checks bestanden ✓');
} finally {
    server?.close();
    await mongoose.disconnect();
    mongod.kill();
    await new Promise((r) => mongod.once('exit', r));
    await rm(dbpath, { recursive: true, force: true });
}
