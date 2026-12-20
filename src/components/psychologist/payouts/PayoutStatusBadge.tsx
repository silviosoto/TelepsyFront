"use client";

import { CheckCircle2, FileCheck2, XCircle } from "lucide-react";

interface PayoutStatusBadgeProps {
    status: string;
}

export function PayoutStatusBadge({ status }: PayoutStatusBadgeProps) {
    const normalized = (status || "").toLowerCase();

    if (normalized === "paid" || normalized === "1") {
        return (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Pagada
            </span>
        );
    }

    if (normalized === "cancelled" || normalized === "2") {
        return (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                <XCircle className="w-3.5 h-3.5" />
                Anulada
            </span>
        );
    }

    return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
            <FileCheck2 className="w-3.5 h-3.5" />
            Liquidada
        </span>
    );
}

