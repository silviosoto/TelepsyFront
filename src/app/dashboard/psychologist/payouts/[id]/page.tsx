"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { AlertCircle, ArrowLeft, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { invoiceService, PsychologistPayoutDetail } from "@/services/invoice.service";
import { PayoutDetailView } from "@/components/psychologist/payouts/PayoutDetailView";
import { Button } from "@/components/Button";

export default function PsychologistPayoutDetailPage() {
    const params = useParams();
    const rawId = Array.isArray(params?.id) ? params.id[0] : params?.id;
    const payoutId = Number(rawId);

    const [payout, setPayout] = useState<PsychologistPayoutDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    useEffect(() => {
        if (!payoutId || Number.isNaN(payoutId)) {
            setErrorMessage("El identificador de la liquidación no es válido.");
            setLoading(false);
            return;
        }

        let cancelled = false;

        const loadDetail = async () => {
            setLoading(true);
            setErrorMessage(null);
            try {
                const detail = await invoiceService.getMyPayoutDetail(payoutId);
                if (cancelled) return;

                if (!detail) {
                    setErrorMessage("No se encontró la liquidación solicitada.");
                } else {
                    setPayout(detail);
                }
            } catch (error: unknown) {
                if (cancelled) return;
                console.error("Error fetching payout detail:", error);
                const msg = error instanceof Error ? error.message : "No se pudo cargar el detalle de la liquidación.";
                setErrorMessage(msg);
                toast.error(msg);
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        loadDetail();
        return () => {
            cancelled = true;
        };
    }, [payoutId]);

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[55vh] gap-3 text-gray-500">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
                <p className="text-sm font-medium">Cargando detalle de liquidación...</p>
            </div>
        );
    }

    if (errorMessage || !payout) {
        return (
            <div className="bg-white rounded-3xl border border-glass-border shadow-sm p-10 text-center space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center mx-auto">
                    <AlertCircle className="w-7 h-7" />
                </div>
                <h2 className="text-xl font-bold text-gray-900">
                    No pudimos abrir esta liquidación
                </h2>
                <p className="text-sm text-gray-500 max-w-md mx-auto">
                    {errorMessage || "La liquidación no existe o no pertenece a tu cuenta."}
                </p>
                <Link href="/dashboard/psychologist/payouts" className="inline-block">
                    <Button variant="outline" className="rounded-xl">
                        <ArrowLeft className="w-4 h-4 mr-2" />
                        Volver a Mis Liquidaciones
                    </Button>
                </Link>
            </div>
        );
    }

    return <PayoutDetailView payout={payout} />;
}
