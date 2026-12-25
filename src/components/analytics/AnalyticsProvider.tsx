"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { ANALYTICS_CONFIG } from "@/config";
import {
    AnalyticsConsentState,
    applyConsentToProviders,
    getStoredConsent,
    hasAnyAnalyticsConfigured,
    hasClarityConfigured,
    hasGaConfigured,
    isAnalyticsEnvironmentEnabled,
    isSensitiveRoute,
    pauseClarityOnSensitiveRoute,
    setStoredConsent,
    syncClarityContext,
    trackPageView,
} from "@/lib/analytics";
import { CookieConsentBanner } from "./CookieConsentBanner";

const CONSENT_CHANGE_EVENT = "salumia-analytics-consent-change";

function subscribeToHydration(): () => void {
    return () => {};
}

function subscribeToConsent(callback: () => void): () => void {
    if (typeof window === "undefined") return () => {};
    window.addEventListener(CONSENT_CHANGE_EVENT, callback);
    window.addEventListener("storage", callback);
    return () => {
        window.removeEventListener(CONSENT_CHANGE_EVENT, callback);
        window.removeEventListener("storage", callback);
    };
}

function getServerConsentSnapshot(): AnalyticsConsentState {
    return "unset";
}

export function AnalyticsProvider() {
    const pathname = usePathname();
    const isClient = useSyncExternalStore(subscribeToHydration, () => true, () => false);
    const consent = useSyncExternalStore(
        subscribeToConsent,
        getStoredConsent,
        getServerConsentSnapshot
    );
    const [isGaReady, setIsGaReady] = useState(false);
    const [isClarityReady, setIsClarityReady] = useState(false);
    const lastTrackedPathRef = useRef<string | null>(null);

    const gaId = ANALYTICS_CONFIG.GA_MEASUREMENT_ID;
    const clarityId = ANALYTICS_CONFIG.CLARITY_PROJECT_ID;

    useEffect(() => {
        if (isClient && consent === "denied") {
            applyConsentToProviders("denied");
        }
    }, [isClient, consent]);

    const envEnabled = isClient && isAnalyticsEnvironmentEnabled();
    const isTrackingPermitted = envEnabled && consent !== "denied";
    const sensitiveRoute = isSensitiveRoute(pathname);

    const shouldLoadGa = isTrackingPermitted && hasGaConfigured();
    const shouldLoadClarity = isTrackingPermitted && hasClarityConfigured() && !sensitiveRoute;
    const shouldShowBanner =
        envEnabled &&
        hasAnyAnalyticsConfigured() &&
        consent === "unset" &&
        !sensitiveRoute;

    useEffect(() => {
        if (!isClient || !pathname) return;

        if (sensitiveRoute) {
            pauseClarityOnSensitiveRoute();
            lastTrackedPathRef.current = pathname;
            return;
        }

        if (!isTrackingPermitted) return;

        if (isClarityReady) {
            syncClarityContext(pathname);
        }

        if (hasGaConfigured() && !isGaReady) return;
        if (lastTrackedPathRef.current === pathname) return;

        trackPageView(pathname);
        lastTrackedPathRef.current = pathname;
    }, [pathname, isClient, isTrackingPermitted, sensitiveRoute, isGaReady, isClarityReady]);

    const handleAcceptConsent = useCallback(() => {
        setStoredConsent("granted");
        window.dispatchEvent(new Event(CONSENT_CHANGE_EVENT));
    }, []);

    const handleDeclineConsent = useCallback(() => {
        setStoredConsent("denied");
        window.dispatchEvent(new Event(CONSENT_CHANGE_EVENT));
    }, []);

    if (!isClient) {
        return null;
    }

    return (
        <>
            {shouldLoadGa && (
                <>
                    <Script
                        id="ga4-gtag-js"
                        src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`}
                        strategy="afterInteractive"
                    />
                    <Script
                        id="ga4-init"
                        strategy="afterInteractive"
                        onReady={() => {
                            setIsGaReady(true);
                        }}
                    >
                        {`
                            window.dataLayer = window.dataLayer || [];
                            function gtag(){window.dataLayer.push(arguments);}
                            window.gtag = gtag;
                            gtag('consent', 'default', {
                                ad_storage: 'denied',
                                ad_user_data: 'denied',
                                ad_personalization: 'denied',
                                analytics_storage: 'granted'
                            });
                            gtag('js', new Date());
                            gtag('config', ${JSON.stringify(gaId)}, {
                                send_page_view: false,
                                allow_google_signals: false,
                                allow_ad_personalization_signals: false
                            });
                        `}
                    </Script>
                </>
            )}

            {shouldLoadClarity && (
                <Script
                    id="microsoft-clarity-init"
                    strategy="afterInteractive"
                    onReady={() => {
                        setIsClarityReady(true);
                    }}
                >
                    {`
                        (function(c,l,a,r,i,t,y){
                            c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
                            t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
                            y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
                        })(window, document, "clarity", "script", ${JSON.stringify(clarityId)});
                    `}
                </Script>
            )}

            {shouldShowBanner && (
                <CookieConsentBanner
                    onAccept={handleAcceptConsent}
                    onDecline={handleDeclineConsent}
                />
            )}
        </>
    );
}
