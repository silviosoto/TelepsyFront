export const API_CONFIG = {
    BASE_URL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5002/api',
};

export const AUTH_CONFIG = {
    GOOGLE_CLIENT_ID: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '',
};

export const ANALYTICS_CONFIG = {
    GA_MEASUREMENT_ID: (process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || '').trim(),
    CLARITY_PROJECT_ID: (process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID || '').trim(),
    ENABLE_IN_DEV: process.env.NEXT_PUBLIC_ENABLE_ANALYTICS_IN_DEV === 'true',
};
