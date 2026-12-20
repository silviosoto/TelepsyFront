"use client";

import { motion } from "framer-motion";
import { Sparkles, CheckCircle2 } from "lucide-react";

const STEPS = [
    "Comparando especialidades clínicas...",
    "Verificando disponibilidad horaria real...",
    "Ordenando por mayor afinidad para ti...",
];

export function MatchAnalyzingState() {
    return (
        <div className="py-16 px-6 text-center max-w-md mx-auto">
            <motion.div
                animate={{ scale: [1, 1.08, 1], rotate: [0, 5, -5, 0] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
                className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-primary to-teal-500 text-white mx-auto mb-6 flex items-center justify-center shadow-xl shadow-primary/25"
            >
                <Sparkles className="w-9 h-9" />
            </motion.div>

            <h3 className="text-2xl font-bold text-foreground mb-2">
                Encontrando tu match ideal
            </h3>
            <p className="text-sm text-foreground/60 mb-8">
                Analizando psicólogos verificados según tus preferencias...
            </p>

            <div className="space-y-3 text-left bg-slate-50 rounded-2xl p-5 border border-slate-200/70">
                {STEPS.map((label, idx) => (
                    <motion.div
                        key={label}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.18 }}
                        className="flex items-center gap-2.5 text-sm text-foreground/75"
                    >
                        <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                        <span>{label}</span>
                    </motion.div>
                ))}
            </div>
        </div>
    );
}
