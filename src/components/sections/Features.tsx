"use client";

import { motion } from "framer-motion";
import { CalendarRange, ShieldCheck, HeartPulse, Video } from "lucide-react";

export const Features = () => {
    const features = [
        {
            icon: <HeartPulse className="w-12 h-12 text-primary mb-4" />,
            title: "Matching Personalizado",
            description: "Conectamos tus necesidades, especialidad buscada y disponibilidad horaria con psicólogos compatibles sin listas de espera."
        },
        {
            icon: <ShieldCheck className="w-12 h-12 text-primary mb-4" />,
            title: "Verificación ReTHUS Real",
            description: "Validamos manualmente el número de ReTHUS y la hoja de vida de cada especialista antes de activar su perfil en Salumia."
        },
        {
            icon: <Video className="w-12 h-12 text-primary mb-4" />,
            title: "Videollamada y Privacidad",
            description: "Atiende tus sesiones por videollamada privada dentro de Salumia, con resguardo confidencial de tus datos (Ley 1581)."
        },
        {
            icon: <CalendarRange className="w-12 h-12 text-primary mb-4" />,
            title: "Flexibilidad y Paquetes",
            description: "Agenda sesiones individuales o compra paquetes con ahorro y lleva el control de tus citas desde tu panel personal."
        }
    ];

    return (
        <section id="features" className="py-20 bg-background">
            <div className="max-w-7xl mx-auto px-6">
                <div className="text-center mb-16">
                    <h2 className="text-3xl font-bold text-foreground mb-4">¿Por qué elegir Salumia?</h2>
                    <p className="text-foreground/70">Reinventamos la experiencia de ir al psicólogo.</p>
                </div>

                <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-12">
                    {features.map((feature, index) => (
                        <motion.div
                            key={index}
                            initial={{ opacity: 0, y: 30 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ delay: index * 0.1 }}
                            className="text-center group p-6 rounded-2xl hover:bg-accent/20 transition-colors duration-300"
                        >
                            <div className="flex justify-center transform group-hover:scale-110 transition-transform duration-300">
                                {feature.icon}
                            </div>
                            <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
                            <p className="text-foreground/70 leading-relaxed text-sm">
                                {feature.description}
                            </p>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
};
