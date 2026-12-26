import { ANALYTICS_CONFIG } from "@/config";

export type AnalyticsConsentState = "granted" | "denied" | "unset";

export type AnalyticsSurface = "public" | "dashboard";

export type AnalyticsEventParams = Record<string, string | number | boolean | undefined>;

const CONSENT_STORAGE_KEY = "salumia_analytics_consent_v1";
const PURCHASE_TRACKED_PREFIX = "salumia_tracked_purchase_";

/**
 * Routes where clinical, video-call, auth-recovery, or internal admin data lives.
 * Clarity recording is never initialized (and is actively paused/stopped) on these routes,
 * and GA4 skips automatic pageview tracking to avoid leaking sensitive or internal activity.
 */
const SENSITIVE_ROUTE_PREFIXES = [
    "/session",
    "/dashboard/psychologist/patients",
    "/dashboard/psychologist/reports",
    "/dashboard/admin",
    "/reset-password",
    "/forgot-password",
];

declare global {
    interface Window {
        dataLayer?: unknown[];
        gtag?: (...args: unknown[]) => void;
        clarity?: (...args: unknown[]) => void;
        [key: `ga-disable-${string}`]: boolean | undefined;
    }
}

function isBrowser(): boolean {
    return typeof window !== "undefined";
}

function isLocalHostname(): boolean {
    if (!isBrowser()) return false;
    const host = window.location.hostname;
    return host === "localhost" || host === "127.0.0.1" || host === "[::1]";
}

export function isAnalyticsEnvironmentEnabled(): boolean {
    if (ANALYTICS_CONFIG.ENABLE_IN_DEV) {
        return true;
    }
    if (process.env.NODE_ENV !== "production") {
        return false;
    }
    if (isLocalHostname()) {
        return false;
    }
    return true;
}

export function hasGaConfigured(): boolean {
    return Boolean(ANALYTICS_CONFIG.GA_MEASUREMENT_ID);
}

export function hasClarityConfigured(): boolean {
    return Boolean(ANALYTICS_CONFIG.CLARITY_PROJECT_ID);
}

export function hasAnyAnalyticsConfigured(): boolean {
    return hasGaConfigured() || hasClarityConfigured();
}

export function getStoredConsent(): AnalyticsConsentState {
    if (!isBrowser()) return "unset";
    try {
        const value = localStorage.getItem(CONSENT_STORAGE_KEY);
        if (value === "granted" || value === "denied") {
            return value;
        }
    } catch {
        // Ignore storage restrictions
    }
    return "unset";
}

export function setStoredConsent(state: "granted" | "denied"): void {
    if (!isBrowser()) return;
    try {
        localStorage.setItem(CONSENT_STORAGE_KEY, state);
    } catch {
        // Ignore storage restrictions
    }

    applyConsentToProviders(state);
}

export function applyConsentToProviders(state: "granted" | "denied"): void {
    if (!isBrowser()) return;

    const granted = state === "granted";

    if (ANALYTICS_CONFIG.GA_MEASUREMENT_ID) {
        window[`ga-disable-${ANALYTICS_CONFIG.GA_MEASUREMENT_ID}`] = !granted;
    }

    if (typeof window.gtag === "function") {
        window.gtag("consent", "update", {
            analytics_storage: granted ? "granted" : "denied",
            ad_storage: "denied",
            ad_user_data: "denied",
            ad_personalization: "denied",
        });
    }

    if (typeof window.clarity === "function") {
        try {
            window.clarity("consent", granted);
            if (!granted) {
                window.clarity("stop");
            }
        } catch {
            // Ignore Clarity API errors if script not fully hydrated
        }
    }
}

export function isTrackingAllowed(): boolean {
    if (!isBrowser()) return false;
    if (!isAnalyticsEnvironmentEnabled()) return false;
    return getStoredConsent() !== "denied";
}

export function isSensitiveRoute(pathname: string | null | undefined): boolean {
    if (!pathname) return false;
    return SENSITIVE_ROUTE_PREFIXES.some(
        (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    );
}

export function getRouteGroup(pathname: string): string {
    if (pathname === "/") return "landing";
    if (pathname.startsWith("/match") || pathname.startsWith("/test") || pathname.startsWith("/dashboard/patient/match")) return "match";
    if (pathname.startsWith("/psychologists") || pathname.startsWith("/dashboard/patient/psychologists")) return "psychologists";
    if (pathname.startsWith("/appointments/checkout")) return "checkout";
    if (pathname.startsWith("/payment/response")) return "payment_response";
    if (pathname.startsWith("/login") || pathname.startsWith("/register") || pathname.startsWith("/complete-profile")) return "auth";
    if (pathname.startsWith("/dashboard/patient")) return "patient_dashboard";
    if (pathname.startsWith("/dashboard/psychologist")) return "psychologist_dashboard";
    if (pathname.startsWith("/dashboard/admin")) return "admin_dashboard";
    if (pathname.startsWith("/session")) return "video_session";
    return "other";
}

function getSafeUserRole(): string {
    if (!isBrowser()) return "anonymous";
    try {
        const raw = localStorage.getItem("user");
        if (!raw) return "anonymous";
        const parsed = JSON.parse(raw) as { role?: string };
        const role = String(parsed?.role || "").toLowerCase();
        if (role === "patient" || role === "psychologist" || role === "admin") {
            return role;
        }
    } catch {
        // Ignore malformed storage
    }
    return "anonymous";
}

function cleanParams(params?: AnalyticsEventParams): Record<string, string | number | boolean> {
    if (!params) return {};
    const cleaned: Record<string, string | number | boolean> = {};
    for (const [key, value] of Object.entries(params)) {
        if (value !== undefined) {
            cleaned[key] = value;
        }
    }
    return cleaned;
}

export function setClarityTag(key: string, value: string | string[]): void {
    if (!isTrackingAllowed() || !hasClarityConfigured()) return;
    if (typeof window.clarity === "function") {
        try {
            window.clarity("set", key, value);
        } catch {
            // Ignore Clarity runtime errors
        }
    }
}

export function pauseClarityOnSensitiveRoute(): void {
    if (!isBrowser()) return;
    if (typeof window.clarity === "function") {
        try {
            window.clarity("stop");
        } catch {
            // Ignore Clarity runtime errors
        }
    }
}

export function syncClarityContext(pathname: string): void {
    if (!isTrackingAllowed() || !hasClarityConfigured() || isSensitiveRoute(pathname)) return;
    setClarityTag("route_group", getRouteGroup(pathname));
    setClarityTag("user_role", getSafeUserRole());
}

/**
 * Tracks a sanitized SPA page view in GA4 (stripping query params to prevent leaking tokens/PII)
 * and updates non-PII session context tags in Clarity.
 */
export function trackPageView(pathname: string): void {
    if (!isTrackingAllowed()) return;

    if (isSensitiveRoute(pathname)) {
        pauseClarityOnSensitiveRoute();
        return;
    }

    const role = getSafeUserRole();
    const routeGroup = getRouteGroup(pathname);

    if (hasGaConfigured() && typeof window.gtag === "function") {
        const sanitizedLocation = `${window.location.origin}${pathname}`;
        window.gtag("event", "page_view", {
            page_path: pathname,
            page_location: sanitizedLocation,
            page_title: document.title,
            route_group: routeGroup,
            user_role: role,
        });
    }

    if (hasClarityConfigured()) {
        setClarityTag("route_group", routeGroup);
        setClarityTag("user_role", role);
    }
}

/**
 * Sends a typed business event to GA4 and mirrors key events into Clarity Custom Events
 * so session replays & heatmaps can be filtered by funnel step.
 */
export function trackEvent(
    eventName: string,
    params?: AnalyticsEventParams,
    options?: { mirrorToClarity?: boolean }
): void {
    if (!isTrackingAllowed()) return;

    const currentPath = isBrowser() ? window.location.pathname : "";
    if (isSensitiveRoute(currentPath)) return;

    const safeParams = cleanParams(params);

    if (hasGaConfigured() && typeof window.gtag === "function") {
        window.gtag("event", eventName, safeParams);
    }

    if (options?.mirrorToClarity !== false && hasClarityConfigured() && typeof window.clarity === "function") {
        try {
            window.clarity("event", eventName);
        } catch {
            // Ignore Clarity runtime errors
        }
    }
}

// ============================================================================
// Typed Funnel Event Helpers (Salumia / TelePsy)
// Never pass PII (email, name, phone, documentNumber, clinical notes, symptoms)
// ============================================================================

export function trackCtaClick(ctaName: string, location: string, destination: string): void {
    trackEvent("cta_click", {
        cta_name: ctaName,
        cta_location: location,
        destination,
    });
}

export function trackDirectoryView(surface: AnalyticsSurface, totalPsychologists: number): void {
    trackEvent("view_directory", {
        surface,
        psychologists_count: totalPsychologists,
    });
}

export function trackDirectoryFilter(
    filterType: "specialty" | "search" | "clear",
    specialty?: string,
    resultsCount?: number
): void {
    trackEvent("filter_psychologists", {
        filter_type: filterType,
        specialty: filterType === "specialty" ? specialty : undefined,
        results_count: resultsCount,
    });
}

export function trackSelectPsychologist(params: {
    psychologistId: number;
    source: "directory" | "match";
    surface: AnalyticsSurface;
    matchTier?: string;
    matchScore?: number;
    position?: number;
}): void {
    trackEvent("select_psychologist", {
        psychologist_id: params.psychologistId,
        source: params.source,
        surface: params.surface,
        match_tier: params.matchTier,
        match_score: params.matchScore,
        position: params.position,
    });
}

export function trackMatchStep(step: 1 | 2 | 3, surface: AnalyticsSurface): void {
    trackEvent("match_step_view", {
        match_step: step,
        surface,
    });
}

export function trackMatchCompleted(params: {
    specialtiesCount: number;
    timeBandsCount: number;
    dayPreference: string;
    anyLocation: boolean;
    resultsCount: number;
    surface: AnalyticsSurface;
}): void {
    trackEvent("match_completed", {
        specialties_count: params.specialtiesCount,
        time_bands_count: params.timeBandsCount,
        day_preference: params.dayPreference,
        any_location: params.anyLocation,
        results_count: params.resultsCount,
        surface: params.surface,
    });
}

export function trackPsychologistProfileView(params: {
    psychologistId: number;
    isVerified: boolean;
    servicesCount: number;
    surface: AnalyticsSurface;
}): void {
    trackEvent("view_psychologist_profile", {
        psychologist_id: params.psychologistId,
        is_verified: params.isVerified,
        services_count: params.servicesCount,
        surface: params.surface,
    });
}

export function trackServiceSelected(params: {
    psychologistId: number;
    therapyId: number;
    therapyName: string;
    rate: number;
}): void {
    trackEvent("select_service", {
        psychologist_id: params.psychologistId,
        therapy_id: params.therapyId,
        therapy_name: params.therapyName,
        value: params.rate,
        currency: "COP",
    });
}

export function trackSlotSelected(params: {
    psychologistId: number;
    dayOffset: number;
    timeSlot: string;
    packageSessions: number | null;
}): void {
    trackEvent("select_slot", {
        psychologist_id: params.psychologistId,
        day_offset: params.dayOffset,
        time_slot: params.timeSlot,
        package_sessions: params.packageSessions ?? 1,
    });
}

export function trackBookingInitiated(params: {
    psychologistId: number;
    therapyId: number;
    therapyName: string;
    rate: number;
    packageSessions: number | null;
    requiresLogin: boolean;
}): void {
    trackEvent("initiate_booking", {
        psychologist_id: params.psychologistId,
        therapy_id: params.therapyId,
        therapy_name: params.therapyName,
        value: params.rate,
        currency: "COP",
        package_sessions: params.packageSessions ?? 1,
        requires_login: params.requiresLogin,
    });
}

export function trackLogin(method: "email" | "google", role: string): void {
    const normalizedRole = role.toLowerCase();
    setClarityTag("user_role", normalizedRole);
    trackEvent("login", {
        method,
        user_role: normalizedRole,
    });
}

export function trackSignUp(method: "email" | "google", role: string): void {
    const normalizedRole = role.toLowerCase();
    setClarityTag("user_role", normalizedRole);
    trackEvent("sign_up", {
        method,
        user_role: normalizedRole,
    });
}

export function trackRegisterRoleSwitch(role: string): void {
    trackEvent("select_register_role", {
        user_role: role.toLowerCase(),
    });
}

export function trackProfileCompleted(): void {
    trackEvent("complete_profile", {
        user_role: "patient",
    });
}

export function trackCheckoutView(params: {
    appointmentId: number;
    therapyName: string;
    amount: number;
}): void {
    trackEvent("view_checkout", {
        appointment_id: params.appointmentId,
        therapy_name: params.therapyName,
        value: params.amount,
        currency: "COP",
    });
}

export function trackBeginCheckout(params: {
    appointmentId: number;
    invoiceId: number;
    therapyName: string;
    amount: number;
}): void {
    trackEvent("begin_checkout", {
        appointment_id: params.appointmentId,
        invoice_id: params.invoiceId,
        therapy_name: params.therapyName,
        value: params.amount,
        currency: "COP",
    });
}

export function trackPaymentResult(params: {
    status: string;
    reference: string;
    amount: number;
    currency: string;
}): void {
    if (!isBrowser()) return;

    const normalizedStatus = params.status.toUpperCase();
    const dedupeKey = `${PURCHASE_TRACKED_PREFIX}${params.reference}_${normalizedStatus}`;

    try {
        if (sessionStorage.getItem(dedupeKey) === "1") {
            return;
        }
        sessionStorage.setItem(dedupeKey, "1");
    } catch {
        // Ignore storage restrictions
    }

    setClarityTag("payment_status", normalizedStatus);

    if (normalizedStatus === "APPROVED") {
        trackEvent("purchase", {
            transaction_id: params.reference,
            value: params.amount,
            currency: params.currency || "COP",
        });
        trackEvent("appointment_confirmed", {
            value: params.amount,
            currency: params.currency || "COP",
        });
    } else if (["DECLINED", "ERROR", "VOIDED"].includes(normalizedStatus)) {
        trackEvent("payment_failed", {
            payment_status: normalizedStatus,
            value: params.amount,
            currency: params.currency || "COP",
        });
    }
}
