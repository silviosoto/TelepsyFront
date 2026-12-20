import { clearAuthSession, fetchClient } from "@/lib/api-client";

export interface AuthResponse {
    token: string;
    userId: string;
    email: string;
    role: string;
    firstName: string;
    lastName: string;
    requiresProfileCompletion?: boolean;
}

export interface GoogleLoginPayload {
    idToken: string;
}

export const authService = {
    async login(credentials: { email: string; password: string }): Promise<AuthResponse> {
        const response = await fetchClient<AuthResponse>('/auth/login', {
            method: 'POST',
            body: JSON.stringify(credentials)
        });
        if (!response) {
            throw new Error('No se recibió respuesta del servidor de autenticación.');
        }
        return response;
    },

    async googleLogin(payload: GoogleLoginPayload): Promise<AuthResponse> {
        const response = await fetchClient<AuthResponse>('/auth/google-login', {
            method: 'POST',
            body: JSON.stringify(payload)
        });
        if (!response) {
            throw new Error('No se recibió respuesta al autenticar con Google.');
        }
        return response;
    },

    async register(userData: any) {
        return fetchClient('/auth/register', {
            method: 'POST',
            body: JSON.stringify(userData)
        });
    },

    persistSession(data: AuthResponse) {
        if (typeof window !== 'undefined') {
            localStorage.setItem('token', data.token);
            const user = {
                id: data.userId,
                email: data.email,
                role: data.role,
                firstName: data.firstName,
                lastName: data.lastName,
                requiresProfileCompletion: Boolean(data.requiresProfileCompletion)
            };
            localStorage.setItem('user', JSON.stringify(user));
        }
    },

    updateStoredUser(updates: Partial<{ firstName: string; lastName: string; requiresProfileCompletion: boolean }>) {
        if (typeof window !== 'undefined') {
            const current = this.getUser();
            if (current) {
                localStorage.setItem('user', JSON.stringify({ ...current, ...updates }));
            }
        }
    },

    getDashboardRoute(role?: string | null, email?: string | null, requiresProfileCompletion?: boolean): string {
        if (role === "Patient" && requiresProfileCompletion) {
            return "/complete-profile";
        }
        if (role === "Admin") {
            return "/dashboard/admin";
        }
        if (role === "Psychologist" || email?.includes("psych")) {
            return "/dashboard/psychologist";
        }
        return "/dashboard/patient";
    },

    async logout() {
        clearAuthSession();
        if (typeof window !== 'undefined') {
            window.location.href = '/login';
        }
    },

    getToken() {
        if (typeof window !== 'undefined') {
            const token = localStorage.getItem('token');
            return token && !token.startsWith('undefined') ? token : null;
        }
        return null;
    },

    isAuthenticated() {
        const token = this.getToken();
        return !!token && !token.startsWith('undefined');
    },

    getRole() {
        return this.getUser()?.role || null;
    },

    getUser() {
        if (typeof window !== 'undefined') {
            const userStr = localStorage.getItem('user');
            if (userStr) {
                try {
                    return JSON.parse(userStr);
                } catch (e) {
                    console.error("Error parsing user from localStorage", e);
                    clearAuthSession();
                }
            }
        }
        return null;
    },

    async forgotPassword(email: string) {
        return fetchClient('/auth/forgot-password', {
            method: 'POST',
            body: JSON.stringify({ email })
        });
    },

    async resetPassword(data: any) {
        return fetchClient('/auth/reset-password', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }
};
