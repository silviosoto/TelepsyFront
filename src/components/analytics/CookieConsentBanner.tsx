"use client";

import { ShieldCheck } from "lucide-react";

interface CookieConsentBannerProps {
    onAccept: () => void;
    onDecline: () => void;
}

export function CookieConsentBanner({ onAccept, onDecline }: CookieConsentBannerProps) {
    return (
        <aside
            aria-label="Preferencias de privacidad y analítica"
            data-clarity-mask="true"
            className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 sm:max-w-md z-50 bg-white/95 backdrop-blur-md border border-glass-border shadow-2xl shadow-primary/10 rounded-2xl p-4 sm:p-5"
        >
            <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
                    <ShieldCheck className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                    <h2 className="text-sm font-bold text-foreground mb-1">
                        Uso de cookies
                    </h2>
                    <p className="text-xs text-foreground/70 leading-relaxed mb-3.5">
                        Usamos cookies para mejorar tu experiencia en Salumia.
                    </p>
                    <div className="flex items-center justify-end gap-2">
                        <button
                            type="button"
                            onClick={onDecline}
                            className="px-3 py-1.5 rounded-xl text-xs font-semibold text-foreground/65 hover:text-foreground hover:bg-secondary/10 transition-colors cursor-pointer"
                        >
                            Rechazar
                        </button>
                        <button
                            type="button"
                            onClick={onAccept}
                            className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-primary text-white hover:bg-primary/90 shadow-md shadow-primary/20 transition-colors cursor-pointer"
                        >
                            Aceptar
                        </button>
                    </div>
                </div>
            </div>
        </aside>
    );
}
