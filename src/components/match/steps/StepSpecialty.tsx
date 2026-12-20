"use client";

import { useState, useMemo } from "react";
import { Search, Check, Sparkles, HelpCircle } from "lucide-react";
import { MatchingSpecialtyOption } from "@/services/matching.service";
import { cn } from "@/lib/utils";

interface StepSpecialtyProps {
    specialties: MatchingSpecialtyOption[];
    selectedIds: number[];
    isLoading: boolean;
    onToggle: (id: number) => void;
    onClearAndContinue: () => void;
}

export function StepSpecialty({
    specialties,
    selectedIds,
    isLoading,
    onToggle,
    onClearAndContinue,
}: StepSpecialtyProps) {
    const [query, setQuery] = useState("");

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return specialties;
        return specialties.filter(
            (s) =>
                s.name.toLowerCase().includes(q) ||
                (s.description && s.description.toLowerCase().includes(q))
        );
    }, [specialties, query]);

    return (
        <div>
            <div className="mb-6">
                <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-2">
                    ¿En qué área te gustaría recibir apoyo?
                </h2>
                <p className="text-foreground/65">
                    Elige hasta <span className="font-semibold text-foreground">3 especialidades</span> para afinar tu recomendación.
                </p>
            </div>

            {/* Search input */}
            <div className="relative mb-5">
                <Search className="absolute left-4 top-3.5 w-5 h-5 text-foreground/40" />
                <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Buscar especialidad (ej. Ansiedad, Pareja, Depresión...)"
                    className="w-full h-12 pl-12 pr-4 rounded-xl bg-slate-50 border border-slate-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-foreground placeholder:text-foreground/40 transition-all"
                />
            </div>

            {/* Counter */}
            <div className="flex items-center justify-between text-xs text-foreground/55 mb-3">
                <span>
                    {selectedIds.length === 0
                        ? "Ninguna seleccionada aún"
                        : `${selectedIds.length} de 3 seleccionadas`}
                </span>
                {selectedIds.length === 3 && (
                    <span className="text-primary font-semibold">Límite máximo alcanzado</span>
                )}
            </div>

            {isLoading ? (
                <div className="grid sm:grid-cols-2 gap-3 mb-6">
                    {[1, 2, 3, 4, 5, 6].map((i) => (
                        <div key={i} className="h-16 rounded-xl bg-slate-100 animate-pulse" />
                    ))}
                </div>
            ) : filtered.length === 0 ? (
                <div className="text-center py-8 bg-slate-50 rounded-2xl border border-dashed border-slate-200 mb-6">
                    <p className="text-foreground/60 text-sm">
                        No encontramos una especialidad con &ldquo;{query}&rdquo;. Prueba otra palabra o continúa con orientación general.
                    </p>
                </div>
            ) : (
                <div className="grid sm:grid-cols-2 gap-3 max-h-[340px] overflow-y-auto pr-1 mb-6">
                    {filtered.map((spec) => {
                        const isSelected = selectedIds.includes(spec.id);
                        const isDisabled = !isSelected && selectedIds.length >= 3;

                        return (
                            <button
                                key={spec.id}
                                type="button"
                                aria-pressed={isSelected}
                                disabled={isDisabled}
                                onClick={() => onToggle(spec.id)}
                                className={cn(
                                    "text-left p-4 rounded-2xl border transition-all duration-200 flex items-start justify-between gap-3 cursor-pointer",
                                    isSelected
                                        ? "bg-primary/8 border-primary shadow-md shadow-primary/10 ring-1 ring-primary/30"
                                        : "bg-white border-slate-200 hover:border-primary/40 hover:bg-slate-50/70",
                                    isDisabled && "opacity-45 cursor-not-allowed hover:border-slate-200"
                                )}
                            >
                                <div className="min-w-0">
                                    <div className="font-semibold text-sm text-foreground flex items-center gap-1.5">
                                        <Sparkles className={cn("w-3.5 h-3.5 shrink-0", isSelected ? "text-primary" : "text-foreground/30")} />
                                        <span className="truncate">{spec.name}</span>
                                    </div>
                                    {spec.description && (
                                        <p className="text-xs text-foreground/55 mt-1 line-clamp-2">
                                            {spec.description}
                                        </p>
                                    )}
                                </div>
                                <div
                                    className={cn(
                                        "w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 border transition-colors",
                                        isSelected
                                            ? "bg-primary border-primary text-white"
                                            : "border-slate-300 bg-white"
                                    )}
                                >
                                    {isSelected && <Check className="w-3.5 h-3.5" />}
                                </div>
                            </button>
                        );
                    })}
                </div>
            )}

            {/* Empathetic escape hatch */}
            <button
                type="button"
                onClick={onClearAndContinue}
                className="w-full py-3 px-4 rounded-xl border border-dashed border-slate-300 hover:border-primary/40 hover:bg-primary/5 text-sm text-foreground/70 hover:text-primary font-medium transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
                <HelpCircle className="w-4 h-4" />
                <span>No estoy seguro aún · Quiero orientación psicológica general</span>
            </button>
        </div>
    );
}
