"use client";

import { Sparkles, Clock, MapPin, SlidersHorizontal, RotateCcw } from "lucide-react";
import { MatchingOptions, TimeSlotBand } from "@/services/matching.service";
import { CityUI } from "@/services/location.service";
import { MatchFormState } from "@/hooks/usePsychologistMatch";

interface MatchSummaryBarProps {
    formState: MatchFormState;
    options: MatchingOptions;
    cities: CityUI[];
    onEditStep: (step: 1 | 2 | 3) => void;
    onReset: () => void;
}

const BAND_LABELS: Record<TimeSlotBand, string> = {
    [TimeSlotBand.Morning]: "Mañana",
    [TimeSlotBand.Afternoon]: "Tarde",
    [TimeSlotBand.Evening]: "Noche",
};

export function MatchSummaryBar({
    formState,
    options,
    cities,
    onEditStep,
    onReset,
}: MatchSummaryBarProps) {
    const specialtyLabel =
        formState.specialtyIds.length === 0
            ? "Orientación general"
            : options.specialties
                  .filter((s) => formState.specialtyIds.includes(s.id))
                  .map((s) => s.name)
                  .join(", ") || `${formState.specialtyIds.length} especialidad(es)`;

    const timeLabel =
        formState.preferredTimeBands.length === 0
            ? "Cualquier horario"
            : formState.preferredTimeBands.map((b) => BAND_LABELS[b]).join(" · ");

    const departmentName = options.departments.find((d) => d.id === formState.departmentId)?.name;
    const cityName = cities.find((c) => c.id === formState.cityId)?.name;

    const locationLabel = formState.anyLocation
        ? "100% Online (Cualquier ciudad)"
        : cityName
            ? `${cityName}${departmentName ? `, ${departmentName}` : ""}`
            : departmentName || "Ubicación preferida";

    return (
        <div className="bg-white rounded-2xl p-4 border border-glass-border shadow-sm mb-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-foreground/50 mr-1">
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        Tus criterios:
                    </span>

                    <button
                        type="button"
                        onClick={() => onEditStep(1)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary/10 hover:bg-primary/15 text-primary text-xs font-semibold transition-colors cursor-pointer"
                        title="Editar especialidad"
                    >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span className="max-w-[200px] truncate">{specialtyLabel}</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => onEditStep(2)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-sky-500/10 hover:bg-sky-500/15 text-sky-700 text-xs font-semibold transition-colors cursor-pointer"
                        title="Editar horario"
                    >
                        <Clock className="w-3.5 h-3.5" />
                        <span>{timeLabel}</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => onEditStep(3)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-teal-500/10 hover:bg-teal-500/15 text-teal-700 text-xs font-semibold transition-colors cursor-pointer"
                        title="Editar ubicación"
                    >
                        <MapPin className="w-3.5 h-3.5" />
                        <span>{locationLabel}</span>
                    </button>
                </div>

                <button
                    type="button"
                    onClick={onReset}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground/55 hover:text-primary transition-colors cursor-pointer"
                >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reiniciar test</span>
                </button>
            </div>
        </div>
    );
}
