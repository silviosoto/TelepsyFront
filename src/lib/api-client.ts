import { API_CONFIG } from "@/config";

const API_URL = API_CONFIG.BASE_URL;

interface RequestOptions extends RequestInit {
    token?: string;
    skipAuth?: boolean;
}

export function clearAuthSession() {
    if (typeof window !== 'undefined') {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
    }
}

function isTokenExpired(token: string | null): boolean {
    if (!token) return true;

    try {
        const payloadPart = token.split('.')[1];
        if (!payloadPart) return true;

        const normalized = payloadPart.replace(/-/g, '+').replace(/_/g, '/');
        const payload = JSON.parse(atob(normalized));

        if (!payload.exp) return false;

        const nowInSeconds = Math.floor(Date.now() / 1000);
        return Number(payload.exp) <= nowInSeconds;
    } catch {
        return false;
    }
}

export async function fetchClient<T = any>(endpoint: string, options: RequestOptions = {}): Promise<T | null> {
    const headers = new Headers(options.headers);
    if (!(options.body instanceof FormData)) {
        headers.set('Content-Type', 'application/json');
    }

    const { skipAuth = false, token: explicitToken, ...fetchOptions } = options;
    const token = skipAuth
        ? null
        : (explicitToken ?? (typeof window !== 'undefined' ? localStorage.getItem('token') : null));

    if (token) {
        if (isTokenExpired(token)) {
            clearAuthSession();
            if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
                window.location.href = '/login';
            }
            throw new Error('Tu sesión ha expirado. Inicia sesión nuevamente.');
        }

        headers.set('Authorization', `Bearer ${token}`);
    }

    const urlWithCacheBust = endpoint.includes('?')
        ? `${endpoint}&_t=${Date.now()}`
        : `${endpoint}?_t=${Date.now()}`;

    const config: RequestInit = {
        ...fetchOptions,
        headers,
        cache: 'no-store'
    };

    try {
        const response = await fetch(`${API_URL}${urlWithCacheBust}`, config);

        if (!response.ok) {
            if (!skipAuth && (response.status === 401 || response.status === 403)) {
                clearAuthSession();
                if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
                    window.location.href = '/login';
                }
            }

            const errorBody = await response.json().catch(() => ({}));
            const structuredErrorMessage = Array.isArray(errorBody.errors)
                ? errorBody.errors[0]?.message
                : errorBody.errors && typeof errorBody.errors === 'object'
                    ? Object.values(errorBody.errors).flat()[0]
                    : undefined;
            const message = errorBody.message || structuredErrorMessage || errorBody.error || `Error ${response.status}: ${response.statusText}`;
            throw new Error(!skipAuth && (response.status === 401 || response.status === 403) ? 'Tu sesión ha expirado. Inicia sesión nuevamente.' : message);
        }

        const contentType = response.headers.get('content-type');
        if (response.status === 204 || !contentType || !contentType.includes('application/json')) {
            return null;
        }

        const text = await response.text();
        return text ? JSON.parse(text) : null;
    } catch (error) {
        throw error;
    }
}
