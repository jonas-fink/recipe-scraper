// Empty in dev (Vite proxy handles /api); set VITE_API_URL to a full origin in prod.
const BASE = `${import.meta.env.VITE_API_URL ?? ''}/api/v1`;

let accessToken: string | null = null;

export function setAccessToken(token: string | null) {
    accessToken = token;
}

export function getAccessToken(): string | null {
    return accessToken;
}

/** Fehler mit HTTP-Status — Seiten prüfen den Status, nicht den Meldungstext. */
export class ApiError extends Error {
    status: number;
    constructor(message: string, status: number) {
        super(message);
        this.status = status;
    }
}

let refreshPromise: Promise<boolean> | null = null;

export function tryRefresh(): Promise<boolean> {
    if (refreshPromise) return refreshPromise;
    refreshPromise = (async () => {
        try {
            const res = await fetch(`${BASE}/auth/refresh`, {
                method: 'POST',
                credentials: 'include',
            });
            if (!res.ok) return false;
            const json = await res.json();
            setAccessToken(json.data.accessToken);
            return true;
        } catch {
            return false;
        } finally {
            refreshPromise = null;
        }
    })();
    return refreshPromise;
}

const NO_REFRESH = ['/auth/login', '/auth/register', '/auth/refresh'];

async function request<T>(
    path: string,
    options: RequestInit = {},
    retry = true,
): Promise<T> {
    const isForm = options.body instanceof FormData;
    const res = await fetch(`${BASE}${path}`, {
        ...options,
        credentials: 'include',
        headers: {
            ...(isForm ? {} : { 'Content-Type': 'application/json' }),
            ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
            ...options.headers,
        },
    });

    // 401 von login/register = falsche Daten, keine abgelaufene Sitzung.
    if (res.status === 401 && retry && !NO_REFRESH.includes(path)) {
        const refreshed = await tryRefresh();
        if (refreshed) return request<T>(path, options, false);
        window.dispatchEvent(new Event('auth:logout'));
        throw new Error('Nicht autorisiert');
    }

    if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new ApiError(body?.message ?? `HTTP ${res.status}`, res.status);
    }

    if (res.status === 204) return undefined as T;

    const json = await res.json();
    return json.data as T;
}

export const api = {
    get<T>(path: string, signal?: AbortSignal) {
        return request<T>(path, { signal });
    },
    post<T>(path: string, body?: unknown) {
        return request<T>(path, { method: 'POST', body: JSON.stringify(body) });
    },
    patch<T>(path: string, body?: unknown) {
        return request<T>(path, {
            method: 'PATCH',
            body: JSON.stringify(body),
        });
    },
    delete<T>(path: string) {
        return request<T>(path, { method: 'DELETE' });
    },
    put<T>(path: string, body?: unknown) {
        return request<T>(path, { method: 'PUT', body: JSON.stringify(body) });
    },
    upload<T>(path: string, form: FormData) {
        return request<T>(path, { method: 'POST', body: form });
    },
};
