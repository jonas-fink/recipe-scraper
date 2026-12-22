import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import dns from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';

const execFileAsync = promisify(execFile);

const YTDLP = process.env.YTDLP_PATH ?? 'yt-dlp';

// Video-Plattformen laufen über yt-dlp (Caption-Text). Alle anderen http(s)-Hosts
// werden als klassische Rezept-Webseite behandelt (schema.org Recipe JSON-LD).
const VIDEO_HOSTS = [
    'instagram.com',
    'facebook.com',
    'fb.watch',
    'tiktok.com',
    'youtube.com',
    'youtu.be',
];

export interface ScrapedText {
    source: string;
    title?: string;
    text: string;
}

const fail = (message: string, status: number): Error =>
    new Error(message, { cause: { status } });

const matchesHost = (host: string, base: string): boolean =>
    host === base || host.endsWith(`.${base}`);

const isVideoHost = (host: string): boolean =>
    VIDEO_HOSTS.some((h) => matchesHost(host, h));

// Private/reservierte Netze. Geprüft wird bei IP-Literalen direkt in
// assertSafeUrl und bei Hostnamen erst nach DNS-Auflösung im lookup-Hook des
// Sockets (safeLookup) → kein DNS-Rebinding, kein Redirect-Bypass.
// Zwei Listen: BlockList matcht IPv4 sonst auch gegen ::ffff:0:0/96.
const BLOCKED_V4 = new net.BlockList();
const BLOCKED_V6 = new net.BlockList();
for (const [a, p] of [
    ['0.0.0.0', 8],
    ['10.0.0.0', 8],
    ['100.64.0.0', 10],
    ['127.0.0.0', 8],
    ['169.254.0.0', 16],
    ['172.16.0.0', 12],
    ['192.0.0.0', 24],
    ['192.168.0.0', 16],
    ['198.18.0.0', 15],
    ['224.0.0.0', 3],
] as const)
    BLOCKED_V4.addSubnet(a, p, 'ipv4');
for (const [a, p] of [
    ['::', 127], // :: + ::1
    ['::ffff:0:0', 96], // IPv4-mapped
    ['64:ff9b::', 96], // NAT64
    ['fc00::', 7],
    ['fe80::', 10],
    ['ff00::', 8],
] as const)
    BLOCKED_V6.addSubnet(a, p, 'ipv6');

export const isBlockedIp = (ip: string): boolean =>
    net.isIP(ip) === 6
        ? BLOCKED_V6.check(ip, 'ipv6')
        : BLOCKED_V4.check(ip, 'ipv4');

const assertSafeUrl = (url: string): URL => {
    let parsed: URL;
    try {
        parsed = new URL(url);
    } catch {
        throw fail('Ungültige URL', 400);
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        throw fail('Nur http/https-URLs erlaubt', 400);
    }
    const host = parsed.hostname.replace(/^\[|\]$/g, '').replace(/\.$/, '');
    if (
        host === 'localhost' ||
        host.endsWith('.localhost') ||
        host.endsWith('.local') ||
        (net.isIP(host) && isBlockedIp(host))
    ) {
        throw fail('Host nicht erlaubt', 400);
    }
    return parsed;
};

const safeLookup: net.LookupFunction = (hostname, options, cb) => {
    dns.lookup(hostname, { ...options, all: true }, (err, addrs) => {
        if (err) return cb(err, '', 0);
        if (addrs.length === 0 || addrs.some((a) => isBlockedIp(a.address))) {
            return cb(
                fail('Host nicht erlaubt', 400) as NodeJS.ErrnoException,
                '',
                0,
            );
        }
        if (options.all) return cb(null, addrs as never);
        cb(null, addrs[0].address, addrs[0].family);
    });
};

const MAX_BYTES = 5_000_000;
const MAX_REDIRECTS = 3;

/** GET mit IP-Prüfung pro Socket, manuellen Redirects und Byte-Cap beim Streamen. */
const safeGet = (
    url: URL,
    signal: AbortSignal,
    hops = MAX_REDIRECTS,
): Promise<string> =>
    new Promise((resolve, reject) => {
        const req = (url.protocol === 'https:' ? https : http).get(
            url,
            {
                lookup: safeLookup,
                signal,
                headers: {
                    // Manche Seiten blocken den Default-UA.
                    'user-agent':
                        'Mozilla/5.0 (compatible; Redukt/1.0; +https://github.com/jonas-fink/redukt)',
                    accept: 'text/html',
                },
            },
            (res) => {
                const status = res.statusCode ?? 0;
                if (status >= 300 && status < 400 && res.headers.location) {
                    res.resume();
                    if (hops === 0)
                        return reject(fail('Zu viele Weiterleitungen', 502));
                    try {
                        const next = assertSafeUrl(
                            new URL(res.headers.location, url).href,
                        );
                        resolve(safeGet(next, signal, hops - 1));
                    } catch (e) {
                        reject(e);
                    }
                    return;
                }
                if (status < 200 || status >= 300) {
                    res.resume();
                    return reject(new Error(`HTTP ${status}`));
                }
                if (Number(res.headers['content-length']) > MAX_BYTES) {
                    return req.destroy(fail('Seite zu groß', 502));
                }
                const chunks: Buffer[] = [];
                let size = 0;
                res.on('data', (c: Buffer) => {
                    size += c.length;
                    if (size > MAX_BYTES) {
                        req.destroy(fail('Seite zu groß', 502));
                    } else chunks.push(c);
                });
                res.on('end', () =>
                    resolve(Buffer.concat(chunks).toString('utf8')),
                );
                res.on('error', reject);
            },
        );
        req.on('error', reject);
    });

/**
 * Extrahiert Rezept-Text aus einer URL: Video-Hosts über yt-dlp (Caption),
 * alle anderen Webseiten über schema.org Recipe JSON-LD.
 */
export const extractText = async (url: string): Promise<ScrapedText> => {
    const parsed = assertSafeUrl(url);
    const host = parsed.hostname.replace(/^www\./, '');
    return isVideoHost(host)
        ? extractVideoText(parsed)
        : fetchRecipeText(parsed);
};

const extractVideoText = async (parsed: URL): Promise<ScrapedText> => {
    let stdout: string;
    try {
        ({ stdout } = await execFileAsync(
            YTDLP,
            [
                '--dump-json',
                '--no-warnings',
                '--skip-download',
                '--',
                parsed.href,
            ],
            { timeout: 30_000, maxBuffer: 10 * 1024 * 1024 },
        ));
    } catch (err) {
        const msg = (err as { stderr?: string }).stderr ?? String(err);
        if (/private|login|not available|unavailable/i.test(msg)) {
            throw fail('Inhalt privat oder nicht verfügbar', 422);
        }
        if ((err as { code?: string }).code === 'ENOENT') {
            throw fail(
                'yt-dlp ist nicht installiert (brew install yt-dlp)',
                500,
            );
        }
        throw fail('Konnte den Inhalt nicht abrufen', 502);
    }
    return parseDumpJson(stdout, parsed.href);
};

/** Reine Parsing-Logik, separat für Tests (kein Netzwerk). */
export const parseDumpJson = (stdout: string, source: string): ScrapedText => {
    let data: { title?: string; description?: string };
    try {
        data = JSON.parse(stdout);
    } catch {
        throw fail('Unerwartete Antwort von yt-dlp', 502);
    }
    const text = (data.description ?? '').trim();
    if (!text) {
        throw fail('Kein Beschreibungstext gefunden', 422);
    }
    return { source, title: data.title?.trim() || undefined, text };
};

/** Lädt die Webseite und baut aus dem JSON-LD Recipe einen Text-Blob für Gemini. */
const fetchRecipeText = async (parsed: URL): Promise<ScrapedText> => {
    let html: string;
    try {
        html = await safeGet(parsed, AbortSignal.timeout(15_000));
    } catch (err) {
        if ((err as { cause?: { status?: number } }).cause?.status) throw err;
        throw fail('Konnte die Seite nicht abrufen', 502);
    }

    const recipe = extractJsonLdRecipe(html);
    if (!recipe) {
        throw fail(
            'Kein Rezept auf dieser Seite gefunden (kein schema.org Recipe)',
            422,
        );
    }
    return recipeNodeToText(recipe, parsed.href);
};

type JsonLdNode = Record<string, unknown>;

const hasType = (node: JsonLdNode, type: string): boolean => {
    const t = node['@type'];
    return Array.isArray(t) ? t.includes(type) : t === type;
};

/** Findet den ersten Recipe-Knoten in beliebig verschachteltem JSON-LD. */
const findRecipe = (data: unknown): JsonLdNode | null => {
    if (Array.isArray(data)) {
        for (const item of data) {
            const found = findRecipe(item);
            if (found) return found;
        }
        return null;
    }
    if (data && typeof data === 'object') {
        const node = data as JsonLdNode;
        if (hasType(node, 'Recipe')) return node;
        if (node['@graph']) return findRecipe(node['@graph']);
    }
    return null;
};

/** Pure: extrahiert den Recipe-Knoten aus HTML (für Tests, kein Netzwerk). */
export const extractJsonLdRecipe = (html: string): JsonLdNode | null => {
    const re =
        /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
    let m: RegExpExecArray | null;
    while ((m = re.exec(html)) !== null) {
        let data: unknown;
        try {
            data = JSON.parse(m[1].trim());
        } catch {
            continue; // defektes JSON-LD-Block überspringen
        }
        const recipe = findRecipe(data);
        if (recipe) return recipe;
    }
    return null;
};

const asArray = <T>(v: T | T[] | undefined): T[] =>
    v == null ? [] : Array.isArray(v) ? v : [v];

/** recipeInstructions kann String, HowToStep[] oder HowToSection[] sein. */
const flattenInstructions = (instr: unknown): string[] => {
    const out: string[] = [];
    for (const item of asArray(instr as unknown[] | unknown)) {
        if (typeof item === 'string') {
            out.push(item);
        } else if (item && typeof item === 'object') {
            const node = item as JsonLdNode;
            if (node.itemListElement) {
                out.push(...flattenInstructions(node.itemListElement));
            } else if (typeof node.text === 'string') {
                out.push(node.text);
            }
        }
    }
    return out.map((s) => s.trim()).filter(Boolean);
};

const str = (v: unknown): string | undefined =>
    typeof v === 'string' && v.trim() ? v.trim() : undefined;

/** Baut aus dem JSON-LD Recipe einen Klartext-Blob, den parseRecipe strukturiert. */
export const recipeNodeToText = (
    node: JsonLdNode,
    source: string,
): ScrapedText => {
    const title = str(node.name);
    const ingredients = asArray(node.recipeIngredient as string[])
        .map((s) => (typeof s === 'string' ? s.trim() : ''))
        .filter(Boolean);
    const steps = flattenInstructions(node.recipeInstructions);

    const lines: string[] = [];
    if (title) lines.push(title, '');
    const yieldVal = str(node.recipeYield) ?? str(asArray(node.recipeYield)[0]);
    if (yieldVal) lines.push(`Portionen: ${yieldVal}`);
    const time = str(node.totalTime) ?? str(node.cookTime);
    if (time) lines.push(`Zeit: ${time}`);
    if (ingredients.length) lines.push('', 'Zutaten:', ...ingredients);
    if (steps.length) lines.push('', 'Zubereitung:', ...steps);

    const text = lines.join('\n').trim();
    if (!ingredients.length && !steps.length) {
        throw fail('Rezept ohne Zutaten oder Schritte gefunden', 422);
    }
    return { source, title, text };
};

export { assertSafeUrl };
