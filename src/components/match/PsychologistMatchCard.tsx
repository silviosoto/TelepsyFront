"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import {
    CheckCircle2,
    AlertCircle,
    Star,
    MapPin,
    Calendar,
    ArrowRight,
    Briefcase,
    ShieldCheck,
} from "lucide-react";
import { PsychologistMatchResult } from "@/services/matching.service";
import { Button } from "@/components/Button";
import { cn } from "@/lib/utils";
import { trackSelectPsychologist } from "@/lib/analytics";

interface PsychologistMatchCardProps {
    psychologist: PsychologistMatchResult;
    isDashboard: boolean;
    index: number;
}

function formatNextSlot(isoDate?: string | null): string | null {
    if (!isoDate) return null;
    try {
        const date = new Date(isoDate);
        if (Number.isNaN(date.getTime())) return null;
        return new Intl.DateTimeFormat("es-CO", {
            weekday: "short",
            day: "numeric",
            month: "short",
            hour: "numeric",
            minute: "2-digit",
            hour12: true,
        }).format(date);
    } catch {
        return null;
    }
}

function formatPrice(amount: number): string {
    return new Intl.NumberFormat("es-CO", {
        style: "currency",
        currency: "COP",
        maximumFractionDigits: 0,
    }).format(amount);
}

export function PsychologistMatchCard({
    psychologist,
    isDashboard,
    index,
}: PsychologistMatchCardProps) {
    const [imgFailed, setImgFailed] = useState(false);

    const profileHref = isDashboard
        ? `/dashboard/patient/psychologists/${psychologist.id}`
        : `/psychologists/${psychologist.id}`;

    const nextSlotFormatted = formatNextSlot(psychologist.nextAvailableSlot);

    const tierStyles =
        psychologist.matchTier === "Excellent"
            ? {
                  badge: "bg-teal-600 text-white shadow-teal-600/20",
                  label: "Match excelente",
              }
            : psychologist.matchTier === "Great"
                ? {
                      badge: "bg-primary text-white shadow-primary/20",
                      label: "Muy compatible",
                  }
                : {
                      badge: "bg-sky-600 text-white shadow-sky-600/20",
                      label: "Compatible",
                  };

    return (
        <motion.article
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05, duration: 0.3 }}
            className="premium-card h-full bg-white border border-glass-border hover:border-primary/35 transition-all duration-300 hover:shadow-2xl hover:shadow-primary/8 flex flex-col overflow-hidden relative rounded-2xl"
        >
            {/* Match Score Banner */}
            <div className="px-6 pt-5 pb-3 flex items-center justify-between gap-2 border-b border-slate-100">
                <div className={cn("inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold shadow-md", tierStyles.badge)}>
                    <span>{psychologist.matchScore}% afinidad</span>
                    <span className="opacity-80 font-medium hidden sm:inline">· {tierStyles.label}</span>
                </div>

                {psychologist.isVerified && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary bg-primary/8 px-2.5 py-1 rounded-full">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Verificado
                    </span>
                )}
            </div>

            {/* Header */}
            <div className="p-6 pb-4 flex gap-4">
                <div className="w-20 h-20 rounded-2xl bg-primary/10 shrink-0 relative overflow-hidden">
                    {psychologist.profilePicturePath && !imgFailed ? (
                        <Image
                            src={psychologist.profilePicturePath}
                            alt={`${psychologist.firstName} ${psychologist.lastName}`}
                            fill
                            className="object-cover"
                            onError={() => setImgFailed(true)}
                        />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center text-primary font-bold text-2xl">
                            {psychologist.firstName?.[0]}
                            {psychologist.lastName?.[0]}
                        </div>
                    )}
                </div>

                <div className="min-w-0 flex-1">
                    <h3 className="font-bold text-lg text-foreground truncate">
                        {psychologist.firstName} {psychologist.lastName}
                    </h3>
                    <p className="text-sm text-foreground/65 truncate mb-2">
                        {psychologist.specialization || "Psicología Clínica"}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-foreground/60">
                        <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            {psychologist.reviewsCount > 0
                                ? `${psychologist.averageRating.toFixed(1)} (${psychologist.reviewsCount})`
                                : "Nuevo"}
                        </span>
                        <span className="inline-flex items-center gap-1">
                            <Briefcase className="w-3.5 h-3.5 text-foreground/45" />
                            {psychologist.experienceYears} años exp.
                        </span>
                        <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-foreground/45" />
                            {psychologist.city}
                        </span>
                    </div>
                </div>
            </div>

            {/* Explainable Match Reasons */}
            <div className="px-6 pb-4 flex-1 flex flex-col gap-3">
                <div className="rounded-xl bg-slate-50 border border-slate-100 p-3.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-foreground/50 mb-2">
                        ¿Por qué te lo recomendamos?
                    </p>
                    <ul className="space-y-1.5">
                        {psychologist.matchedCriteria.slice(0, 3).map((reason) => (
                            <li key={reason} className="flex items-start gap-2 text-xs text-foreground/80">
                                <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                                <span>{reason}</span>
                            </li>
                        ))}
                        {psychologist.unmatchedCriteria.slice(0, 1).map((note) => (
                            <li key={note} className="flex items-start gap-2 text-xs text-amber-700">
                                <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                                <span>{note}</span>
                            </li>
                        ))}
                    </ul>
                </div>

                {/* Next Available Slot */}
                {nextSlotFormatted && (
                    <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200/70 text-emerald-800 text-xs font-medium">
                        <Calendar className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>
                            Próximo cupo: <strong className="capitalize">{nextSlotFormatted}</strong>
                        </span>
                    </div>
                )}

                {/* Specialty tags */}
                {psychologist.specialties.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                        {psychologist.specialties.slice(0, 3).map((spec) => (
                            <span
                                key={spec}
                                className="px-2.5 py-1 rounded-full bg-secondary/10 text-foreground/75 text-[11px] font-medium"
                            >
                                {spec}
                            </span>
                        ))}
                    </div>
                )}
            </div>

            {/* Footer CTA */}
            <div className="px-6 py-4 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between gap-3">
                <div>
                    <div className="text-[11px] text-foreground/50">Desde</div>
                    <div className="font-bold text-base text-foreground">
                        {formatPrice(psychologist.sessionRate)}
                        <span className="text-xs font-normal text-foreground/50"> / sesión</span>
                    </div>
                </div>

                <Link
                    href={profileHref}
                    onClick={() =>
                        trackSelectPsychologist({
                            psychologistId: psychologist.id,
                            source: "match",
                            surface: isDashboard ? "dashboard" : "public",
                            matchTier: psychologist.matchTier,
                            matchScore: psychologist.matchScore,
                            position: index + 1,
                        })
                    }
                >
                    <Button size="sm" className="gap-1.5">
                        Ver perfil y agendar
                        <ArrowRight className="w-4 h-4" />
                    </Button>
                </Link>
            </div>
        </motion.article>
    );
}
