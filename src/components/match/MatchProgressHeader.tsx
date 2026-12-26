"use client";

import { motion } from "framer-motion";
import { ShieldCheck } from "lucide-react";

interface MatchProgressHeaderProps {
    currentStep: 1 | 2 | 3;
    totalSteps?: number;
    isDashboard?: boolean;
}

const STEP_LABELS: Record<1 | 2 | 3, string> = {
    1: "Especialidad",
    2: "Disponibilidad",
    3: "Ubicación",
};

export function MatchProgressHeader({
    currentStep,
    totalSteps = 3,
    isDashboard = false,
}: MatchProgressHeaderProps) {
    const progressPercent = (currentStep / totalSteps) * 100;

    return (
        <div className="mb-8">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                    <span className="inline-flex items-center px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold tracking-wide uppercase">
                        Paso {currentStep} de {totalSteps}
                    </span>
                    <span className="text-sm font-medium text-foreground/60">
                        {STEP_LABELS[currentStep]}
                    </span>
                </div>
                <div className="inline-flex items-center gap-1.5 text-xs text-foreground/50">
                    <ShieldCheck className="w-4 h-4 text-teal-600" />
                    <span>
                        {isDashboard
                            ? "Toma menos de 30 s · Tus respuestas son privadas"
                            : "Sin registro · Toma menos de 30 s · Tus respuestas son privadas"}
                    </span>
                </div>
            </div>

            <div className="w-full h-2 bg-secondary/15 rounded-full overflow-hidden">
                <motion.div
                    className="h-full bg-gradient-to-r from-primary via-sky-500 to-teal-500 rounded-full"
                    initial={false}
                    animate={{ width: `${progressPercent}%` }}
                    transition={{ duration: 0.35, ease: "easeOut" }}
                />
            </div>
        </div>
    );
}
