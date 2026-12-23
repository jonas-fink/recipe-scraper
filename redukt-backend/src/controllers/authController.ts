import type { RequestHandler } from 'express';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { User, RefreshToken } from '#models';
import { hashMcpToken, newMcpToken } from '../mcp.ts';
import type {
    RegisterInput,
    LoginInput,
    ChangeEmailInput,
    ChangePasswordInput,
} from '#schemas';

const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const DUMMY_HASH = bcrypt.hashSync('timing-dummy', 12);

const signAccess = (userId: string, role: 'user' | 'admin') =>
    jwt.sign({ userId, role }, process.env.JWT_ACCESS_SECRET as string, {
        algorithm: 'HS256',
        expiresIn: '15m',
    });

const signRefresh = (userId: string) =>
    jwt.sign({ userId }, process.env.JWT_REFRESH_SECRET as string, {
        algorithm: 'HS256',
        expiresIn: '7d',
        jwtid: crypto.randomUUID(),
    });

const hashToken = (token: string) =>
    crypto.createHash('sha256').update(token).digest('hex');

const issueRefreshToken = async (userId: string, family?: string) => {
    const token = signRefresh(userId);
    await RefreshToken.create({
        userId,
        tokenHash: hashToken(token),
        family: family ?? crypto.randomUUID(),
        expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
    });
    return token;
};

const isProd = process.env.NODE_ENV === 'production';
const COOKIE_OPTS = {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? ('none' as const) : ('strict' as const),
    path: '/api/v1/auth',
    maxAge: REFRESH_TTL_MS,
};
const CLEAR_COOKIE_OPTS = {
    httpOnly: COOKIE_OPTS.httpOnly,
    secure: COOKIE_OPTS.secure,
    sameSite: COOKIE_OPTS.sameSite,
    path: COOKIE_OPTS.path,
};

export const register: RequestHandler<{}, {}, RegisterInput> = async (
    req,
    res,
) => {
    // Duplicate email (11000) is mapped to 409 in errorHandler.
    const { name, email, password } = req.body;
    const user = await User.create({ name, email, password });
    const accessToken = signAccess(user.id, user.role);
    const refreshToken = await issueRefreshToken(user.id);

    res.cookie('refreshToken', refreshToken, COOKIE_OPTS);
    res.status(201).json({ data: { accessToken, user } });
};

export const login: RequestHandler<{}, {}, LoginInput> = async (req, res) => {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+password');
    // Auch ohne User bcrypt laufen lassen → kein Timing-Orakel für E-Mail-Enumeration.
    const valid = user
        ? await user.comparePassword(password)
        : await bcrypt.compare(password, DUMMY_HASH);
    if (!user || !valid) {
        res.status(401).json({ message: 'E-Mail oder Passwort ungültig' });
        return;
    }

    const oldToken = req.cookies?.refreshToken;
    if (oldToken) {
        await RefreshToken.deleteOne({ tokenHash: hashToken(oldToken) });
    }

    const accessToken = signAccess(user.id, user.role);
    const refreshToken = await issueRefreshToken(user.id);

    res.cookie('refreshToken', refreshToken, COOKIE_OPTS);
    res.json({ data: { accessToken, user } });
};

export const refresh: RequestHandler = async (req, res) => {
    const token = req.cookies?.refreshToken;
    if (!token) {
        res.status(401).json({ message: 'Kein Refresh-Token' });
        return;
    }

    let payload: { userId: string };
    try {
        payload = jwt.verify(token, process.env.JWT_REFRESH_SECRET as string, {
            algorithms: ['HS256'],
        }) as { userId: string };
    } catch {
        res.status(403).json({ message: 'Ungültiges Refresh-Token' });
        return;
    }

    const tokenHash = hashToken(token);
    const stored = await RefreshToken.findOne({ tokenHash });

    if (!stored) {
        res.status(401).json({ message: 'Token unbekannt' });
        return;
    }

    // Wiederverwendung eines rotierten/widerrufenen Tokens = vermutlich gestohlen
    // → ganze Familie widerrufen.
    if (stored.replacedByHash || stored.revokedAt) {
        await RefreshToken.updateMany(
            { family: stored.family, revokedAt: { $exists: false } },
            { $set: { revokedAt: new Date() } },
        );
        res.status(403).json({
            message: 'Sitzung ungültig – bitte neu anmelden',
        });
        return;
    }

    const user = await User.findById(payload.userId);
    if (!user || stored.userId.toString() !== user.id) {
        res.status(403).json({
            message: 'Sitzung ungültig – bitte neu anmelden',
        });
        return;
    }

    const newRefresh = await issueRefreshToken(user.id, stored.family);
    const newHash = hashToken(newRefresh);
    const claimed = await RefreshToken.updateOne(
        {
            _id: stored._id,
            replacedByHash: { $exists: false },
            revokedAt: { $exists: false },
        },
        { $set: { replacedByHash: newHash, revokedAt: new Date() } },
    );

    if (claimed.matchedCount === 0) {
        await RefreshToken.deleteOne({ tokenHash: newHash });
        await RefreshToken.updateMany(
            { family: stored.family, revokedAt: { $exists: false } },
            { $set: { revokedAt: new Date() } },
        );
        res.status(403).json({
            message: 'Sitzung ungültig – bitte neu anmelden',
        });
        return;
    }

    res.cookie('refreshToken', newRefresh, COOKIE_OPTS);
    res.json({ data: { accessToken: signAccess(user.id, user.role) } });
};

export const logout: RequestHandler = async (req, res) => {
    const token = req.cookies?.refreshToken;
    if (token) {
        await RefreshToken.deleteOne({ tokenHash: hashToken(token) });
    }
    res.clearCookie('refreshToken', CLEAR_COOKIE_OPTS);
    res.status(204).end();
};

export const changeEmail: RequestHandler<{}, {}, ChangeEmailInput> = async (
    req,
    res,
) => {
    const { email, currentPassword } = req.body;
    const user = await User.findById(req.userId).select('+password');
    if (!user) {
        res.status(404).json({ message: 'Benutzer nicht gefunden' });
        return;
    }
    if (!(await user.comparePassword(currentPassword))) {
        res.status(401).json({ message: 'E-Mail oder Passwort ungültig' });
        return;
    }
    const normalized = email.toLowerCase();
    if (normalized === user.email.toLowerCase()) {
        res.status(400).json({ message: 'E-Mail-Adresse ist unverändert' });
        return;
    }
    const taken = await User.findOne({ email: normalized });
    if (taken) {
        res.status(409).json({
            message: 'E-Mail-Adresse wird bereits verwendet',
        });
        return;
    }
    user.email = normalized;
    await user.save();
    res.json({ data: user });
};

export const changePassword: RequestHandler<
    {},
    {},
    ChangePasswordInput
> = async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.userId).select('+password');
    if (!user) {
        res.status(404).json({ message: 'Benutzer nicht gefunden' });
        return;
    }
    if (!(await user.comparePassword(currentPassword))) {
        res.status(401).json({ message: 'E-Mail oder Passwort ungültig' });
        return;
    }
    if (currentPassword === newPassword) {
        res.status(400).json({
            message: 'Neues Passwort muss sich vom aktuellen unterscheiden',
        });
        return;
    }

    user.password = newPassword;
    await user.save();

    await RefreshToken.deleteMany({ userId: user._id });
    const refreshToken = await issueRefreshToken(user.id);
    const accessToken = signAccess(user.id, user.role);

    res.cookie('refreshToken', refreshToken, COOKIE_OPTS);
    res.json({ data: { accessToken, user } });
};

export const me: RequestHandler = async (req, res) => {
    const user = await User.findById(req.userId).select('+mcpTokenHash');
    if (!user) {
        res.status(404).json({ message: 'Benutzer nicht gefunden' });
        return;
    }
    res.json({ data: { ...user.toJSON(), hasMcpToken: !!user.mcpTokenHash } });
};

/** POST /api/v1/auth/mcp-token — neues MCP-Token (ersetzt das alte), nur einmal sichtbar.
 *  Passwort nötig: das Token läuft nie ab, eine gestohlene Sitzung soll keins prägen können.
 *  403 statt 401, damit der Client nicht in den Refresh-Retry läuft. */
export const createMcpToken: RequestHandler = async (req, res) => {
    const user = await User.findById(req.userId).select('+password');
    if (!user || !(await user.comparePassword(req.body.currentPassword))) {
        res.status(403).json({ message: 'Passwort ist falsch' });
        return;
    }
    const token = newMcpToken();
    user.mcpTokenHash = hashMcpToken(token);
    await user.save();
    res.status(201).json({ data: { token } });
};

/** DELETE /api/v1/auth/mcp-token — Token widerrufen. */
export const revokeMcpToken: RequestHandler = async (req, res) => {
    await User.updateOne({ _id: req.userId }, { $unset: { mcpTokenHash: 1 } });
    res.status(204).end();
};
