"use client";

import Link from "next/link";
import {
    ArrowLeft,
    Calendar,
    Clock,
    Landmark,
    Layers,
    Package,
    Percent,
    Receipt,
    User,
    UserCheck,
    Wallet,
} from "lucide-react";
import { PsychologistPayoutDetail } from "@/services/invoice.service";
import { parseApiDate } from "@/lib/utils";
import { PayoutStatusBadge } from "./PayoutStatusBadge";

interface PayoutDetailViewProps {
    payout: PsychologistPayoutDetail;
}

const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("es-CO", {
        style: "currency",
        currency: "COP",
        maximumFractionDigits: 0,
    }).format(amount || 0);

const formatDateTime = (dateString?: string | null) => {
    if (!dateString) return "Sin fecha registrada";
    return parseApiDate(dateString).toLocaleString("es-CO", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
    });
};

const formatSessionDate = (dateString?: string | null) => {
    if (!dateString) return "Fecha no disponible";
    return parseApiDate(dateString).toLocaleDateString("es-CO", {
        weekday: "short",
        year: "numeric",
        month: "short",
        day: "numeric",
    });
};

const formatSessionTime = (dateString?: string | null) => {
    if (!dateString) return "--:--";
    return parseApiDate(dateString).toLocaleTimeString("es-CO", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
    });
};

export function PayoutDetailView({ payout }: PayoutDetailViewProps) {
    return (
        <div className="space-y-6 animate-in fade-in duration-500 pb-12">
            {/* Back Link & Header */}
            <div className="bg-white/80 backdrop-blur-md p-6 rounded-3xl border border-glass-border shadow-sm space-y-4">
                <Link
                    href="/dashboard/psychologist/payouts"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
                >
                    <ArrowLeft className="w-4 h-4" />
                    Volver a Mis Liquidaciones
                </Link>

                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <div className="flex flex-wrap items-center gap-3">
                            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 flex items-center gap-2.5">
                                <Receipt className="w-7 h-7 text-primary shrink-0" />
                                Liquidación {payout.invoiceNumber}
                            </h1>
                            <PayoutStatusBadge status={payout.status} />
                        </div>
                        <p className="text-sm text-gray-500 mt-1.5">
                            Emitida el {formatDateTime(payout.issueDate)}
                        </p>
                    </div>

                    <div className="bg-primary/5 border border-primary/20 rounded-2xl px-5 py-3 text-left md:text-right">
                        <p className="text-xs font-bold uppercase tracking-wider text-primary/70">
                            Total Neto Liquidado
                        </p>
                        <p className="text-2xl sm:text-3xl font-black text-primary">
                            {formatCurrency(payout.netAmount)}
                        </p>
                    </div>
                </div>
            </div>

            {/* Metadata + Financial Charges Summary */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Audit & General Metadata */}
                <section className="lg:col-span-7 bg-white rounded-3xl border border-glass-border shadow-sm p-6 space-y-5">
                    <h2 className="text-base font-bold text-gray-900 border-b border-gray-100 pb-3">
                        Información de la Liquidación
                    </h2>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="p-4 rounded-2xl bg-secondary/5 border border-glass-border/60 space-y-1">
                            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-500">
                                <UserCheck className="w-4 h-4 text-primary" />
                                Realizada por
                            </div>
                            <p className="text-sm font-bold text-gray-900">
                                {payout.processedByName || "Administración TelePsy"}
                            </p>
                            {payout.processedByEmail && (
                                <p className="text-xs text-gray-500 break-all">
                                    {payout.processedByEmail}
                                </p>
                            )}
                        </div>

                        <div className="p-4 rounded-2xl bg-secondary/5 border border-glass-border/60 space-y-1">
                            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-500">
                                <Calendar className="w-4 h-4 text-primary" />
                                Fecha y hora de liquidación
                            </div>
                            <p className="text-sm font-bold text-gray-900">
                                {formatDateTime(payout.issueDate)}
                            </p>
                            <p className="text-xs text-gray-500">
                                Comprobante #{payout.id}
                            </p>
                        </div>

                        <div className="p-4 rounded-2xl bg-secondary/5 border border-glass-border/60 space-y-1">
                            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-500">
                                <Landmark className="w-4 h-4 text-primary" />
                                Cuenta de pago
                            </div>
                            <p className="text-sm font-bold text-gray-900 break-words">
                                {payout.paymentAccount || "Cuenta registrada en perfil"}
                            </p>
                        </div>

                        <div className="p-4 rounded-2xl bg-secondary/5 border border-glass-border/60 space-y-1">
                            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-500">
                                <Layers className="w-4 h-4 text-primary" />
                                Sesiones liquidadas
                            </div>
                            <p className="text-sm font-bold text-gray-900">
                                {payout.sessionCount}{" "}
                                {payout.sessionCount === 1 ? "sesión" : "sesiones"}
                            </p>
                            <p className="text-xs text-gray-500">
                                {payout.packageSessionCount} en paquete · {payout.individualSessionCount}{" "}
                                {payout.individualSessionCount === 1 ? "individual" : "individuales"}
                            </p>
                        </div>
                    </div>
                </section>

                {/* Charges & Financial Summary */}
                <section className="lg:col-span-5 bg-white rounded-3xl border border-glass-border shadow-sm p-6 flex flex-col justify-between space-y-4">
                    <div className="space-y-4">
                        <h2 className="text-base font-bold text-gray-900 border-b border-gray-100 pb-3 flex items-center gap-2">
                            <Wallet className="w-4 h-4 text-primary" />
                            Resumen Financiero y Cargos
                        </h2>

                        <div className="space-y-2.5 text-sm">
                            {payout.totalPackageDiscount > 0 && (
                                <>
                                    <div className="flex items-center justify-between text-gray-600">
                                        <span>Tarifa base de sesiones</span>
                                        <span className="font-medium">
                                            {formatCurrency(payout.baseGrossAmount)}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between text-purple-700">
                                        <span>Descuento aplicado por paquetes</span>
                                        <span className="font-medium">
                                            -{formatCurrency(payout.totalPackageDiscount)}
                                        </span>
                                    </div>
                                </>
                            )}

                            <div className="flex items-center justify-between text-gray-900 font-semibold pt-1">
                                <span>Subtotal sesiones pagadas</span>
                                <span>{formatCurrency(payout.grossAmount)}</span>
                            </div>

                            <div className="border-t border-dashed border-gray-200 pt-3 space-y-2">
                                <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
                                    Cargos y comisiones asociadas
                                </p>
                                {payout.chargesSummary.length > 0 ? (
                                    payout.chargesSummary.map((charge, idx) => (
                                        <div
                                            key={`${charge.code}-${idx}`}
                                            className="flex items-center justify-between text-amber-700"
                                        >
                                            <span className="flex items-center gap-1.5">
                                                <Percent className="w-3.5 h-3.5 shrink-0" />
                                                {charge.name}
                                                {charge.percentage != null && charge.percentage > 0 && (
                                                    <span className="text-xs text-amber-600/80 font-semibold">
                                                        ({charge.percentage}%)
                                                    </span>
                                                )}
                                            </span>
                                            <span className="font-semibold">
                                                -{formatCurrency(charge.amount)}
                                            </span>
                                        </div>
                                    ))
                                ) : (
                                    <div className="flex items-center justify-between text-amber-700">
                                        <span>Comisión de plataforma</span>
                                        <span className="font-semibold">
                                            -{formatCurrency(payout.totalCommission)}
                                        </span>
                                    </div>
                                )}

                                <div className="flex items-center justify-between text-xs font-bold text-amber-800 bg-amber-50 rounded-xl px-3 py-2">
                                    <span>Total cargos descontados</span>
                                    <span>-{formatCurrency(payout.totalCharges)}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="border-t border-gray-200 pt-4 flex items-center justify-between">
                        <span className="text-sm font-bold text-gray-900">Neto a recibir</span>
                        <span className="text-xl font-black text-primary">
                            {formatCurrency(payout.netAmount)}
                        </span>
                    </div>
                </section>
            </div>

            {/* Per-Session Breakdown */}
            <section className="bg-white rounded-3xl border border-glass-border shadow-sm overflow-hidden">
                <div className="p-6 border-b border-glass-border flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                        <h2 className="text-lg font-bold text-gray-900">
                            Detalle de Sesiones Pagadas
                        </h2>
                        <p className="text-xs text-gray-500 mt-0.5">
                            Desglose por sesión con paciente, fecha y hora, modalidad (paquete o individual), costo y cargos asociados.
                        </p>
                    </div>
                    <span className="text-xs font-bold px-3 py-1 rounded-full bg-secondary/10 text-gray-700 w-fit">
                        {payout.items.length} {payout.items.length === 1 ? "sesión" : "sesiones"}
                    </span>
                </div>

                {payout.items.length === 0 ? (
                    <div className="p-12 text-center text-gray-500">
                        Esta liquidación no tiene sesiones detalladas registradas.
                    </div>
                ) : (
                    <>
                        {/* Desktop Table */}
                        <div className="hidden lg:block overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-gray-50/70 border-b border-gray-100 text-xs font-bold text-gray-500 uppercase tracking-wider">
                                        <th className="px-5 py-4">Fecha y Hora</th>
                                        <th className="px-5 py-4">Paciente / Servicio</th>
                                        <th className="px-5 py-4">Modalidad</th>
                                        <th className="px-5 py-4 text-right">Costo Sesión</th>
                                        <th className="px-5 py-4 text-right">Cargos / Comisiones</th>
                                        <th className="px-5 py-4 text-right">Neto Pagado</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {payout.items.map((item) => (
                                        <tr key={item.detailId} className="hover:bg-gray-50/50 transition-colors">
                                            <td className="px-5 py-4 align-top whitespace-nowrap">
                                                <div className="text-sm font-semibold text-gray-900">
                                                    {formatSessionDate(item.sessionDateTime)}
                                                </div>
                                                <div className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                                                    <Clock className="w-3.5 h-3.5 text-gray-400" />
                                                    {formatSessionTime(item.sessionDateTime)}
                                                    <span>· {item.durationMinutes} min</span>
                                                </div>
                                                {item.appointmentId && (
                                                    <div className="text-[11px] text-gray-400 mt-1">
                                                        Cita #{item.appointmentId}
                                                    </div>
                                                )}
                                            </td>

                                            <td className="px-5 py-4 align-top">
                                                <div className="flex items-start gap-2.5">
                                                    <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
                                                        <User className="w-4 h-4" />
                                                    </div>
                                                    <div>
                                                        <div className="text-sm font-bold text-gray-900">
                                                            {item.patientName}
                                                        </div>
                                                        {item.patientDocument && (
                                                            <div className="text-xs text-gray-400">
                                                                {item.patientDocument}
                                                            </div>
                                                        )}
                                                        <span className="inline-block mt-1 text-xs font-medium px-2.5 py-0.5 bg-secondary/10 text-primary rounded-full border border-secondary/20">
                                                            {item.therapyName}
                                                        </span>
                                                    </div>
                                                </div>
                                            </td>

                                            <td className="px-5 py-4 align-top">
                                                {item.isPackage ? (
                                                    <div className="space-y-1">
                                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200">
                                                            <Package className="w-3.5 h-3.5" />
                                                            Paquete
                                                            {item.packageTotalSessions ? ` (${item.packageTotalSessions} ses.)` : ""}
                                                        </span>
                                                        {item.packageDiscountPercentage != null && item.packageDiscountPercentage > 0 && (
                                                            <div className="text-[11px] text-purple-600 font-medium">
                                                                Descuento paquete: {item.packageDiscountPercentage}%
                                                            </div>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700 border border-gray-200">
                                                        Sesión individual
                                                    </span>
                                                )}
                                            </td>

                                            <td className="px-5 py-4 align-top text-right whitespace-nowrap">
                                                <div className="text-sm font-bold text-gray-900">
                                                    {formatCurrency(item.sessionPrice)}
                                                </div>
                                                {item.packageDiscountAmount > 0 && (
                                                    <div className="text-[11px] text-gray-400 space-y-0.5 mt-0.5">
                                                        <div className="line-through">
                                                            Base: {formatCurrency(item.baseSessionPrice)}
                                                        </div>
                                                        <div className="text-purple-600 font-medium">
                                                            Dto: -{formatCurrency(item.packageDiscountAmount)}
                                                        </div>
                                                    </div>
                                                )}
                                            </td>

                                            <td className="px-5 py-4 align-top text-right">
                                                <div className="space-y-1">
                                                    {item.charges.map((charge, idx) => (
                                                        <div
                                                            key={`${item.detailId}-${charge.code}-${idx}`}
                                                            className="text-xs text-amber-700"
                                                        >
                                                            <span className="text-gray-500 mr-1">
                                                                {charge.name}
                                                                {charge.percentage != null && charge.percentage > 0
                                                                    ? ` (${charge.percentage}%)`
                                                                    : ""}
                                                                :
                                                            </span>
                                                            <span className="font-semibold">
                                                                -{formatCurrency(charge.amount)}
                                                            </span>
                                                        </div>
                                                    ))}
                                                    {item.charges.length > 1 && (
                                                        <div className="text-xs font-bold text-amber-800 border-t border-amber-100 pt-1">
                                                            Total cargos: -{formatCurrency(item.totalCharges)}
                                                        </div>
                                                    )}
                                                </div>
                                            </td>

                                            <td className="px-5 py-4 align-top text-right whitespace-nowrap">
                                                <span className="text-sm font-black text-primary">
                                                    {formatCurrency(item.netAmount)}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                                <tfoot>
                                    <tr className="bg-secondary/5 border-t-2 border-gray-200 font-bold text-sm">
                                        <td colSpan={3} className="px-5 py-4 text-gray-700">
                                            Totales de la liquidación ({payout.sessionCount}{" "}
                                            {payout.sessionCount === 1 ? "sesión" : "sesiones"})
                                        </td>
                                        <td className="px-5 py-4 text-right text-gray-900">
                                            {formatCurrency(payout.grossAmount)}
                                        </td>
                                        <td className="px-5 py-4 text-right text-amber-700">
                                            -{formatCurrency(payout.totalCharges)}
                                        </td>
                                        <td className="px-5 py-4 text-right text-primary text-base font-black">
                                            {formatCurrency(payout.netAmount)}
                                        </td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>

                        {/* Mobile / Tablet Card Breakdown */}
                        <div className="lg:hidden divide-y divide-gray-100">
                            {payout.items.map((item) => (
                                <div key={item.detailId} className="p-5 space-y-3">
                                    <div className="flex items-start justify-between gap-3">
                                        <div>
                                            <p className="font-bold text-gray-900">{item.patientName}</p>
                                            <p className="text-xs text-primary font-medium">{item.therapyName}</p>
                                        </div>
                                        {item.isPackage ? (
                                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200 shrink-0">
                                                <Package className="w-3.5 h-3.5" />
                                                Paquete{item.packageTotalSessions ? ` (${item.packageTotalSessions})` : ""}
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700 shrink-0">
                                                Individual
                                            </span>
                                        )}
                                    </div>

                                    <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500">
                                        <span className="inline-flex items-center gap-1">
                                            <Calendar className="w-3.5 h-3.5" />
                                            {formatSessionDate(item.sessionDateTime)}
                                        </span>
                                        <span className="inline-flex items-center gap-1">
                                            <Clock className="w-3.5 h-3.5" />
                                            {formatSessionTime(item.sessionDateTime)} · {item.durationMinutes} min
                                        </span>
                                    </div>

                                    <div className="bg-gray-50 rounded-2xl p-3.5 space-y-1.5 text-xs">
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Costo sesión</span>
                                            <span className="font-bold text-gray-900">
                                                {formatCurrency(item.sessionPrice)}
                                            </span>
                                        </div>
                                        {item.packageDiscountAmount > 0 && (
                                            <div className="flex justify-between text-purple-700">
                                                <span>
                                                    Descuento paquete ({item.packageDiscountPercentage}%)
                                                </span>
                                                <span>-{formatCurrency(item.packageDiscountAmount)}</span>
                                            </div>
                                        )}
                                        {item.charges.map((charge, idx) => (
                                            <div key={idx} className="flex justify-between text-amber-700">
                                                <span>
                                                    {charge.name}
                                                    {charge.percentage != null && charge.percentage > 0
                                                        ? ` (${charge.percentage}%)`
                                                        : ""}
                                                </span>
                                                <span className="font-semibold">
                                                    -{formatCurrency(charge.amount)}
                                                </span>
                                            </div>
                                        ))}
                                        <div className="flex justify-between border-t border-gray-200 pt-2 text-sm font-black text-primary">
                                            <span>Neto pagado</span>
                                            <span>{formatCurrency(item.netAmount)}</span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </>
                )}
            </section>
        </div>
    );
}

