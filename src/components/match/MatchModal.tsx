"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Sparkles, X } from "lucide-react";
import { MatchWizard } from "./MatchWizard";
import { cn } from "@/lib/utils";

interface MatchModalProps {
    isOpen: boolean;
    onClose: () => void;
}

const emptySubscribe = () => () => {};

export function MatchModal({ isOpen, onClose }: MatchModalProps) {
    const isClient = useSyncExternalStore(
        emptySubscribe,
        () => true,
        () => false
    );
    const [wizardStep, setWizardStep] = useState<1 | 2 | 3 | "analyzing" | "results">(1);

    useEffect(() => {
        if (!isOpen) return;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                onClose();
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [isOpen, onClose]);

    if (!isClient) return null;

    const isResultsView = wizardStep === "results";

    return createPortal(
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    key="match-modal-root"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-5"
                >
                    <div
                        onClick={onClose}
                        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                    />

                    <motion.div
                        initial={{ opacity: 0, scale: 0.96, y: 16 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96, y: 16 }}
                        transition={{ duration: 0.22, ease: "easeOut" }}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="match-modal-title"
                        className={cn(
                            "relative z-10 w-full max-h-[92vh] text-foreground rounded-3xl shadow-2xl border border-glass-border flex flex-col overflow-hidden transition-[max-width] duration-300",
                            isResultsView ? "max-w-6xl bg-background" : "max-w-3xl bg-white"
                        )}
                    >
                        {/* Sticky Modal Header */}
                        <div className="flex items-center justify-between gap-4 px-5 sm:px-7 py-4 bg-white border-b border-slate-100 shrink-0">
                            <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                                    <Sparkles className="w-5 h-5" />
                                </div>
                                <div className="min-w-0">
                                    <h2
                                        id="match-modal-title"
                                        className="font-bold text-base sm:text-lg text-foreground truncate"
                                    >
                                        Test de match con IA
                                    </h2>
                                    <p className="text-xs text-foreground/55 truncate">
                                        Encuentra tu psicólogo ideal · Gratis y sin registrarte
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={onClose}
                                aria-label="Cerrar test de match"
                                className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-foreground/70 hover:text-foreground flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Scrollable Match Wizard Content */}
                        <div className="flex-1 overflow-y-auto overscroll-contain">
                            <MatchWizard
                                isDashboard={false}
                                isModal={true}
                                onStepChange={setWizardStep}
                            />
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>,
        document.body
    );
}
