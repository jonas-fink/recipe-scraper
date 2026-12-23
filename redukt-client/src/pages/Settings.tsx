import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check, Copy, LogOut } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { api, setAccessToken, type ApiError } from '../utils/api';
import type { AuthUser } from '../types';
import AuthField from '../components/shared/AuthField';
import {
    changeEmailSchema,
    changePasswordSchema,
    mcpTokenSchema,
    type ChangeEmailFormData,
    type ChangePasswordFormData,
    type McpTokenFormData,
} from '../schemas/authSchemas';
import { syncFavicon } from '../utils/favicon';

// Muss zu den :root[data-accent]-Regeln in index.css passen.
const ACCENTS = [
    { key: 'lime', label: 'Lime', hex: '#c8f25c' },
    { key: 'cyan', label: 'Cyan', hex: '#5ce6f2' },
    { key: 'orange', label: 'Orange', hex: '#ffb259' },
    { key: 'pink', label: 'Pink', hex: '#ff9ccf' },
    { key: 'violet', label: 'Violett', hex: '#b9a6ff' },
] as const;

const section = 'flex flex-col gap-4 border-t border-border pt-6';
const primaryButton =
    'flex h-12 cursor-pointer items-center justify-center gap-2 rounded-md bg-primary px-5 font-bold text-bg hover:bg-primary-soft disabled:cursor-default disabled:opacity-60 md:self-start';
const outlineButton =
    'flex h-11 cursor-pointer items-center justify-center gap-2 rounded-md border border-border-strong px-4 hover:bg-elevated md:self-start';
const secondaryButton = `${outlineButton} text-text`;

const status = (e: unknown) => (e as ApiError).status;

const EmailForm = () => {
    const { user, setUser } = useAuth();
    const {
        register,
        handleSubmit,
        reset,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<ChangeEmailFormData>({
        resolver: zodResolver(changeEmailSchema),
        defaultValues: { email: user?.email ?? '' },
    });

    const onSubmit = async (data: ChangeEmailFormData) => {
        try {
            const updated = await api.patch<AuthUser>('/auth/email', data);
            setUser((u) => u && { ...u, email: updated.email });
            reset({ email: updated.email, currentPassword: '' });
            toast.success('E-Mail-Adresse geändert');
        } catch (e) {
            if (status(e) === 401)
                setError('currentPassword', { message: 'Passwort ist falsch' });
            else
                setError(status(e) === 409 ? 'email' : 'root', {
                    message: (e as Error).message,
                });
        }
    };

    return (
        <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="flex flex-col gap-4"
        >
            <h3 className="font-medium">E-Mail-Adresse</h3>
            <AuthField
                id="email"
                label="E-Mail"
                type="email"
                autoComplete="email"
                registration={register('email')}
                error={errors.email?.message}
            />
            <AuthField
                id="email-password"
                label="Aktuelles Passwort"
                type="password"
                autoComplete="current-password"
                registration={register('currentPassword')}
                error={errors.currentPassword?.message}
            />
            {errors.root && (
                <p role="alert" className="text-sm text-danger">
                    {errors.root.message}
                </p>
            )}
            <button disabled={isSubmitting} className={primaryButton}>
                {isSubmitting ? 'Speichere…' : 'E-Mail ändern'}
            </button>
        </form>
    );
};

const PasswordForm = () => {
    const {
        register,
        handleSubmit,
        reset,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<ChangePasswordFormData>({
        resolver: zodResolver(changePasswordSchema),
    });

    const onSubmit = async ({
        currentPassword,
        newPassword,
    }: ChangePasswordFormData) => {
        try {
            // Andere Sitzungen enden; diese bekommt ein neues Access-Token.
            const { accessToken } = await api.patch<{ accessToken: string }>(
                '/auth/password',
                { currentPassword, newPassword },
            );
            setAccessToken(accessToken);
            reset();
            toast.success('Passwort geändert', {
                description: 'Andere Geräte sind jetzt abgemeldet.',
            });
        } catch (e) {
            setError(status(e) === 401 ? 'currentPassword' : 'root', {
                message:
                    status(e) === 401
                        ? 'Passwort ist falsch'
                        : (e as Error).message,
            });
        }
    };

    return (
        <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="flex flex-col gap-4"
        >
            <h3 className="font-medium">Passwort</h3>
            <AuthField
                id="current-password"
                label="Aktuelles Passwort"
                type="password"
                autoComplete="current-password"
                registration={register('currentPassword')}
                error={errors.currentPassword?.message}
            />
            <AuthField
                id="new-password"
                label="Neues Passwort"
                type="password"
                autoComplete="new-password"
                registration={register('newPassword')}
                error={errors.newPassword?.message}
            />
            <AuthField
                id="confirm-password"
                label="Neues Passwort wiederholen"
                type="password"
                autoComplete="new-password"
                registration={register('confirmNewPassword')}
                error={errors.confirmNewPassword?.message}
            />
            {errors.root && (
                <p role="alert" className="text-sm text-danger">
                    {errors.root.message}
                </p>
            )}
            <button disabled={isSubmitting} className={primaryButton}>
                {isSubmitting ? 'Speichere…' : 'Passwort ändern'}
            </button>
        </form>
    );
};

// Wie das Inline-Skript in index.html, plus Speichern.
const applyAccent = (key: string) => {
    const root = document.documentElement;
    if (key === 'lime') {
        root.removeAttribute('data-accent');
        localStorage.removeItem('accent');
    } else {
        root.setAttribute('data-accent', key);
        localStorage.setItem('accent', key);
    }
    syncFavicon();
};

const AccentPicker = () => {
    const [accent, setAccent] = useState(
        () => document.documentElement.dataset.accent ?? 'lime',
    );
    const choose = (key: string) => {
        setAccent(key);
        applyAccent(key);
    };

    return (
        <fieldset className="flex flex-col gap-3">
            <legend className="mb-3 font-medium">Akzentfarbe</legend>
            <div className="flex flex-wrap gap-4">
                {ACCENTS.map(({ key, label, hex }) => (
                    <label
                        key={key}
                        className="flex cursor-pointer flex-col items-center gap-1.5"
                    >
                        <input
                            type="radio"
                            name="accent"
                            value={key}
                            checked={accent === key}
                            onChange={() => choose(key)}
                            className="peer sr-only"
                        />
                        <span
                            style={{ background: hex }}
                            className="flex size-11 items-center justify-center rounded-full text-bg ring-offset-2 ring-offset-bg peer-checked:ring-2 peer-checked:ring-text peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-text"
                        >
                            {accent === key && (
                                <Check
                                    size={20}
                                    strokeWidth={2.5}
                                    aria-hidden
                                />
                            )}
                        </span>
                        <span className="label-mono text-[10px]">{label}</span>
                    </label>
                ))}
            </div>
            <p className="text-xs text-text-muted">Gilt für dieses Gerät.</p>
        </fieldset>
    );
};

const McpToken = () => {
    const { user, setUser } = useAuth();
    const [asking, setAsking] = useState(false);
    const [token, setToken] = useState<string | null>(null);
    const [copied, setCopied] = useState(false);
    // Dev: API auf eigener Origin (VITE_API_URL), Self-Hosting: gleiche Origin.
    const endpoint = `${import.meta.env.VITE_API_URL || location.origin}/api/v1/mcp`;
    const {
        register,
        handleSubmit,
        reset,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<McpTokenFormData>({ resolver: zodResolver(mcpTokenSchema) });

    const create = async (data: McpTokenFormData) => {
        try {
            const res = await api.post<{ token: string }>(
                '/auth/mcp-token',
                data,
            );
            setToken(res.token);
            setCopied(false);
            setAsking(false);
            reset();
            setUser((u) => u && { ...u, hasMcpToken: true });
        } catch (e) {
            setError('currentPassword', { message: (e as Error).message });
        }
    };

    const revoke = async () => {
        try {
            await api.delete('/auth/mcp-token');
            setToken(null);
            setUser((u) => u && { ...u, hasMcpToken: false });
            toast.success('Token widerrufen');
        } catch (e) {
            toast.error('Widerrufen fehlgeschlagen', {
                description: (e as Error).message,
            });
        }
    };

    const copy = async () => {
        await navigator.clipboard.writeText(token!);
        setCopied(true);
    };

    return (
        <div className="flex flex-col gap-4">
            <h3 className="font-medium">Chat-Assistent (MCP)</h3>
            <p className="text-sm text-text-muted">
                Verbinde Claude oder einen anderen Chat-Assistenten mit deiner
                Bibliothek: Rezepte lesen, anlegen und bearbeiten. Trage dort{' '}
                <code className="font-mono text-text">{endpoint}</code> als
                MCP-Server ein, mit dem Header{' '}
                <code className="font-mono text-text">
                    Authorization: Bearer &lt;Token&gt;
                </code>
                .
            </p>

            {token && (
                <div className="flex flex-col gap-2 rounded-md border border-primary/60 bg-surface p-3">
                    <span className="label-mono text-primary">
                        Nur jetzt sichtbar – kopiere es dir
                    </span>
                    <div className="flex items-center gap-2">
                        <code className="min-w-0 flex-1 font-mono text-sm break-all">
                            {token}
                        </code>
                        <button
                            onClick={copy}
                            aria-label="Token kopieren"
                            className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-md border border-border-strong text-text hover:bg-elevated"
                        >
                            {copied ? (
                                <Check size={18} aria-hidden />
                            ) : (
                                <Copy size={18} strokeWidth={1.5} aria-hidden />
                            )}
                        </button>
                    </div>
                </div>
            )}

            {asking ? (
                <form
                    onSubmit={handleSubmit(create)}
                    noValidate
                    className="flex flex-col gap-4"
                >
                    <AuthField
                        id="mcp-password"
                        label="Aktuelles Passwort"
                        type="password"
                        autoComplete="current-password"
                        registration={register('currentPassword')}
                        error={errors.currentPassword?.message}
                    />
                    <div className="flex flex-wrap gap-2">
                        <button
                            disabled={isSubmitting}
                            className={primaryButton}
                        >
                            {isSubmitting ? 'Erzeuge…' : 'Token erzeugen'}
                        </button>
                        <button
                            type="button"
                            onClick={() => setAsking(false)}
                            className={secondaryButton}
                        >
                            Abbrechen
                        </button>
                    </div>
                </form>
            ) : (
                <div className="flex flex-wrap gap-2">
                    <button
                        onClick={() => setAsking(true)}
                        className={
                            user?.hasMcpToken ? secondaryButton : primaryButton
                        }
                    >
                        {user?.hasMcpToken
                            ? 'Neues Token (ersetzt das alte)'
                            : 'Token erzeugen'}
                    </button>
                    {user?.hasMcpToken && (
                        <button
                            onClick={revoke}
                            className={`${outlineButton} text-danger`}
                        >
                            Widerrufen
                        </button>
                    )}
                </div>
            )}
        </div>
    );
};

const Settings = () => {
    const { user, logout } = useAuth();

    return (
        <div className="flex w-full max-w-xl flex-col gap-6 px-5 py-6">
            <div className="flex flex-col gap-1">
                <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
                    Einstellungen
                </h1>
                <p className="label-mono">{user?.email}</p>
            </div>

            <section aria-label="Darstellung" className={section}>
                <AccentPicker />
            </section>
            <section aria-label="Konto" className={section}>
                <EmailForm />
            </section>
            <section aria-label="Passwort" className={section}>
                <PasswordForm />
            </section>
            <section aria-label="Chat-Assistent" className={section}>
                <McpToken />
            </section>
            <section className={section}>
                <button
                    onClick={logout}
                    className={`${outlineButton} text-text hover:text-danger`}
                >
                    <LogOut size={18} strokeWidth={1.5} aria-hidden />
                    Abmelden
                </button>
            </section>
        </div>
    );
};

export default Settings;
