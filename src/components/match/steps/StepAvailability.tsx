"use client";

import { useMemo } from "react";
import { Sun, Sunset, Moon, Check, CalendarDays, Clock } from "lucide-react";
import { DayPreference, MatchingTimeBandOption, TimeSlotBand } from "@/services/matching.service";
import { cn } from "@/lib/utils";

interface StepAvailabilityProps {
    timeBands: MatchingTimeBandOption[];
    selectedBands: TimeSlotBand[];
    dayPreference: DayPreference;
    onToggleBand: (band: TimeSlotBand) => void;
    onChangeDayPreference: (pref: DayPreference) => void;
}

const BAND_META: Record<
    TimeSlotBand,
    { icon: typeof Sun; subtitle: string; iconBg: string; iconColor: string }
> = {
    [TimeSlotBand.Morning]: {
        icon: Sun,
        subtitle: "Ideal antes del trabajo o estudio",
        iconBg: "bg-amber-100",
        iconColor: "text-amber-600",
    },
    [TimeSlotBand.Afternoon]: {
        icon: Sunset,
        subtitle: "Flexible durante el día",
        iconBg: "bg-sky-100",
        iconColor: "text-sky-600",
    },
    [TimeSlotBand.Evening]: {
        icon: Moon,
        subtitle: "Tranquilidad al terminar tu jornada",
        iconBg: "bg-indigo-100",
        iconColor: "text-indigo-600",
    },
};

const DAY_OPTIONS: { value: DayPreference; label: string }[] = [
    { value: "Any", label: "Cualquier día" },
    { value: "Weekdays", label: "Entre semana (Lun–Vie)" },
    { value: "Weekends", label: "Fines de semana (Sáb–Dom)" },
];

export function StepAvailability({
    timeBands,
    selectedBands,
    dayPreference,
    onToggleBand,
    onChangeDayPreference,
}: StepAvailabilityProps) {
    const localTimeZone = useMemo(() => {
        try {
            return Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Bogota";
        } catch {
            return "America/Bogota";
        }
    }, []);

    return (
        <div>
            <div className="mb-6">
                <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-2">
                    ¿En qué momento del día prefieres tus sesiones?
                </h2>
                <p className="text-foreground/65">
                    Puedes elegir una o varias franjas horarias. También verificaremos cupos reales disponibles.
                </p>
            </div>

            {/* 3 Time Band Cards */}
            <div className="grid sm:grid-cols-3 gap-4 mb-8">
                {timeBands.map((option) => {
                    const meta = BAND_META[option.band];
                    const Icon = meta.icon;
                    const isSelected = selectedBands.includes(option.band);

                    return (
                        <button
                            key={option.band}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => onToggleBand(option.band)}
                            className={cn(
                                "relative text-left p-5 rounded-2xl border-2 transition-all duration-200 flex flex-col justify-between cursor-pointer group",
                                isSelected
                                    ? "bg-primary/5 border-primary shadow-lg shadow-primary/10"
                                    : "bg-white border-slate-200 hover:border-primary/40 hover:bg-slate-50/70"
                            )}
                        >
                            <div className="flex items-start justify-between mb-4">
                                <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center", meta.iconBg, meta.iconColor)}>
                                    <Icon className="w-6 h-6" />
                                </div>
                                <div
                                    className={cn(
                                        "w-6 h-6 rounded-full flex items-center justify-center border transition-colors",
                                        isSelected
                                            ? "bg-primary border-primary text-white"
                                            : "border-slate-300 bg-white"
                                    )}
                                >
                                    {isSelected && <Check className="w-3.5 h-3.5" />}
                                </div>
                            </div>

                            <div>
                                <div className="font-bold text-lg text-foreground">{option.label}</div>
                                <div className="text-sm font-semibold text-primary mt-0.5">{option.rangeLabel}</div>
                                <p className="text-xs text-foreground/55 mt-2">{meta.subtitle}</p>
                            </div>
                        </button>
                    );
                })}
            </div>

            {/* Day Preference */}
            <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200/80">
                <div className="flex items-center gap-2 text-sm font-semibold text-foreground mb-3">
                    <CalendarDays className="w-4 h-4 text-primary" />
                    <span>¿Qué días te funcionan mejor?</span>
                </div>
                <div className="flex flex-wrap gap-2">
                    {DAY_OPTIONS.map((opt) => {
                        const active = dayPreference === opt.value;
                        return (
                            <button
                                key={opt.value}
                                type="button"
                                aria-pressed={active}
                                onClick={() => onChangeDayPreference(opt.value)}
                                className={cn(
                                    "px-4 py-2 rounded-full text-sm font-medium transition-all cursor-pointer",
                                    active
                                        ? "bg-primary text-white shadow-md shadow-primary/20"
                                        : "bg-white text-foreground/70 border border-slate-200 hover:border-primary/40"
                                )}
                            >
                                {opt.label}
                            </button>
                        );
                    })}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-foreground/50 mt-4">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Referencia de franjas en hora Colombia · Tu zona detectada: {localTimeZone}</span>
                </div>
            </div>
        </div>
    );
}
