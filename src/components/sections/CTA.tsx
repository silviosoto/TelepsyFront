"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";
import { Button } from "../Button";
import { MatchModal } from "@/components/match/MatchModal";
import { trackCtaClick } from "@/lib/analytics";

export const CTA = () => {
    const [isMatchModalOpen, setIsMatchModalOpen] = useState(false);

    const handleStartMatchTest = () => {
        trackCtaClick("start_matching_test", "landing_cta", "match_modal");
        setIsMatchModalOpen(true);
    };

    return (
        <section className="py-20 relative overflow-hidden bg-primary text-white">
            {/* Abstract Background Shapes */}
            <div className="absolute top-0 left-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2 pointer-events-none" />
            <div className="absolute bottom-0 right-0 w-80 h-80 bg-secondary/20 rounded-full blur-3xl translate-x-1/3 translate-y-1/3 pointer-events-none" />

            <div className="max-w-4xl mx-auto px-6 text-center relative z-10">
                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                >
                    <h2 className="text-4xl md:text-5xl font-bold mb-6 leading-tight">
                        Haz match con tu psicólogo ideal hoy.
                    </h2>
                    <p className="text-xl text-white/80 mb-10 max-w-2xl mx-auto">
                        Cuéntanos qué necesitas en menos de un minuto y nuestra IA te conectará con los psicólogos verificados que mejor se adaptan a ti, sin necesidad de registrarte.
                    </p>
                    <Button
                        type="button"
                        size="lg"
                        onClick={handleStartMatchTest}
                        className="bg-white text-primary hover:bg-white/90 shadow-2xl h-16 px-10 text-lg"
                    >
                        <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary mr-3 shrink-0">
                            <Sparkles className="w-4 h-4" aria-hidden="true" />
                        </span>
                        Hacer match con IA ahora
                        <ArrowRight className="ml-2.5 w-6 h-6 shrink-0" aria-hidden="true" />
                    </Button>
                    <p className="mt-6 text-sm text-white/60">
                        Match gratuito con IA • Sin registro ni compromiso
                    </p>
                    <div className="mt-6 pt-6 border-t border-white/15">
                        <Link
                            href="/register?role=psychologist"
                            onClick={() =>
                                trackCtaClick(
                                    "psychologist_register_cta",
                                    "landing_cta",
                                    "/register?role=psychologist"
                                )
                            }
                            className="inline-flex items-center gap-1.5 text-sm font-medium text-white/85 hover:text-white transition-colors"
                        >
                            <span>¿Eres psicólogo?</span>
                            <span className="underline underline-offset-4 font-semibold">
                                Únete a la red de especialistas de Salumia &rarr;
                            </span>
                        </Link>
                    </div>
                </motion.div>
            </div>

            <MatchModal
                isOpen={isMatchModalOpen}
                onClose={() => setIsMatchModalOpen(false)}
            />
        </section>
    );
};
