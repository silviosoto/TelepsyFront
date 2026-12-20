"use client";

import { useEffect, useRef, useState } from "react";
import { AUTH_CONFIG } from "@/config";
import { AuthResponse, authService } from "@/services/auth.service";

interface GoogleCredentialResponse {
    credential?: string;
}

declare global {
    interface Window {
        google?: {
            accounts?: {
                id?: {
                    initialize: (config: {
                        client_id: string;
                        callback: (response: GoogleCredentialResponse) => void;
                        ux_mode?: "popup" | "redirect";
                    }) => void;
                    renderButton: (
                        parent: HTMLElement,
                        options: {
                            type?: "standard" | "icon";
                            theme?: "outline" | "filled_blue" | "filled_black";
                            size?: "large" | "medium" | "small";
                            text?: "signin_with" | "signup_with" | "continue_with" | "signin";
                            shape?: "rectangular" | "pill" | "circle" | "square";
                            logo_alignment?: "left" | "center";
                            width?: number;
                            locale?: string;
                        }
                    ) => void;
                };
            };
        };
    }
}

const GOOGLE_SCRIPT_ID = "google-identity-services-script";
const GOOGLE_SCRIPT_SRC = "https://accounts.google.com/gsi/client";

function loadExternalScript(id: string, src: string): Promise<void> {
    return new Promise((resolve, reject) => {
        if (typeof window === "undefined") {
            reject(new Error("Entorno de navegador no disponible."));
            return;
        }

        const existing = document.getElementById(id) as HTMLScriptElement | null;
        if (existing) {
            if (existing.dataset.loaded === "true") {
                resolve();
                return;
            }
            existing.addEventListener("load", () => resolve(), { once: true });
            existing.addEventListener("error", () => reject(new Error(`No se pudo cargar ${src}`)), { once: true });
            return;
        }

        const script = document.createElement("script");
        script.id = id;
        script.src = src;
        script.async = true;
        script.defer = true;
        script.addEventListener(
            "load",
            () => {
                script.dataset.loaded = "true";
                resolve();
            },
            { once: true }
        );
        script.addEventListener("error", () => reject(new Error(`No se pudo cargar ${src}`)), { once: true });
        document.head.appendChild(script);
    });
}

interface SocialAuthButtonsProps {
    mode: "login" | "register";
    disabled?: boolean;
    onSuccess: (data: AuthResponse) => void;
    onError: (message: string) => void;
}

export function SocialAuthButtons({
    mode,
    disabled = false,
    onSuccess,
    onError,
}: SocialAuthButtonsProps) {
    const googleButtonContainerRef = useRef<HTMLDivElement | null>(null);
    const onSuccessRef = useRef(onSuccess);
    const onErrorRef = useRef(onError);

    const [googleReady, setGoogleReady] = useState(false);
    const [isGoogleLoading, setIsGoogleLoading] = useState(false);

    const hasGoogleClientId = Boolean(AUTH_CONFIG.GOOGLE_CLIENT_ID);

    useEffect(() => {
        onSuccessRef.current = onSuccess;
        onErrorRef.current = onError;
    }, [onSuccess, onError]);

    useEffect(() => {
        if (!hasGoogleClientId) {
            return;
        }

        let cancelled = false;

        loadExternalScript(GOOGLE_SCRIPT_ID, GOOGLE_SCRIPT_SRC)
            .then(() => {
                if (cancelled || !window.google?.accounts?.id || !googleButtonContainerRef.current) {
                    return;
                }

                window.google.accounts.id.initialize({
                    client_id: AUTH_CONFIG.GOOGLE_CLIENT_ID,
                    ux_mode: "popup",
                    callback: async (response: GoogleCredentialResponse) => {
                        if (!response.credential) {
                            onErrorRef.current("No se recibió credencial de Google. Intenta nuevamente.");
                            return;
                        }

                        setIsGoogleLoading(true);
                        try {
                            const authData = await authService.googleLogin({
                                idToken: response.credential,
                            });
                            onSuccessRef.current(authData);
                        } catch (err: unknown) {
                            const message = err instanceof Error ? err.message : "Error al continuar con Google.";
                            onErrorRef.current(message);
                        } finally {
                            setIsGoogleLoading(false);
                        }
                    },
                });

                googleButtonContainerRef.current.innerHTML = "";
                const containerWidth = Math.max(
                    260,
                    Math.min(400, Math.floor(googleButtonContainerRef.current.offsetWidth || 384))
                );

                window.google.accounts.id.renderButton(googleButtonContainerRef.current, {
                    type: "standard",
                    theme: "outline",
                    size: "large",
                    text: mode === "register" ? "signup_with" : "continue_with",
                    shape: "rectangular",
                    logo_alignment: "center",
                    width: containerWidth,
                    locale: "es",
                });

                if (!cancelled) {
                    setGoogleReady(true);
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setGoogleReady(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [hasGoogleClientId, mode]);

    const handleUnconfiguredGoogleClick = () => {
        onError(
            "El acceso con Google requiere configurar NEXT_PUBLIC_GOOGLE_CLIENT_ID en el frontend y Authentication:Google:ClientId en el backend."
        );
    };

    const isBusy = disabled || isGoogleLoading;
    const googleLabel = mode === "register" ? "Registrarse con Google" : "Continuar con Google";

    return (
        <div className="w-full">
            {hasGoogleClientId ? (
                <div
                    className={`relative flex justify-center min-h-[44px] items-center ${
                        isBusy ? "pointer-events-none opacity-60" : ""
                    }`}
                >
                    <div ref={googleButtonContainerRef} className="w-full flex justify-center" />
                    {!googleReady && (
                        <div className="absolute inset-0 flex items-center justify-center rounded-xl border border-input bg-white text-sm text-foreground/60">
                            Cargando Google...
                        </div>
                    )}
                </div>
            ) : (
                <button
                    type="button"
                    disabled={isBusy}
                    onClick={handleUnconfiguredGoogleClick}
                    className="w-full h-11 px-4 rounded-xl border border-input bg-white hover:bg-gray-50 text-foreground font-medium text-sm flex items-center justify-center gap-3 transition-colors disabled:opacity-50 cursor-pointer"
                >
                    <GoogleIcon />
                    <span>{isGoogleLoading ? "Conectando con Google..." : googleLabel}</span>
                </button>
            )}
        </div>
    );
}

function GoogleIcon() {
    return (
        <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64z"
            />
            <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24z"
            />
            <path
                fill="#FBBC05"
                d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.29v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4-3.1z"
            />
            <path
                fill="#EA4335"
                d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.1C6.23 6.87 8.88 4.76 12 4.76z"
            />
        </svg>
    );
}
