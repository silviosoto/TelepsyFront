import { clearAuthSession, fetchClient } from "@/lib/api-client";

export const authService = {
    async login(credentials: any) {
        return fetchClient('/auth/login', {
            method: 'POST',
            body: JSON.stringify(credentials)
        });
    },

    async register(userData: any) {
        return fetchClient('/auth/register', {
            method: 'POST',
            body: JSON.stringify(userData)
        });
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
