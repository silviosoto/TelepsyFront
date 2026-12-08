"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, RefreshCw, ShieldCheck } from "lucide-react";
import {
    appointmentService,
    JoinAppointmentSessionResponse
} from "@/services/appointment.service";
import { DailyCallFrame } from "@/components/video/DailyCallFrame";
import { Button } from "@/components/Button";

export default function SessionRoomPage() {
    const params = useParams<{ appointmentId: string }>();
    const router = useRouter();
    const appointmentId = Number(params?.appointmentId);

    const [session, setSession] = useState<JoinAppointmentSessionResponse | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const getReturnRoute = useCallback(() => {
        if (typeof window !== "undefined") {
            try {
                const rawUser = localStorage.getItem("user");
                if (rawUser) {
                    const parsed = JSON.parse(rawUser);
                    const role = String(parsed?.role ?? "").toLowerCase();
                    if (role === "psychologist") {
                        return "/dashboard/psychologist/appointments";
                    }
                    if (role === "patient") {
                        return "/dashboard/patient/appointments";
                    }
                }
            } catch {
                // Fall back to session.isOwner
            }
        }

        return session?.isOwner
            ? "/dashboard/psychologist/appointments"
            : "/dashboard/patient/appointments";
    }, [session?.isOwner]);

    const loadSession = useCallback(async () => {
        if (!Number.isInteger(appointmentId) || appointmentId <= 0) {
            setError("El identificador de la cita no es válido.");
            setIsLoading(false);
            return;
        }

        if (typeof window !== "undefined") {
            const token = localStorage.getItem("token");
            if (!token) {
                router.replace("/login");
                return;
            }
        }

        try {
            setIsLoading(true);
            setError(null);
            const data = await appointmentService.joinAppointment(appointmentId);
            if (!data?.roomUrl || (data.isOwner && !data.token)) {
                setError("No se pudieron obtener las credenciales de acceso para la sala de videollamada.");
                return;
            }
            setSession(data);
        } catch (err: unknown) {
            const message = err instanceof Error
                ? err.message
                : "No se pudo ingresar a la sala de videollamada.";
            setError(message);
        } finally {
            setIsLoading(false);
        }
    }, [appointmentId, router]);

    useEffect(() => {
        loadSession();
    }, [loadSession]);

    if (isLoading) {
        return (
            <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6 text-center">
                <div className="w-16 h-16 rounded-3xl bg-emerald-500/15 border border-emerald-400/20 flex items-center justify-center mb-6">
                    <ShieldCheck className="w-8 h-8 text-emerald-400 animate-pulse" />
                </div>
                <h1 className="text-2xl font-bold mb-2">Verificando acceso a tu sesión</h1>
                <p className="text-sm text-slate-300 max-w-md">
                    Estamos validando tus credenciales y preparando tu sala privada en TelePsy.
                </p>
            </div>
        );
    }

    if (error || !session) {
        return (
            <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6 text-center">
                <div className="max-w-md w-full bg-white/[0.04] border border-white/10 rounded-3xl p-8 backdrop-blur-xl shadow-2xl">
                    <div className="w-14 h-14 rounded-2xl bg-rose-500/15 border border-rose-400/20 flex items-center justify-center mx-auto mb-5">
                        <AlertCircle className="w-7 h-7 text-rose-400" />
                    </div>
                    <h1 className="text-xl font-bold mb-2">No se pudo acceder a la sesión</h1>
                    <p className="text-sm text-slate-300 mb-8">
                        {error || "La sala no está disponible en este momento."}
                    </p>
                    <div className="flex flex-col sm:flex-row gap-3 justify-center">
                        <Button
                            variant="primary"
                            onClick={loadSession}
                            className="rounded-xl px-5 h-11"
                        >
                            <RefreshCw className="w-4 h-4 mr-2" />
                            Reintentar
                        </Button>
                        <button
                            type="button"
                            onClick={() => router.push(getReturnRoute())}
                            className="inline-flex items-center justify-center gap-2 px-5 h-11 rounded-xl bg-white/10 hover:bg-white/15 text-white text-sm font-semibold transition-colors cursor-pointer"
                        >
                            <ArrowLeft className="w-4 h-4" />
                            Volver a mis citas
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <DailyCallFrame
            key={session.token}
            session={session}
            onExit={() => router.push(getReturnRoute())}
            onRetry={loadSession}
        />
    );
}

