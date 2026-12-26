"use client";

import Image from "next/image";
import Link from "next/link";
import { Facebook, Instagram, Linkedin, Music2, Twitter, Youtube } from "lucide-react";
import { useSocialLinks } from "@/hooks/useSocialLinks";
import { isSafeHttpUrl } from "@/services/settings.service";
import { WhatsAppIcon } from "@/components/dashboard/SupportWhatsAppButton";

export const Footer = () => {
    const { socialLinks } = useSocialLinks();

    const activeSocialItems = [
        {
            name: "WhatsApp",
            href: socialLinks.whatsAppUrl,
            icon: <WhatsAppIcon className="w-5 h-5" />,
        },
        {
            name: "Instagram",
            href: socialLinks.instagramUrl,
            icon: <Instagram className="w-5 h-5" />,
        },
        {
            name: "Facebook",
            href: socialLinks.facebookUrl,
            icon: <Facebook className="w-5 h-5" />,
        },
        {
            name: "X / Twitter",
            href: socialLinks.twitterUrl,
            icon: <Twitter className="w-5 h-5" />,
        },
        {
            name: "LinkedIn",
            href: socialLinks.linkedInUrl,
            icon: <Linkedin className="w-5 h-5" />,
        },
        {
            name: "TikTok",
            href: socialLinks.tikTokUrl,
            icon: <Music2 className="w-5 h-5" />,
        },
        {
            name: "YouTube",
            href: socialLinks.youTubeUrl,
            icon: <Youtube className="w-5 h-5" />,
        },
    ].filter((item) => isSafeHttpUrl(item.href));

    return (
        <footer className="bg-white border-t border-gray-100 py-12 text-sm text-foreground/60">
            <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-4 gap-8">
                <div className="col-span-1 md:col-span-2">
                    <div className="flex items-center gap-2 mb-4">
                        <Image
                            src="/icon.png"
                            alt="Salumia Icon"
                            width={40}
                            height={40}
                            className="w-10 h-10 object-contain"
                        />
                        <span className="font-bold text-lg text-foreground">Salumia</span>
                    </div>
                    <p className="max-w-xs mb-6">
                        Conectando bienestar mental con tecnología humana. Tu espacio seguro para crecer.
                    </p>
                    {activeSocialItems.length > 0 && (
                        <div className="flex gap-4">
                            {activeSocialItems.map((item) => (
                                <a
                                    key={item.name}
                                    href={item.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label={item.name}
                                    title={item.name}
                                    className="hover:text-primary transition-colors"
                                >
                                    {item.icon}
                                </a>
                            ))}
                        </div>
                    )}
                </div>

                <div>
                    <h4 className="font-bold text-foreground mb-4">Plataforma</h4>
                    <ul className="space-y-2">
                        <li><Link href="/#how-it-works" className="hover:text-primary transition-colors">Cómo funciona</Link></li>
                        <li><Link href="/psychologists" className="hover:text-primary transition-colors">Nuestros Psicólogos</Link></li>
                        <li><Link href="/#para-psicologos" className="hover:text-primary transition-colors">Para Psicólogos</Link></li>
                        <li><Link href="/register?role=psychologist" className="hover:text-primary transition-colors">Únete como Psicólogo</Link></li>
                        <li><Link href="/#faq" className="hover:text-primary transition-colors">Preguntas frecuentes</Link></li>
                        <li><Link href="#" className="hover:text-primary transition-colors">Empresas</Link></li>
                    </ul>
                </div>

                <div>
                    <h4 className="font-bold text-foreground mb-4">Legal</h4>
                    <ul className="space-y-2">
                        <li><Link href="#" className="hover:text-primary transition-colors">Términos y Condiciones</Link></li>
                        <li><Link href="#" className="hover:text-primary transition-colors">Política de Privacidad</Link></li>
                        <li><Link href="#" className="hover:text-primary transition-colors">Política de Tratamiento de Datos</Link></li>
                    </ul>
                </div>
            </div>
            <div className="max-w-7xl mx-auto px-6 mt-12 pt-8 border-t border-gray-100 text-center md:text-left flex flex-col md:flex-row justify-between items-center">
                <p>&copy; {new Date().getFullYear()} Salumia Colombia S.A.S. Todos los derechos reservados.</p>
                <p>Hecho con ❤️ en Colombia</p>
            </div>
        </footer>
    );
};
