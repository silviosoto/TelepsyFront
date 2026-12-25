"use client";

import { useState, useEffect, useRef } from "react";
import type { SVGProps } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
    Calendar,
    User,
    ArrowLeft,
    CheckCircle2,
    Lock,
    Info
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/sections/Footer";
import { Button } from "@/components/Button";
import { appointmentService } from "@/services/appointment.service";
import { paymentService } from "@/services/payment.service";
import type { WompiCheckoutData } from "@/services/payment.service";
import { toast } from "sonner";
import { parseApiDate } from "@/lib/utils";
import { trackBeginCheckout, trackCheckoutView } from "@/lib/analytics";

interface CheckoutSummary {
    appointmentId: number;
    invoiceId: number;
    psychologistName: string;
    therapyName: string;
    scheduledTime: string;
    amount: number;
}

export default function CheckoutPage() {
    const params = useParams();
    const router = useRouter();
    const id = Number(params.id);

    const [summary, setSummary] = useState<CheckoutSummary | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isProcessing, setIsProcessing] = useState(false);
    const [checkoutData, setCheckoutData] = useState<WompiCheckoutData | null>(null);
    const checkoutFormRef = useRef<HTMLFormElement>(null);

    useEffect(() => {
        const fetchSummary = async () => {
            if (!id) return;
            try {
                const data = await appointmentService.getCheckoutSummary(id);
                setSummary(data);
                if (data) {
                    trackCheckoutView({
                        appointmentId: data.appointmentId,
                        therapyName: data.therapyName,
                        amount: data.amount,
                    });
                }
            } catch (error: unknown) {
                console.error("Failed to fetch checkout summary", error);
                toast.error("No se pudo cargar la información de la cita");
                router.push("/");
            } finally {
                setIsLoading(false);
            }
        };

        fetchSummary();
    }, [id, router]);

    useEffect(() => {
        if (!checkoutData || !checkoutFormRef.current) return;
        checkoutFormRef.current.submit();
    }, [checkoutData]);

    const handlePayment = async () => {
        if (!summary) return;

        setIsProcessing(true);
        try {
            const data = await paymentService.getCheckoutData(summary.invoiceId);
            if (!data) {
                throw new Error("No se recibió la información del checkout");
            }
            trackBeginCheckout({
                appointmentId: summary.appointmentId,
                invoiceId: summary.invoiceId,
                therapyName: summary.therapyName,
                amount: summary.amount,
            });
            setCheckoutData(data);
            toast.success("Redirigiendo a pasarela de pago...");
        } catch (error: unknown) {
            console.error("Payment error:", error);
            toast.error(error instanceof Error ? error.message : "Error al procesar el pago");
            setIsProcessing(false);
        }
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-background flex flex-col">
                <Navbar />
                <div className="flex-1 flex items-center justify-center">
                    <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
                </div>
            </div>
        );
    }

    if (!summary) return null;

    const scheduledDate = parseApiDate(summary.scheduledTime);
    const formattedDate = scheduledDate.toLocaleDateString('es-ES', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
    const formattedTime = scheduledDate.toLocaleTimeString('es-ES', {
        hour: '2-digit',
        minute: '2-digit'
    });

    return (
        <main className="min-h-screen bg-background flex flex-col">
            <Navbar />

            <div className="flex-1 pt-28 pb-12 px-4 md:px-8 max-w-5xl mx-auto w-full">
                {/* Header */}
                <div className="flex items-center gap-4 mb-8">
                    <button
                        onClick={() => router.back()}
                        className="p-2 rounded-full hover:bg-secondary/10 transition-colors"
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <div>
                        <h1 className="text-2xl font-bold text-foreground">Finalizar Reserva</h1>
                        <p className="text-sm text-foreground/60">Revisa los detalles y procede al pago seguro</p>
                    </div>
                </div>

                <div className="grid lg:grid-cols-3 gap-8">
                    {/* Left: Summary and Details */}
                    <div className="lg:col-span-2 space-y-6">
                        {/* Summary Card */}
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="bg-white rounded-3xl p-6 md:p-8 shadow-xl shadow-primary/5 border border-glass-border"
                        >
                            <h2 className="text-lg font-bold mb-6 flex items-center gap-2">
                                <CheckCircle2 className="w-5 h-5 text-primary" />
                                Resumen de la cita
                            </h2>

                            <div className="space-y-6">
                                <div className="flex items-start gap-4">
                                    <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                                        <User className="w-6 h-6 text-primary" />
                                    </div>
                                    <div>
                                        <p className="text-xs font-bold text-foreground/40 uppercase tracking-wider">Psicólogo</p>
                                        <p className="text-lg font-bold text-foreground">{summary.psychologistName}</p>
                                    </div>
                                </div>

                                <div className="flex items-start gap-4">
                                    <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                                        <Calendar className="w-6 h-6 text-primary" />
                                    </div>
                                    <div>
                                        <p className="text-xs font-bold text-foreground/40 uppercase tracking-wider">Fecha y Hora</p>
                                        <p className="text-lg font-bold text-foreground capitalize">{formattedDate}</p>
                                        <p className="text-foreground/60">A las {formattedTime}</p>
                                    </div>
                                </div>

                                <div className="flex items-start gap-4">
                                    <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                                        <Info className="w-6 h-6 text-primary" />
                                    </div>
                                    <div>
                                        <p className="text-xs font-bold text-foreground/40 uppercase tracking-wider">Servicio</p>
                                        <p className="text-lg font-bold text-foreground">{summary.therapyName}</p>
                                        <p className="text-foreground/60">Sesión individual (45 min)</p>
                                    </div>
                                </div>
                            </div>
                        </motion.div>


                    </div>

                    {/* Right: Price and Action */}
                    <div className="lg:col-span-1">
                        <div className="sticky top-28 space-y-6">
                            <motion.div
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: 0.1 }}
                                className="bg-white rounded-3xl p-6 shadow-2xl shadow-primary/10 border border-glass-border"
                            >
                                <h3 className="text-lg font-bold mb-6">Detalles del pago</h3>

                                <div className="space-y-4 mb-6">
                                    <div className="flex justify-between text-foreground/60">
                                        <span>Subtotal</span>
                                        <span>${summary.amount.toLocaleString()}</span>
                                    </div>
                                    <div className="flex justify-between text-foreground/60">
                                        <span>IVA (0%)</span>
                                        <span>$0</span>
                                    </div>
                                    <div className="pt-4 border-t border-glass-border flex justify-between items-center">
                                        <span className="font-bold text-lg text-foreground">Total</span>
                                        <span className="font-extrabold text-2xl text-primary">${summary.amount.toLocaleString()}</span>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <p className="text-[10px] text-center text-foreground/40 uppercase font-bold tracking-widest leading-relaxed">
                                        Al hacer clic, serás redirigido a Wompi para completar tu pago de forma segura.
                                    </p>

                                    <Button
                                        className="w-full h-14 text-lg font-bold rounded-2xl group shadow-lg shadow-primary/20"
                                        onClick={handlePayment}
                                        disabled={isProcessing}
                                        isLoading={isProcessing}
                                    >
                                        {isProcessing ? "Procesando..." : (
                                            <>
                                                Pagar ahora
                                                <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                                            </>
                                        )}
                                    </Button>

                                    <div className="flex items-center justify-center gap-2 text-xs text-foreground/40">
                                        <Lock className="w-3 h-3" />
                                        Pago encriptado SSL de 256 bits
                                    </div>
                                </div>
                            </motion.div>

                            {/* Payment Logos Mockup */}
                            <div className="flex flex-wrap justify-between items-center px-4 opacity-40 grayscale">
                                <span className="font-black text-xs">VISA</span>
                                <span className="font-black text-xs">MASTERCARD</span>
                                <span className="font-black text-xs">PSE</span>
                                <span className="font-black text-xs">Wompi</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Wompi hosted checkout form */}
            {checkoutData && (
                <form
                    ref={checkoutFormRef}
                    method="GET"
                    action="https://checkout.wompi.co/p/"
                    className="hidden"
                >
                    <input name="public-key" type="hidden" value={checkoutData.publicKey} />
                    <input name="currency" type="hidden" value={checkoutData.currency} />
                    <input name="amount-in-cents" type="hidden" value={checkoutData.amountInCents} />
                    <input name="reference" type="hidden" value={checkoutData.reference} />
                    <input name="signature:integrity" type="hidden" value={checkoutData.integritySignature} />
                    <input name="redirect-url" type="hidden" value={checkoutData.redirectUrl} />
                </form>
            )}

            <Footer />
        </main>
    );
}

function ArrowRight(props: SVGProps<SVGSVGElement>) {
    return (
        <svg
            {...props}
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <path d="M5 12h14" />
            <path d="m12 5 7 7-7 7" />
        </svg>
    )
}
