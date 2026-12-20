"use client";

import Link from "next/link";
import { AlertTriangle, ChevronLeft, ChevronRight, SearchX, Sparkles } from "lucide-react";
import { PagedResult, PsychologistMatchResult } from "@/services/matching.service";
import { PsychologistMatchCard } from "./PsychologistMatchCard";
import { Button } from "@/components/Button";

interface MatchResultsGridProps {
    results: PagedResult<PsychologistMatchResult> | null;
    isSearching: boolean;
    error: string | null;
    isDashboard: boolean;
    onPageChange: (page: number) => void;
    onReset: () => void;
}

export function MatchResultsGrid({
    results,
    isSearching,
    error,
    isDashboard,
    onPageChange,
    onReset,
}: MatchResultsGridProps) {
    if (error) {
        return (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-8 text-center">
                <AlertTriangle className="w-10 h-10 text-red-500 mx-auto mb-3" />
                <h3 className="font-bold text-lg text-red-900 mb-1">No pudimos completar la búsqueda</h3>
                <p className="text-sm text-red-700 mb-5">{error}</p>
                <Button variant="outline" onClick={onReset}>
                    Intentar de nuevo
                </Button>
            </div>
        );
    }

    if (isSearching) {
        return (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3].map((i) => (
                    <div key={i} className="h-[420px] rounded-2xl bg-slate-100 animate-pulse" />
                ))}
            </div>
        );
    }

    if (!results || results.items.length === 0) {
        return (
            <div className="bg-white border border-glass-border rounded-3xl p-10 text-center max-w-xl mx-auto shadow-sm">
                <div className="w-16 h-16 rounded-2xl bg-primary/10 text-primary mx-auto mb-4 flex items-center justify-center">
                    <SearchX className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold text-foreground mb-2">
                    Aún no hay especialistas disponibles para esta combinación
                </h3>
                <p className="text-sm text-foreground/65 mb-6">
                    Prueba ajustando tus criterios o explora el directorio completo de psicólogos verificados.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                    <Button onClick={onReset}>Ajustar mis preferencias</Button>
                    <Link href={isDashboard ? "/dashboard/patient/psychologists" : "/psychologists"}>
                        <Button variant="outline">Ver todo el directorio</Button>
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div>
            {/* Fallback Banner */}
            {results.isFallbackMatch && results.fallbackMessage && (
                <div className="mb-6 p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3">
                    <Sparkles className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                        <p className="text-sm font-semibold text-amber-900">
                            Opciones cercanas a tus preferencias
                        </p>
                        <p className="text-xs text-amber-800 mt-0.5">{results.fallbackMessage}</p>
                    </div>
                </div>
            )}

            {/* Count */}
            <div className="flex items-center justify-between mb-6">
                <p className="text-sm text-foreground/65">
                    Encontramos <span className="font-bold text-foreground">{results.totalCount}</span>{" "}
                    {results.totalCount === 1 ? "especialista recomendado" : "especialistas recomendados"} para ti
                </p>
                <Link
                    href={isDashboard ? "/dashboard/patient/psychologists" : "/psychologists"}
                    className="text-xs font-semibold text-primary hover:underline"
                >
                    Ver directorio completo
                </Link>
            </div>

            {/* Grid */}
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-10">
                {results.items.map((psy, index) => (
                    <PsychologistMatchCard
                        key={psy.id}
                        psychologist={psy}
                        isDashboard={isDashboard}
                        index={index}
                    />
                ))}
            </div>

            {/* Pagination */}
            {results.totalPages > 1 && (
                <div className="flex items-center justify-center gap-3">
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={results.pageNumber <= 1}
                        onClick={() => onPageChange(results.pageNumber - 1)}
                    >
                        <ChevronLeft className="w-4 h-4 mr-1" />
                        Anterior
                    </Button>
                    <span className="text-sm text-foreground/70 font-medium px-2">
                        Página {results.pageNumber} de {results.totalPages}
                    </span>
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={results.pageNumber >= results.totalPages}
                        onClick={() => onPageChange(results.pageNumber + 1)}
                    >
                        Siguiente
                        <ChevronRight className="w-4 h-4 ml-1" />
                    </Button>
                </div>
            )}
        </div>
    );
}
