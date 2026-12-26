"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowRight, Briefcase, CheckCircle2, MapPin, Sparkles, Star } from "lucide-react";
import { Button } from "../Button";
import { Card } from "../Card";
import { psychologistService, PsychologistUI } from "@/services/psychologist.service";
import { matchingService } from "@/services/matching.service";
import { trackCtaClick, trackSelectPsychologist } from "@/lib/analytics";

const FALLBACK_SPECIALTIES = [
    "Ansiedad y Estrés",
    "Depresión",
    "Terapia de Pareja",
    "Autoestima y Crecimiento Personal",
    "Estrés Laboral y Burnout",
    "Duelo y Cambios de Vida",
    "Psicología Clínica",
    "Relaciones Familiares",
];

function formatCop(amount: number): string {
    return new Intl.NumberFormat("es-CO", {
        style: "currency",
        currency: "COP",
        maximumFractionDigits: 0,
    }).format(amount);
}

function SpecialistAvatar({
    src,
    firstName,
    lastName,
}: {
    src?: string;
    firstName: string;
    lastName: string;
}) {
    const [failedSrc, setFailedSrc] = useState<string | null>(null);
    const validSrc = src && failedSrc !== src ? src : null;

    return (
        <div className="w-16 h-16 rounded-2xl bg-primary/10 relative overflow-hidden shrink-0 flex items-center justify-center">
            {validSrc ? (
                <Image
                    src={validSrc}
                    alt={`${firstName} ${lastName}`}
                    fill
                    className="object-cover"
                    onError={() => setFailedSrc(validSrc)}
                />
            ) : (
                <span className="text-primary font-bold text-xl">
                    {firstName[0]}
                    {lastName[0]}
                </span>
            )}
        </div>
    );
}

export const FeaturedSpecialists = () => {
    const [specialists, setSpecialists] = useState<PsychologistUI[]>([]);
    const [specialties, setSpecialties] = useState<string[]>(FALLBACK_SPECIALTIES);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        let isMounted = true;

        const loadPreviewData = async () => {
            const [psychologistsResult, optionsResult] = await Promise.allSettled([
                psychologistService.getVerifiedPsychologists(),
                matchingService.getOptions(),
            ]);

            if (!isMounted) return;

            if (psychologistsResult.status === "fulfilled" && Array.isArray(psychologistsResult.value)) {
                const verified = psychologistsResult.value
                    .filter((psy) => psy.isVerified)
                    .sort((a, b) => b.averageRating - a.averageRating || b.experience - a.experience)
                    .slice(0, 3);
                setSpecialists(verified);
            }

            if (
                optionsResult.status === "fulfilled" &&
                optionsResult.value?.specialties &&
                optionsResult.value.specialties.length > 0
            ) {
                setSpecialties(optionsResult.value.specialties.slice(0, 8).map((s) => s.name));
            }

            setIsLoading(false);
        };

        void loadPreviewData();

        return () => {
            isMounted = false;
        };
    }, []);

    return (
        <section id="especialistas" className="py-20 bg-white">
            <div className="max-w-7xl mx-auto px-6">
                <div className="text-center max-w-3xl mx-auto mb-12">
                    <span className="text-primary font-bold uppercase tracking-wider text-sm">
                        Especialistas y Enfoques
                    </span>
                    <h2 className="text-3xl lg:text-4xl font-bold text-foreground mt-2 mb-4">
                        Encuentra apoyo real para lo que estás viviendo
                    </h2>
                    <p className="text-foreground/70">
                        Explora los motivos de consulta más frecuentes o conoce perfiles verificados con
                        transparencia en experiencia y tarifas desde el primer vistazo.
                    </p>
                </div>

                {/* Specialty Chips */}
                <div className="flex flex-wrap justify-center gap-2.5 mb-14 max-w-4xl mx-auto">
                    {specialties.map((specialty) => (
                        <Link
                            key={specialty}
                            href="/match"
                            onClick={() =>
                                trackCtaClick("specialty_chip_match", "landing_specialists", "/match")
                            }
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium bg-slate-50 text-foreground/80 border border-slate-200 hover:border-primary/40 hover:bg-primary/5 hover:text-primary transition-colors"
                        >
                            <Sparkles className="w-3.5 h-3.5 text-primary/70" />
                            {specialty}
                        </Link>
                    ))}
                </div>

                {/* Verified Specialists Preview */}
                {isLoading ? (
                    <div className="grid md:grid-cols-3 gap-6 mb-12">
                        {[0, 1, 2].map((skeleton) => (
                            <div
                                key={skeleton}
                                className="rounded-2xl border border-slate-100 bg-slate-50/70 p-6 animate-pulse h-64"
                            />
                        ))}
                    </div>
                ) : specialists.length > 0 ? (
                    <div className="grid md:grid-cols-3 gap-6 mb-12">
                        {specialists.map((psy, index) => (
                            <motion.div
                                key={psy.id}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ delay: index * 0.1 }}
                            >
                                <Card className="h-full flex flex-col justify-between bg-white border border-slate-200/80 shadow-sm">
                                    <div>
                                        <div className="flex items-start gap-4 mb-4">
                                            <SpecialistAvatar
                                                src={psy.profilePicture}
                                                firstName={psy.firstName}
                                                lastName={psy.lastName}
                                            />
                                            <div className="min-w-0">
                                                <div className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full mb-1.5">
                                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                                    ReTHUS Verificado
                                                </div>
                                                <h3 className="font-bold text-lg text-foreground truncate">
                                                    {psy.firstName} {psy.lastName}
                                                </h3>
                                                <p className="text-sm text-primary font-medium truncate">
                                                    {psy.specialization || "Psicología Clínica"}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-3 text-xs text-foreground/65 mb-4">
                                            <span className="inline-flex items-center gap-1">
                                                <Briefcase className="w-3.5 h-3.5 text-primary/70" />
                                                {psy.experience > 0
                                                    ? `${psy.experience} años exp.`
                                                    : "Especialista verificado"}
                                            </span>
                                            <span className="inline-flex items-center gap-1">
                                                <MapPin className="w-3.5 h-3.5 text-primary/70" />
                                                {psy.city || "Online"}
                                            </span>
                                            <span className="inline-flex items-center gap-1 font-semibold text-foreground/80">
                                                <Star className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400" />
                                                {psy.rating}
                                            </span>
                                        </div>

                                        {psy.tags.length > 0 && (
                                            <div className="flex flex-wrap gap-1.5 mb-5">
                                                {psy.tags.slice(0, 3).map((tag) => (
                                                    <span
                                                        key={tag}
                                                        className="text-xs px-2.5 py-1 rounded-lg bg-slate-100 text-foreground/75"
                                                    >
                                                        {tag}
                                                    </span>
                                                ))}
                                            </div>
                                        )}
                                    </div>

                                    <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                                        <div>
                                            <p className="text-xs text-foreground/50">Sesión desde</p>
                                            <p className="text-base font-bold text-foreground">
                                                {formatCop(psy.price)}
                                            </p>
                                        </div>
                                        <Link
                                            href={`/psychologists/${psy.id}`}
                                            onClick={() =>
                                                trackSelectPsychologist({
                                                    psychologistId: psy.id,
                                                    source: "directory",
                                                    surface: "public",
                                                    position: index + 1,
                                                })
                                            }
                                            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-primary/80 transition-colors"
                                        >
                                            Ver perfil
                                            <ArrowRight className="w-4 h-4" />
                                        </Link>
                                    </div>
                                </Card>
                            </motion.div>
                        ))}
                    </div>
                ) : null}

                <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                    <Link
                        href="/psychologists"
                        onClick={() =>
                            trackCtaClick(
                                "explore_all_specialists",
                                "landing_specialists",
                                "/psychologists"
                            )
                        }
                    >
                        <Button variant="outline" size="md" className="w-full sm:w-auto">
                            Explorar todos los especialistas
                            <ArrowRight className="ml-2 w-4 h-4" />
                        </Button>
                    </Link>
                    <Link
                        href="/match"
                        onClick={() =>
                            trackCtaClick("start_match_from_specialists", "landing_specialists", "/match")
                        }
                    >
                        <Button size="md" className="w-full sm:w-auto">
                            Hacer match personalizado
                            <Sparkles className="ml-2 w-4 h-4" />
                        </Button>
                    </Link>
                </div>
            </div>
        </section>
    );
};
