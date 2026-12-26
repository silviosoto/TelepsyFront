"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Briefcase, ChevronDown, User } from "lucide-react";
import { trackCtaClick } from "@/lib/analytics";

type FaqAudience = "patient" | "psychologist";

interface FaqItem {
    question: string;
    answer: string;
}

const faqByAudience: Record<FaqAudience, FaqItem[]> = {
    patient: [
        {
            question: "¿Cómo funciona el proceso para agendar mi primera cita?",
            answer:
                "Puedes usar nuestro match en menos de un minuto o explorar el directorio de psicólogos verificados. Eliges el especialista que mejor se adapte a ti, seleccionas el horario disponible (con al menos 2 horas y hasta 30 días de anticipación) y confirmas tu reserva en línea.",
        },
        {
            question: "¿Cuánto cuesta una sesión y cómo funcionan los paquetes?",
            answer:
                "Cada psicólogo define y publica de forma transparente la tarifa de sus servicios en su perfil. Además, puedes adquirir paquetes de sesiones con ahorro y llevar el control de tus sesiones disponibles directamente desde tu panel de paciente.",
        },
        {
            question: "¿Dónde se realiza la videollamada?",
            answer:
                "La sesión se realiza directamente dentro de Salumia. Cuando llegue la hora de tu cita confirmada, ingresas a tu sala privada de videollamada desde tu panel sin tener que instalar aplicaciones externas.",
        },
        {
            question: "¿Cómo verifican a los psicólogos de Salumia?",
            answer:
                "Antes de activar cualquier perfil profesional, nuestro equipo valida manualmente el número de ReTHUS y la hoja de vida del psicólogo para respaldar que cuenta con acreditación vigente en Colombia.",
        },
        {
            question: "¿Mi información personal y sesiones son confidenciales?",
            answer:
                "Sí. Tus sesiones ocurren en salas privadas y solo el psicólogo asignado tiene acceso a tu proceso clínico, bajo estricta confidencialidad profesional y manejo protegido de datos.",
        },
    ],
    psychologist: [
        {
            question: "¿Qué requisitos necesito para unirme como psicólogo?",
            answer:
                "Solo necesitas crear tu cuenta seleccionando 'Soy Psicólogo', ingresar tu número de ReTHUS vigente y adjuntar tu hoja de vida (PDF). Nuestro equipo realiza una verificación manual antes de activar tu perfil público.",
        },
        {
            question: "¿Puedo definir mis propias tarifas, horarios y servicios?",
            answer:
                "Sí. Tienes autonomía total desde tu panel para configurar tu disponibilidad semanal, especialidades, servicios terapéuticos, tarifas individuales y paquetes de sesiones.",
        },
        {
            question: "¿Qué herramientas incluye el panel del psicólogo?",
            answer:
                "Salumia reúne tu consulta en un solo lugar: agenda automatizada, gestión de citas, sala de videollamada integrada, lista de pacientes, historia clínica digital, notas de sesión, reportes de producción y seguimiento de liquidaciones.",
        },
        {
            question: "¿Cómo llegan los pacientes a mi perfil?",
            answer:
                "Una vez verificado tu perfil, apareces en el directorio público de especialistas y en las recomendaciones del match de Salumia, conectándote con pacientes que buscan tu especialidad y coinciden con tus horarios.",
        },
        {
            question: "¿Cómo hago seguimiento a mis ingresos y pagos?",
            answer:
                "En tu panel cuentas con las secciones 'Mi Producción' y 'Mis Liquidaciones', donde puedes consultar tus citas atendidas y revisar el detalle claro de cada liquidación sin depender de cobros informales.",
        },
    ],
};

export const FAQ = () => {
    const [audience, setAudience] = useState<FaqAudience>("patient");
    const [openIndex, setOpenIndex] = useState<number | null>(0);

    const items = faqByAudience[audience];

    const handleAudienceChange = (nextAudience: FaqAudience) => {
        setAudience(nextAudience);
        setOpenIndex(0);
        trackCtaClick(`faq_tab_${nextAudience}`, "landing_faq", `/#faq`);
    };

    return (
        <section id="faq" className="py-20 bg-background">
            <div className="max-w-4xl mx-auto px-6">
                <div className="text-center mb-10">
                    <span className="text-primary font-bold uppercase tracking-wider text-sm">
                        Preguntas Frecuentes
                    </span>
                    <h2 className="text-3xl lg:text-4xl font-bold text-foreground mt-2 mb-4">
                        Resolvemos tus dudas antes de empezar
                    </h2>
                    <p className="text-foreground/70">
                        Selecciona tu perfil para conocer cómo funciona Salumia paso a paso.
                    </p>
                </div>

                {/* Audience Switcher */}
                <div className="flex justify-center mb-10">
                    <div className="inline-flex p-1.5 rounded-2xl bg-white border border-glass-border shadow-sm gap-1">
                        <button
                            type="button"
                            onClick={() => handleAudienceChange("patient")}
                            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${audience === "patient"
                                ? "bg-primary text-white shadow-md shadow-primary/20"
                                : "text-foreground/70 hover:text-foreground hover:bg-slate-50"
                                }`}
                        >
                            <User className="w-4 h-4" />
                            Para Pacientes
                        </button>
                        <button
                            type="button"
                            onClick={() => handleAudienceChange("psychologist")}
                            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${audience === "psychologist"
                                ? "bg-secondary text-white shadow-md shadow-secondary/20"
                                : "text-foreground/70 hover:text-foreground hover:bg-slate-50"
                                }`}
                        >
                            <Briefcase className="w-4 h-4" />
                            Para Psicólogos
                        </button>
                    </div>
                </div>

                {/* Accordion List */}
                <div className="space-y-3">
                    {items.map((item, index) => {
                        const isOpen = openIndex === index;
                        return (
                            <div
                                key={`${audience}-${item.question}`}
                                className="rounded-2xl bg-white border border-glass-border shadow-sm overflow-hidden"
                            >
                                <button
                                    type="button"
                                    onClick={() => setOpenIndex(isOpen ? null : index)}
                                    aria-expanded={isOpen}
                                    className="w-full px-6 py-5 text-left flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors cursor-pointer"
                                >
                                    <span className="font-semibold text-foreground text-base">
                                        {item.question}
                                    </span>
                                    <ChevronDown
                                        className={`w-5 h-5 text-primary shrink-0 transition-transform duration-200 ${isOpen ? "rotate-180" : ""
                                            }`}
                                    />
                                </button>
                                <AnimatePresence initial={false}>
                                    {isOpen && (
                                        <motion.div
                                            initial={{ height: 0, opacity: 0 }}
                                            animate={{ height: "auto", opacity: 1 }}
                                            exit={{ height: 0, opacity: 0 }}
                                            transition={{ duration: 0.2 }}
                                            className="overflow-hidden"
                                        >
                                            <div className="px-6 pb-5 text-sm text-foreground/75 leading-relaxed border-t border-slate-100 pt-4">
                                                {item.answer}
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
};
