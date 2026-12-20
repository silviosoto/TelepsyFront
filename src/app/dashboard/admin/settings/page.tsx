"use client";

import { useState, useEffect } from "react";
import {
    Settings,
    Percent,
    Save,
    Loader2,
    Share2,
    Instagram,
    Facebook,
    Twitter,
    Linkedin,
    Youtube,
    Music2,
    ExternalLink,
    Mail,
    Send,
} from "lucide-react";
import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import { WhatsAppIcon } from "@/components/dashboard/SupportWhatsAppButton";
import { toast } from "sonner";
import { adminService, DEFAULT_EMAIL_SETTINGS, EmailSettings } from "@/services/admin.service";
import {
    EMPTY_SOCIAL_LINKS,
    isSafeHttpUrl,
    SocialLinks,
} from "@/services/settings.service";
import { motion } from "framer-motion";

type SocialFieldKey = keyof SocialLinks;
type EmailFieldKey = keyof EmailSettings;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const SOCIAL_FIELDS: {
    key: SocialFieldKey;
    label: string;
    placeholder: string;
    icon: "instagram" | "facebook" | "twitter" | "linkedin" | "tiktok" | "youtube";
}[] = [
    {
        key: "instagramUrl",
        label: "Instagram",
        placeholder: "https://instagram.com/tu_cuenta",
        icon: "instagram",
    },
    {
        key: "facebookUrl",
        label: "Facebook",
        placeholder: "https://facebook.com/tu_pagina",
        icon: "facebook",
    },
    {
        key: "twitterUrl",
        label: "X / Twitter",
        placeholder: "https://x.com/tu_cuenta",
        icon: "twitter",
    },
    {
        key: "linkedInUrl",
        label: "LinkedIn",
        placeholder: "https://linkedin.com/company/tu_empresa",
        icon: "linkedin",
    },
    {
        key: "tikTokUrl",
        label: "TikTok",
        placeholder: "https://tiktok.com/@tu_cuenta",
        icon: "tiktok",
    },
    {
        key: "youTubeUrl",
        label: "YouTube",
        placeholder: "https://youtube.com/@tu_canal",
        icon: "youtube",
    },
];

function renderSocialFieldIcon(icon: (typeof SOCIAL_FIELDS)[number]["icon"]) {
    switch (icon) {
        case "instagram":
            return <Instagram className="w-4 h-4 text-pink-600" />;
        case "facebook":
            return <Facebook className="w-4 h-4 text-blue-600" />;
        case "twitter":
            return <Twitter className="w-4 h-4 text-sky-500" />;
        case "linkedin":
            return <Linkedin className="w-4 h-4 text-blue-700" />;
        case "tiktok":
            return <Music2 className="w-4 h-4 text-foreground" />;
        case "youtube":
            return <Youtube className="w-4 h-4 text-red-600" />;
    }
}

export default function AdminSettingsPage() {
    const [commissionRate, setCommissionRate] = useState<number>(30);
    const [discounts, setDiscounts] = useState({
        discount4Sessions: 5,
        discount8Sessions: 8,
        discount12Sessions: 12
    });
    const [socialLinks, setSocialLinks] = useState<SocialLinks>({ ...EMPTY_SOCIAL_LINKS });
    const [socialErrors, setSocialErrors] = useState<Partial<Record<SocialFieldKey, string>>>({});
    const [emailSettings, setEmailSettings] = useState<EmailSettings>({ ...DEFAULT_EMAIL_SETTINGS });
    const [emailErrors, setEmailErrors] = useState<Partial<Record<EmailFieldKey, string>>>({});
    const [testRecipientEmail, setTestRecipientEmail] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [isSavingCommission, setIsSavingCommission] = useState(false);
    const [isSavingDiscounts, setIsSavingDiscounts] = useState(false);
    const [isSavingSocialLinks, setIsSavingSocialLinks] = useState(false);
    const [isSavingEmailSettings, setIsSavingEmailSettings] = useState(false);
    const [isSendingTestEmail, setIsSendingTestEmail] = useState(false);

    useEffect(() => {
        const fetchSettings = async () => {
            setIsLoading(true);
            try {
                const [commissionData, discountData, socialData, emailData] = await Promise.all([
                    adminService.getCommissionRate().catch(() => ({ rate: 30 })),
                    adminService.getPackageDiscounts().catch(() => ({ discount4Sessions: 5, discount8Sessions: 8, discount12Sessions: 12 })),
                    adminService.getSocialLinks().catch(() => ({ ...EMPTY_SOCIAL_LINKS })),
                    adminService.getEmailSettings().catch(() => ({ ...DEFAULT_EMAIL_SETTINGS }))
                ]);

                if (commissionData && typeof commissionData.rate === 'number') {
                    setCommissionRate(commissionData.rate);
                }
                if (discountData) {
                    setDiscounts({
                        discount4Sessions: discountData.discount4Sessions ?? 5,
                        discount8Sessions: discountData.discount8Sessions ?? 8,
                        discount12Sessions: discountData.discount12Sessions ?? 12
                    });
                }
                if (socialData) {
                    setSocialLinks(socialData);
                }
                if (emailData) {
                    setEmailSettings(emailData);
                }
            } catch (error) {
                console.error("Error fetching settings:", error);
                toast.error("Error al cargar la configuración.");
            } finally {
                setIsLoading(false);
            }
        };

        fetchSettings();
    }, []);

    const handleSaveCommission = async () => {
        setIsSavingCommission(true);
        try {
            await adminService.updateCommissionRate({ rate: commissionRate });
            toast.success("Comisión actualizada exitosamente.");
        } catch (error) {
            console.error(error);
            toast.error("Error al actualizar la comisión.");
        } finally {
            setIsSavingCommission(false);
        }
    };

    const handleSaveDiscounts = async () => {
        setIsSavingDiscounts(true);
        try {
            await adminService.updatePackageDiscounts(discounts);
            toast.success("Descuentos de paquetes actualizados exitosamente.");
        } catch (error) {
            console.error(error);
            toast.error("Error al actualizar los descuentos.");
        } finally {
            setIsSavingDiscounts(false);
        }
    };

    const handleSocialChange = (field: SocialFieldKey, value: string) => {
        setSocialLinks((prev) => ({ ...prev, [field]: value }));
        if (socialErrors[field]) {
            setSocialErrors((prev) => {
                const next = { ...prev };
                delete next[field];
                return next;
            });
        }
    };

    const validateSocialLinks = (): boolean => {
        const nextErrors: Partial<Record<SocialFieldKey, string>> = {};
        const entries: [SocialFieldKey, string][] = [
            ["whatsAppUrl", socialLinks.whatsAppUrl],
            ["instagramUrl", socialLinks.instagramUrl],
            ["facebookUrl", socialLinks.facebookUrl],
            ["twitterUrl", socialLinks.twitterUrl],
            ["linkedInUrl", socialLinks.linkedInUrl],
            ["tikTokUrl", socialLinks.tikTokUrl],
            ["youTubeUrl", socialLinks.youTubeUrl],
        ];

        for (const [key, value] of entries) {
            const trimmed = value.trim();
            if (!trimmed) continue;
            if (trimmed.length > 500) {
                nextErrors[key] = "La URL no puede superar los 500 caracteres.";
            } else if (!isSafeHttpUrl(trimmed)) {
                nextErrors[key] = "Ingresa una URL válida que inicie con https:// o http://";
            }
        }

        setSocialErrors(nextErrors);
        return Object.keys(nextErrors).length === 0;
    };

    const handleSaveSocialLinks = async () => {
        if (!validateSocialLinks()) {
            toast.error("Revisa las URLs ingresadas antes de guardar.");
            return;
        }

        setIsSavingSocialLinks(true);
        try {
            const updated = await adminService.updateSocialLinks({
                whatsAppUrl: socialLinks.whatsAppUrl.trim(),
                instagramUrl: socialLinks.instagramUrl.trim(),
                facebookUrl: socialLinks.facebookUrl.trim(),
                twitterUrl: socialLinks.twitterUrl.trim(),
                linkedInUrl: socialLinks.linkedInUrl.trim(),
                tikTokUrl: socialLinks.tikTokUrl.trim(),
                youTubeUrl: socialLinks.youTubeUrl.trim(),
            });
            setSocialLinks(updated);
            toast.success("URL de WhatsApp y redes sociales actualizadas exitosamente.");
        } catch (error: unknown) {
            console.error(error);
            const message = error instanceof Error ? error.message : "Error al actualizar las redes sociales.";
            toast.error(message);
        } finally {
            setIsSavingSocialLinks(false);
        }
    };

    const handleEmailFieldChange = (field: EmailFieldKey, value: string) => {
        setEmailSettings((prev) => ({ ...prev, [field]: value }));
        if (emailErrors[field]) {
            setEmailErrors((prev) => {
                const next = { ...prev };
                delete next[field];
                return next;
            });
        }
    };

    const validateEmailSettings = (): boolean => {
        const nextErrors: Partial<Record<EmailFieldKey, string>> = {};
        const fromName = emailSettings.fromName.trim();
        const fromEmail = emailSettings.fromEmail.trim();
        const replyToEmail = emailSettings.replyToEmail.trim();
        const supportEmail = emailSettings.supportEmail.trim();

        if (!fromName) {
            nextErrors.fromName = "El nombre del remitente es obligatorio.";
        } else if (fromName.length > 100) {
            nextErrors.fromName = "El nombre no puede superar los 100 caracteres.";
        } else if (/[\r\n<>]/.test(fromName)) {
            nextErrors.fromName = "El nombre contiene caracteres no permitidos.";
        }

        if (!fromEmail) {
            nextErrors.fromEmail = "El correo remitente es obligatorio.";
        } else if (!EMAIL_REGEX.test(fromEmail)) {
            nextErrors.fromEmail = "Ingresa un correo electrónico válido.";
        }

        if (replyToEmail && !EMAIL_REGEX.test(replyToEmail)) {
            nextErrors.replyToEmail = "Ingresa un correo de respuesta válido.";
        }

        if (supportEmail && !EMAIL_REGEX.test(supportEmail)) {
            nextErrors.supportEmail = "Ingresa un correo de soporte válido.";
        }

        setEmailErrors(nextErrors);
        return Object.keys(nextErrors).length === 0;
    };

    const handleSaveEmailSettings = async () => {
        if (!validateEmailSettings()) {
            toast.error("Revisa los campos de correo electrónico antes de guardar.");
            return;
        }

        setIsSavingEmailSettings(true);
        try {
            const updated = await adminService.updateEmailSettings({
                fromName: emailSettings.fromName.trim(),
                fromEmail: emailSettings.fromEmail.trim(),
                replyToEmail: emailSettings.replyToEmail.trim(),
                supportEmail: emailSettings.supportEmail.trim(),
            });
            setEmailSettings(updated);
            toast.success("Configuración de correo electrónico actualizada exitosamente.");
        } catch (error: unknown) {
            console.error(error);
            const message = error instanceof Error ? error.message : "Error al actualizar la configuración de correo.";
            toast.error(message);
        } finally {
            setIsSavingEmailSettings(false);
        }
    };

    const handleSendTestEmail = async () => {
        const recipient = testRecipientEmail.trim();
        if (!recipient || !EMAIL_REGEX.test(recipient)) {
            toast.error("Ingresa un correo destinatario válido para la prueba.");
            return;
        }

        setIsSendingTestEmail(true);
        try {
            const result = await adminService.sendTestEmail(recipient);
            toast.success(result.message || `Correo de prueba enviado a ${recipient}.`);
        } catch (error: unknown) {
            console.error(error);
            const message = error instanceof Error ? error.message : "No se pudo enviar el correo de prueba.";
            toast.error(message);
        } finally {
            setIsSendingTestEmail(false);
        }
    };

    if (isLoading) {
        return (
            <div className="flex justify-center items-center h-64">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="space-y-8 pb-12">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-glass-border pb-6">
                <div>
                    <h1 className="text-3xl font-bold text-foreground mb-1">Configuración del Sistema</h1>
                    <p className="text-foreground/60">Gestiona las comisiones, descuentos de paquetes, correo transaccional, soporte por WhatsApp y redes sociales.</p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="bg-white p-6 rounded-3xl border border-glass-border shadow-sm space-y-6"
                >
                    <div className="flex items-center gap-3 border-b border-glass-border pb-4">
                        <div className="p-2.5 bg-primary/10 rounded-xl text-primary">
                            <Percent className="w-5 h-5" />
                        </div>
                        <h2 className="text-xl font-bold text-foreground">Comisión de la Plataforma</h2>
                    </div>

                    <div className="space-y-4">
                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-foreground/80">Porcentaje de Comisión (%)</label>
                            <Input
                                type="number"
                                min={0}
                                max={100}
                                value={commissionRate}
                                onChange={(e) => setCommissionRate(Number(e.target.value))}
                                className="w-full text-lg"
                            />
                            <p className="text-xs text-foreground/50">Este porcentaje se retendrá de los pagos de las sesiones.</p>
                        </div>

                        <Button
                            onClick={handleSaveCommission}
                            disabled={isSavingCommission}
                            className="w-full py-6 rounded-2xl font-bold shadow-lg shadow-primary/20 hover:shadow-primary/30"
                        >
                            {isSavingCommission ? (
                                <Loader2 className="w-5 h-5 animate-spin mr-2" />
                            ) : (
                                <Save className="w-5 h-5 mr-2" />
                            )}
                            Guardar Comisión
                        </Button>
                    </div>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.1 }}
                    className="bg-white p-6 rounded-3xl border border-glass-border shadow-sm space-y-6"
                >
                    <div className="flex items-center gap-3 border-b border-glass-border pb-4">
                        <div className="p-2.5 bg-blue-50 rounded-xl text-blue-600">
                            <Settings className="w-5 h-5" />
                        </div>
                        <h2 className="text-xl font-bold text-foreground">Descuentos de Paquetes</h2>
                    </div>

                    <div className="space-y-4">
                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-foreground/80">Descuento Paquete 4 Sesiones (%)</label>
                            <Input
                                type="number"
                                min={0}
                                max={100}
                                value={discounts.discount4Sessions}
                                onChange={(e) => setDiscounts({ ...discounts, discount4Sessions: Number(e.target.value) })}
                                className="w-full"
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-foreground/80">Descuento Paquete 8 Sesiones (%)</label>
                            <Input
                                type="number"
                                min={0}
                                max={100}
                                value={discounts.discount8Sessions}
                                onChange={(e) => setDiscounts({ ...discounts, discount8Sessions: Number(e.target.value) })}
                                className="w-full"
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-foreground/80">Descuento Paquete 12 Sesiones (%)</label>
                            <Input
                                type="number"
                                min={0}
                                max={100}
                                value={discounts.discount12Sessions}
                                onChange={(e) => setDiscounts({ ...discounts, discount12Sessions: Number(e.target.value) })}
                                className="w-full"
                            />
                        </div>

                        <Button
                            onClick={handleSaveDiscounts}
                            disabled={isSavingDiscounts}
                            variant="primary"
                            className="w-full py-6 rounded-2xl font-bold bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-600/20"
                        >
                            {isSavingDiscounts ? (
                                <Loader2 className="w-5 h-5 animate-spin mr-2" />
                            ) : (
                                <Save className="w-5 h-5 mr-2" />
                            )}
                            Guardar Descuentos
                        </Button>
                    </div>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.2 }}
                    className="bg-white p-6 rounded-3xl border border-glass-border shadow-sm space-y-6 md:col-span-2"
                >
                    <div className="flex items-center gap-3 border-b border-glass-border pb-4">
                        <div className="p-2.5 bg-emerald-50 rounded-xl text-emerald-600">
                            <Share2 className="w-5 h-5" />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-foreground">Soporte (WhatsApp) y Redes Sociales</h2>
                            <p className="text-xs text-foreground/60">
                                La URL de WhatsApp se usa en el botón &quot;Contactar a Soporte&quot; para pacientes y psicólogos.
                            </p>
                        </div>
                    </div>

                    <div className="space-y-6">
                        <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200/80 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                                <label
                                    htmlFor="whatsapp-url-input"
                                    className="text-sm font-semibold text-emerald-900 flex items-center gap-2"
                                >
                                    <WhatsAppIcon className="w-4 h-4 text-emerald-600" />
                                    URL de WhatsApp (Soporte)
                                </label>
                                {isSafeHttpUrl(socialLinks.whatsAppUrl) && (
                                    <a
                                        href={socialLinks.whatsAppUrl.trim()}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-xs font-medium text-emerald-700 hover:underline inline-flex items-center gap-1"
                                    >
                                        Probar enlace
                                        <ExternalLink className="w-3.5 h-3.5" />
                                    </a>
                                )}
                            </div>
                            <Input
                                id="whatsapp-url-input"
                                type="url"
                                placeholder="https://wa.me/573001234567"
                                value={socialLinks.whatsAppUrl}
                                onChange={(e) => handleSocialChange("whatsAppUrl", e.target.value)}
                                error={socialErrors.whatsAppUrl}
                                className="w-full bg-white"
                            />
                            <p className="text-xs text-emerald-800/70">
                                Ejemplo: https://wa.me/573001234567 o https://api.whatsapp.com/send?phone=573001234567
                            </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {SOCIAL_FIELDS.map((field) => (
                                <div key={field.key} className="space-y-1.5">
                                    <label
                                        htmlFor={`social-${field.key}`}
                                        className="text-sm font-semibold text-foreground/80 flex items-center gap-2"
                                    >
                                        {renderSocialFieldIcon(field.icon)}
                                        {field.label}
                                    </label>
                                    <Input
                                        id={`social-${field.key}`}
                                        type="url"
                                        placeholder={field.placeholder}
                                        value={socialLinks[field.key]}
                                        onChange={(e) => handleSocialChange(field.key, e.target.value)}
                                        error={socialErrors[field.key]}
                                        className="w-full"
                                    />
                                </div>
                            ))}
                        </div>

                        <Button
                            onClick={handleSaveSocialLinks}
                            disabled={isSavingSocialLinks}
                            className="w-full md:w-auto md:px-10 py-6 rounded-2xl font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/20"
                        >
                            {isSavingSocialLinks ? (
                                <Loader2 className="w-5 h-5 animate-spin mr-2" />
                            ) : (
                                <Save className="w-5 h-5 mr-2" />
                            )}
                            Guardar WhatsApp y Redes Sociales
                        </Button>
                    </div>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.25 }}
                    className="bg-white p-6 rounded-3xl border border-glass-border shadow-sm space-y-6 md:col-span-2"
                >
                    <div className="flex items-center gap-3 border-b border-glass-border pb-4">
                        <div className="p-2.5 bg-indigo-50 rounded-xl text-primary">
                            <Mail className="w-5 h-5" />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-foreground">Correo Electrónico Transaccional (Salumia)</h2>
                            <p className="text-xs text-foreground/60">
                                Parametriza el remitente, correo de respuesta y contacto de soporte usados en los correos de bienvenida, citas y recuperación de contraseña.
                            </p>
                        </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="text-xs text-indigo-900">
                            <span className="font-bold uppercase tracking-wider text-indigo-600 block mb-0.5">Vista previa en bandeja de entrada</span>
                            <span className="font-semibold">
                                {emailSettings.fromName.trim() || "Salumia"}
                            </span>{" "}
                            <span className="text-indigo-700/80">
                                &lt;{emailSettings.fromEmail.trim() || "notificaciones@salumiaapp.com"}&gt;
                            </span>
                        </div>
                        <span className="text-[11px] font-medium text-indigo-700/80">
                            El dominio remitente debe estar verificado en Resend.
                        </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label htmlFor="email-from-name" className="text-sm font-semibold text-foreground/80">
                                Nombre del remitente
                            </label>
                            <Input
                                id="email-from-name"
                                type="text"
                                placeholder="Salumia"
                                value={emailSettings.fromName}
                                onChange={(e) => handleEmailFieldChange("fromName", e.target.value)}
                                error={emailErrors.fromName}
                                className="w-full"
                            />
                            <p className="text-xs text-foreground/50">Nombre visible que acompaña la dirección de envío.</p>
                        </div>

                        <div className="space-y-1.5">
                            <label htmlFor="email-from-address" className="text-sm font-semibold text-foreground/80">
                                Correo remitente (From)
                            </label>
                            <Input
                                id="email-from-address"
                                type="email"
                                placeholder="notificaciones@salumiaapp.com"
                                value={emailSettings.fromEmail}
                                onChange={(e) => handleEmailFieldChange("fromEmail", e.target.value)}
                                error={emailErrors.fromEmail}
                                className="w-full"
                            />
                            <p className="text-xs text-foreground/50">Dirección oficial con la que Resend envía los correos.</p>
                        </div>

                        <div className="space-y-1.5">
                            <label htmlFor="email-reply-to" className="text-sm font-semibold text-foreground/80">
                                Correo de respuesta (Reply-To) <span className="text-foreground/40 font-normal">(opcional)</span>
                            </label>
                            <Input
                                id="email-reply-to"
                                type="email"
                                placeholder="soporte@salumiaapp.com"
                                value={emailSettings.replyToEmail}
                                onChange={(e) => handleEmailFieldChange("replyToEmail", e.target.value)}
                                error={emailErrors.replyToEmail}
                                className="w-full"
                            />
                            <p className="text-xs text-foreground/50">Dirección que recibe las respuestas si un usuario contesta el correo.</p>
                        </div>

                        <div className="space-y-1.5">
                            <label htmlFor="email-support" className="text-sm font-semibold text-foreground/80">
                                Correo de soporte en pie de página <span className="text-foreground/40 font-normal">(opcional)</span>
                            </label>
                            <Input
                                id="email-support"
                                type="email"
                                placeholder="soporte@salumiaapp.com"
                                value={emailSettings.supportEmail}
                                onChange={(e) => handleEmailFieldChange("supportEmail", e.target.value)}
                                error={emailErrors.supportEmail}
                                className="w-full"
                            />
                            <p className="text-xs text-foreground/50">Se muestra en el pie de página de todos los correos de Salumia.</p>
                        </div>
                    </div>

                    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pt-2 border-t border-glass-border">
                        <Button
                            onClick={handleSaveEmailSettings}
                            disabled={isSavingEmailSettings}
                            className="w-full lg:w-auto lg:px-10 py-6 rounded-2xl font-bold shadow-lg shadow-primary/20 hover:shadow-primary/30"
                        >
                            {isSavingEmailSettings ? (
                                <Loader2 className="w-5 h-5 animate-spin mr-2" />
                            ) : (
                                <Save className="w-5 h-5 mr-2" />
                            )}
                            Guardar Configuración de Correo
                        </Button>

                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full lg:w-auto">
                            <Input
                                id="email-test-recipient"
                                type="email"
                                placeholder="tu-correo@ejemplo.com"
                                value={testRecipientEmail}
                                onChange={(e) => setTestRecipientEmail(e.target.value)}
                                className="w-full sm:w-64"
                            />
                            <Button
                                type="button"
                                variant="outline"
                                onClick={handleSendTestEmail}
                                disabled={isSendingTestEmail}
                                className="px-5 py-3 rounded-2xl font-semibold whitespace-nowrap"
                            >
                                {isSendingTestEmail ? (
                                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                                ) : (
                                    <Send className="w-4 h-4 mr-2" />
                                )}
                                Enviar correo de prueba
                            </Button>
                        </div>
                    </div>
                </motion.div>
            </div>
        </div>
    );
}
