"use client";

import { useEffect, useRef, useState } from "react";
import DailyIframe, { DailyCall } from "@daily-co/daily-js";
import { motion } from "framer-motion";
import {
    ShieldCheck,
    LogOut,
    RefreshCw,
    AlertTriangle,
    CheckCircle2,
    ArrowLeft,
    Clock,
    Lock,
    UserCheck,
    Star
} from "lucide-react";
import { Button } from "@/components/Button";
import { ReviewModal } from "@/components/reviews/ReviewModal";
import { appointmentService, JoinAppointmentSessionResponse } from "@/services/appointment.service";
import { AppointmentReviewEligibility, PublicReview, reviewService } from "@/services/review.service";
import { parseApiDate } from "@/lib/utils";
import { format } from "date-fns";
import { es } from "date-fns/locale";

interface DailyCallFrameProps {
    session: JoinAppointmentSessionResponse;
    onExit: () => void;
    onRetry: () => void;
}

type CallState = "connecting" | "joined" | "left" | "error";

let dailyFrameLifecycle = Promise.resolve();

export function DailyCallFrame({ session, onExit, onRetry }: DailyCallFrameProps) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const callFrameRef = useRef<DailyCall | null>(null);
    const autoCompleteRequestedRef = useRef(false);
    const [callState, setCallState] = useState<CallState>("connecting");
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [reviewEligibility, setReviewEligibility] = useState<AppointmentReviewEligibility | null>(null);
    const [isCheckingReview, setIsCheckingReview] = useState(false);
    const [showReviewModal, setShowReviewModal] = useState(false);
    const [selectedQuickRating, setSelectedQuickRating] = useState<number>(0);
    const [submittedReview, setSubmittedReview] = useState<PublicReview | null>(null);

    useEffect(() => {
        if (!containerRef.current) return;

        let isMounted = true;

        const handleJoined = () => {
            if (!isMounted) return;
            setCallState("joined");

            if (session.isOwner && !autoCompleteRequestedRef.current) {
                autoCompleteRequestedRef.current = true;
                void appointmentService.markAsCompleted(session.appointmentId).catch((err) => {
                    console.error("Failed to mark appointment as completed after joining.", err);
                    autoCompleteRequestedRef.current = false;
                });
            }
        };

        const handleLeft = () => {
            if (!isMounted) return;
            setCallState("left");
        };

        const handleError = (event: { errorMsg?: string; error?: { msg?: string } }) => {
            if (!isMounted) return;
            const detail = event?.errorMsg || event?.error?.msg || "No se pudo conectar con la sala de videollamada.";
            setErrorMessage(detail);
            setCallState("error");
        };

        const createCallFrame = async () => {
            if (!isMounted || !containerRef.current) return;

            try {
                const existingFrame = DailyIframe.getCallInstance();
                if (existingFrame) {
                    await existingFrame.destroy();
                }

                if (!isMounted || !containerRef.current) return;

                const callFrame = DailyIframe.createFrame(containerRef.current, {
                    showLeaveButton: true,
                    showFullscreenButton: true,
                    iframeStyle: {
                        width: "100%",
                        height: "100%",
                        border: "0",
                        borderRadius: "1.5rem",
                    },
                });

                callFrameRef.current = callFrame;
                callFrame.on("joined-meeting", handleJoined);
                callFrame.on("left-meeting", handleLeft);
                callFrame.on("error", handleError);

                await callFrame.join({
                    url: session.roomUrl,
                    ...(session.isOwner ? { token: session.token } : {}),
                    userName: session.participantDisplayName,
                    lang: "es",
                });
                handleJoined();
            } catch (err: unknown) {
                if (!isMounted) return;
                const msg = err instanceof Error
                    ? err.message
                    : "No se pudo ingresar a la sala de videollamada.";
                setErrorMessage(msg);
                setCallState("error");
            }
        };

        dailyFrameLifecycle = dailyFrameLifecycle.then(createCallFrame, createCallFrame);

        return () => {
            isMounted = false;
            const destroyCallFrame = async () => {
                const callFrame = callFrameRef.current;
                if (!callFrame) return;

                callFrame.off("joined-meeting", handleJoined);
                callFrame.off("left-meeting", handleLeft);
                callFrame.off("error", handleError);
                callFrameRef.current = null;

                try {
                    await callFrame.destroy();
                } catch (err) {
                    console.error("Failed to destroy Daily call frame.", err);
                }
            };

            dailyFrameLifecycle = dailyFrameLifecycle.then(destroyCallFrame, destroyCallFrame);
        };
    }, [session.roomUrl, session.token, session.isOwner, session.appointmentId, session.participantDisplayName]);

    const handleLeaveCall = async () => {
        try {
            if (callFrameRef.current) {
                await callFrameRef.current.leave();
            }
        } catch {
            // Fall back to direct navigation
        }
        onExit();
    };

    useEffect(() => {
        if (callState !== "left" || session.isOwner) return;

        let isActive = true;
        const checkEligibility = async () => {
            try {
                setIsCheckingReview(true);
                const eligibility = await reviewService.getAppointmentEligibility(session.appointmentId);
                if (isActive) {
                    setReviewEligibility(eligibility);
                    if (eligibility?.existingReview) {
                        setSubmittedReview(eligibility.existingReview);
                    }
                }
            } catch (err) {
                console.error("No se pudo verificar elegibilidad para reseña:", err);
            } finally {
                if (isActive) {
                    setIsCheckingReview(false);
                }
            }
        };

        void checkEligibility();
        return () => {
            isActive = false;
        };
    }, [callState, session.isOwner, session.appointmentId]);

    const scheduledDate = parseApiDate(session.scheduledTime);

    return (
        <div className="h-dvh overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white flex flex-col">
            {/* Calm clinical top bar */}
            <header className="px-4 md:px-8 py-4 border-b border-white/10 bg-white/[0.03] backdrop-blur-xl">
                <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-400/20 flex items-center justify-center shrink-0">
                            <ShieldCheck className="w-5 h-5 text-emerald-400" />
                        </div>
                        <div>
                            <div className="flex flex-wrap items-center gap-2">
                                <h1 className="text-base md:text-lg font-bold tracking-tight text-white">
                                    {session.therapyName || "Sesión de Psicología"}
                                </h1>
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/20">
                                    <Lock className="w-3 h-3" />
                                    Sala privada
                                </span>
                                {session.isOwner && (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-400/20">
                                        <UserCheck className="w-3 h-3" />
                                        Anfitrión · Sala de espera activa
                                    </span>
                                )}
                            </div>
                            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300/80 mt-0.5">
                                <span>Con {session.counterpartName}</span>
                                <span className="text-slate-600">•</span>
                                <span className="inline-flex items-center gap-1">
                                    <Clock className="w-3.5 h-3.5" />
                                    {format(scheduledDate, "dd MMM, hh:mm a", { locale: es })} ({session.durationMinutes} min)
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={handleLeaveCall}
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 border border-rose-400/20 text-sm font-semibold transition-colors cursor-pointer"
                        >
                            <LogOut className="w-4 h-4" />
                            Salir de la sesión
                        </button>
                    </div>
                </div>
            </header>

            {/* Main embedded call stage */}
            <main className="flex-1 min-h-0 p-2 md:p-4 flex flex-col">
                <div className="relative w-full flex-1 min-h-0 rounded-2xl md:rounded-3xl overflow-hidden bg-slate-900/90 border border-white/10 shadow-2xl">
                    {/* Daily Prebuilt mount container */}
                    <div
                        ref={containerRef}
                        className={`absolute inset-0 w-full h-full transition-opacity duration-300 ${
                            callState === "left" || callState === "error" ? "opacity-0 pointer-events-none" : "opacity-100"
                        }`}
                    />

                    {/* Keep the call visible and interactive while Daily connects. */}
                    {callState === "connecting" && (
                        <div
                            role="status"
                            aria-live="polite"
                            className="pointer-events-none absolute top-4 left-1/2 z-10 flex max-w-[90%] -translate-x-1/2 items-center gap-3 rounded-xl border border-white/10 bg-slate-950/85 px-4 py-3 text-sm text-slate-200 shadow-xl"
                        >
                            <div className="h-4 w-4 shrink-0 rounded-full border-2 border-white/25 border-t-white animate-spin" />
                            <span>
                                {session.isOwner
                                    ? "Conectando tu cámara y micrófono como profesional anfitrión..."
                                    : "Esperando a que el profesional te admita en la sala..."}
                            </span>
                        </div>
                    )}

                    {/* Error overlay */}
                    {callState === "error" && (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.98 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="absolute inset-0 bg-slate-950/95 flex flex-col items-center justify-center text-center p-8 z-20"
                        >
                            <div className="w-16 h-16 rounded-3xl bg-amber-500/15 border border-amber-400/20 flex items-center justify-center mb-6">
                                <AlertTriangle className="w-8 h-8 text-amber-400" />
                            </div>
                            <h2 className="text-2xl font-bold text-white mb-2">
                                No pudimos conectar la videollamada
                            </h2>
                            <p className="text-sm text-slate-300 max-w-md mb-8">
                                {errorMessage || "Verifica que tu navegador tenga permisos de cámara y micrófono, o intenta reconectarte."}
                            </p>
                            <div className="flex flex-wrap items-center justify-center gap-3">
                                <Button
                                    variant="primary"
                                    onClick={onRetry}
                                    className="rounded-xl px-6 h-11"
                                >
                                    <RefreshCw className="w-4 h-4 mr-2" />
                                    Reintentar conexión
                                </Button>
                                <button
                                    type="button"
                                    onClick={onExit}
                                    className="inline-flex items-center gap-2 px-5 h-11 rounded-xl bg-white/10 hover:bg-white/15 text-white text-sm font-semibold transition-colors cursor-pointer"
                                >
                                    <ArrowLeft className="w-4 h-4" />
                                    Volver a mis citas
                                </button>
                            </div>
                        </motion.div>
                    )}

                    {/* Post-call overlay */}
                    {callState === "left" && (
                        <motion.div
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="absolute inset-0 bg-slate-950/95 flex flex-col items-center justify-center text-center p-8 z-20"
                        >
                            <div className="w-16 h-16 rounded-3xl bg-emerald-500/15 border border-emerald-400/20 flex items-center justify-center mb-6">
                                <CheckCircle2 className="w-8 h-8 text-emerald-400" />
                            </div>
                            <h2 className="text-2xl font-bold text-white mb-2">
                                Has salido de la sesión
                            </h2>
                            <p className="text-sm text-slate-300 max-w-md mb-6">
                                Tu videollamada en TelePsy ha finalizado. Si saliste por error y la sesión sigue vigente, puedes volver a ingresar.
                            </p>

                            {/* Post-call rating invitation (Patients only) */}
                            {!session.isOwner && !isCheckingReview && (
                                submittedReview ? (
                                    <div className="w-full max-w-md mb-8 rounded-2xl bg-emerald-500/10 border border-emerald-400/25 p-5 text-center space-y-2">
                                        <div className="flex items-center justify-center gap-1 text-amber-400">
                                            {[1, 2, 3, 4, 5].map((star) => (
                                                <Star
                                                    key={star}
                                                    className={`w-5 h-5 ${
                                                        star <= submittedReview.rating ? "fill-current" : "text-white/20"
                                                    }`}
                                                />
                                            ))}
                                        </div>
                                        <p className="text-sm font-bold text-emerald-200">
                                            ¡Gracias por calificar tu consulta!
                                        </p>
                                        <p className="text-xs text-slate-300/80">
                                            Tu opinión ayuda a otros pacientes a elegir el acompañamiento adecuado.
                                        </p>
                                    </div>
                                ) : reviewEligibility?.canReview ? (
                                    <div className="w-full max-w-md mb-8 rounded-2xl bg-white/[0.06] border border-white/15 p-5 text-center space-y-4">
                                        <div>
                                            <p className="text-sm font-bold text-white">
                                                ¿Cómo fue tu consulta con {session.counterpartName}?
                                            </p>
                                            <p className="text-xs text-slate-300/80 mt-1">
                                                Toca una estrella para dejar tu calificación (puedes publicarla de forma anónima).
                                            </p>
                                        </div>
                                        <div className="flex items-center justify-center gap-2">
                                            {[1, 2, 3, 4, 5].map((star) => (
                                                <button
                                                    key={star}
                                                    type="button"
                                                    onClick={() => {
                                                        setSelectedQuickRating(star);
                                                        setShowReviewModal(true);
                                                    }}
                                                    aria-label={`Calificar con ${star} ${star === 1 ? "estrella" : "estrellas"}`}
                                                    className="p-1.5 rounded-xl hover:bg-white/10 transition-transform hover:scale-110 cursor-pointer"
                                                >
                                                    <Star className="w-7 h-7 text-amber-400/80 hover:text-amber-400 hover:fill-amber-400 transition-colors" />
                                                </button>
                                            ))}
                                        </div>
                                        <Button
                                            type="button"
                                            variant="primary"
                                            onClick={() => {
                                                setSelectedQuickRating(0);
                                                setShowReviewModal(true);
                                            }}
                                            className="w-full rounded-xl h-10 text-sm"
                                        >
                                            <Star className="w-4 h-4 mr-2" />
                                            Calificar mi consulta
                                        </Button>
                                    </div>
                                ) : null
                            )}

                            <div className="flex flex-wrap items-center justify-center gap-3">
                                <Button
                                    variant="primary"
                                    onClick={onExit}
                                    className="rounded-xl px-6 h-11"
                                >
                                    <ArrowLeft className="w-4 h-4 mr-2" />
                                    Volver a mis citas
                                </Button>
                                <button
                                    type="button"
                                    onClick={onRetry}
                                    className="inline-flex items-center gap-2 px-5 h-11 rounded-xl bg-white/10 hover:bg-white/15 text-white text-sm font-semibold transition-colors cursor-pointer"
                                >
                                    <RefreshCw className="w-4 h-4" />
                                    Volver a entrar
                                </button>
                            </div>
                        </motion.div>
                    )}
                </div>
            </main>

            {!session.isOwner && (
                <ReviewModal
                    isOpen={showReviewModal}
                    onClose={() => setShowReviewModal(false)}
                    appointmentId={session.appointmentId}
                    psychologistName={session.counterpartName}
                    therapyName={session.therapyName}
                    initialRating={selectedQuickRating}
                    onSuccess={(created) => {
                        setSubmittedReview(created);
                        setReviewEligibility((prev) =>
                            prev ? { ...prev, canReview: false, hasReview: true, existingReview: created } : prev
                        );
                    }}
                />
            )}
        </div>
    );
}

