"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import {
    ArrowRight,
    Award,
    BarChart3,
    CalendarClock,
    CheckCircle2,
    FileText,
    Receipt,
    SlidersHorizontal,
    Users,
    Video,
} from "lucide-react";
import { Button } from "../Button";
import { trackCtaClick } from "@/lib/analytics";

const psychologistPillars = [
    {
        icon: Users,
        title: "Pacientes afines a tu especialidad",
        description:
            "Aumenta tu visibilidad en el directorio verificado y recibe pacientes conectados según tu enfoque clínico, horarios y disponibilidad.",
    },
    {
        icon: Video,
        title: "Consultorio digital todo-en-uno",
        description:
            "Centraliza tu agenda, atiende por videollamada privada integrada y registra historia clínica y notas de sesión desde el mismo panel.",
    },
    {
        icon: SlidersHorizontal,
        title: "Autonomía total sobre tu práctica",
        description:
            "Tú defines tus horarios disponibles, especialidades, servicios terapéuticos, tarifas por sesión y paquetes personalizados.",
    },
    {
        icon: Receipt,
        title: "Producción y liquidaciones claras",
        description:
            "Olvídate de perseguir transferencias. Consulta tus reportes de producción y haz seguimiento transparente a cada liquidación.",
    },
];

const suiteHighlights = [
    { icon: CalendarClock, label: "Agenda inteligente y gestión de citas" },
    { icon: Video, label: "Sala de videollamada integrada sin apps externas" },
    { icon: FileText, label: "Historia clínica digital y notas de sesión" },
    { icon: BarChart3, label: "Reportes de producción y liquidaciones" },
];

export const ForPsychologists = () => {
    return (
        <section
            id="para-psicologos"
            className="py-24 bg-slate-950 text-white relative overflow-hidden"
        >
            {/* Subtle background accents */}
            <div className="absolute top-0 right-0 w-96 h-96 bg-primary/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-96 h-96 bg-secondary/15 rounded-full blur-3xl translate-y-1/2 -translate-x-1/3 pointer-events-none" />

            <div className="max-w-7xl mx-auto px-6 relative z-10">
                <div className="grid lg:grid-cols-12 gap-12 items-center">
                    {/* Left Column: Value Proposition */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="lg:col-span-7"
                    >
                        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-sky-300 text-xs font-bold uppercase tracking-wider mb-6">
                            <Award className="w-4 h-4" />
                            Para Psicólogos en Colombia
                        </div>

                        <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold leading-tight mb-5">
                            Impulsa tu consulta independiente en un{" "}
                            <span className="text-sky-400">consultorio digital completo</span>.
                        </h2>

                        <p className="text-slate-300 text-lg leading-relaxed mb-10 max-w-2xl">
                            En Salumia conectas con pacientes que buscan tu especialidad mientras
                            gestionas tu agenda, videollamadas, historia clínica y pagos desde una
                            sola plataforma.
                        </p>

                        <div className="grid sm:grid-cols-2 gap-6 mb-10">
                            {psychologistPillars.map((pillar, index) => {
                                const Icon = pillar.icon;
                                return (
                                    <motion.div
                                        key={pillar.title}
                                        initial={{ opacity: 0, y: 16 }}
                                        whileInView={{ opacity: 1, y: 0 }}
                                        viewport={{ once: true }}
                                        transition={{ delay: index * 0.08 }}
                                        className="p-5 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/[0.08] transition-colors"
                                    >
                                        <div className="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-300 flex items-center justify-center mb-4">
                                            <Icon className="w-5 h-5" />
                                        </div>
                                        <h3 className="text-base font-bold text-white mb-2">
                                            {pillar.title}
                                        </h3>
                                        <p className="text-sm text-slate-300/90 leading-relaxed">
                                            {pillar.description}
                                        </p>
                                    </motion.div>
                                );
                            })}
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                            <Link
                                href="/register?role=psychologist"
                                onClick={() =>
                                    trackCtaClick(
                                        "psychologist_register",
                                        "landing_for_psychologists",
                                        "/register?role=psychologist"
                                    )
                                }
                            >
                                <Button
                                    size="lg"
                                    className="w-full sm:w-auto bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold shadow-xl shadow-sky-500/20"
                                >
                                    Únete como psicólogo
                                    <ArrowRight className="ml-2 w-5 h-5" />
                                </Button>
                            </Link>
                            <Link
                                href="/#faq"
                                onClick={() =>
                                    trackCtaClick(
                                        "psychologist_faq",
                                        "landing_for_psychologists",
                                        "/#faq"
                                    )
                                }
                                className="text-sm font-medium text-slate-300 hover:text-white transition-colors px-2 py-2 text-center sm:text-left"
                            >
                                Ver requisitos y preguntas frecuentes &rarr;
                            </Link>
                        </div>
                    </motion.div>

                    {/* Right Column: Panel Suite Preview Card */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.96 }}
                        whileInView={{ opacity: 1, scale: 1 }}
                        viewport={{ once: true }}
                        transition={{ delay: 0.15 }}
                        className="lg:col-span-5"
                    >
                        <div className="rounded-3xl bg-gradient-to-b from-white/10 to-white/[0.03] border border-white/15 p-6 sm:p-8 shadow-2xl backdrop-blur-md">
                            <div className="flex items-center justify-between gap-4 pb-6 mb-6 border-b border-white/10">
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wider text-sky-300 mb-1">
                                        Panel del Especialista
                                    </p>
                                    <h3 className="text-xl font-bold text-white">
                                        Todo lo que necesitas para atender
                                    </h3>
                                </div>
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 text-xs font-semibold shrink-0">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    ReTHUS
                                </span>
                            </div>

                            <ul className="space-y-4 mb-8">
                                {suiteHighlights.map((item) => {
                                    const Icon = item.icon;
                                    return (
                                        <li
                                            key={item.label}
                                            className="flex items-start gap-3.5 p-3.5 rounded-xl bg-slate-900/70 border border-white/10"
                                        >
                                            <div className="w-9 h-9 rounded-lg bg-primary/25 text-indigo-300 flex items-center justify-center shrink-0">
                                                <Icon className="w-4 h-4" />
                                            </div>
                                            <span className="text-sm font-medium text-slate-100 leading-snug pt-1">
                                                {item.label}
                                            </span>
                                        </li>
                                    );
                                })}
                            </ul>

                            <div className="rounded-2xl bg-sky-500/10 border border-sky-400/20 p-4 text-sm text-slate-200 leading-relaxed">
                                <p className="font-semibold text-white mb-1">
                                    Proceso de activación verificado
                                </p>
                                <p className="text-xs text-slate-300">
                                    Regístrate con tu número de ReTHUS y hoja de vida. Nuestro equipo
                                    verifica tus credenciales para respaldar tu perfil ante los
                                    pacientes.
                                </p>
                            </div>
                        </div>
                    </motion.div>
                </div>
            </div>
        </section>
    );
};
