"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
    ArrowDownRight,
    Calendar,
    ChevronRight,
    DollarSign,
    Filter,
    Layers,
    Package,
    Receipt,
    RefreshCw,
    Search,
    UserCheck,
    Wallet,
} from "lucide-react";
import { toast } from "sonner";
import {
    invoiceService,
    PsychologistPayoutListResponse,
    PsychologistPayoutSummary,
} from "@/services/invoice.service";
import { Button } from "@/components/Button";
import { DataTable, DataTableColumn } from "@/components/DataTable";
import { PayoutStatusBadge } from "@/components/psychologist/payouts/PayoutStatusBadge";
import { parseApiDate } from "@/lib/utils";

const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("es-CO", {
        style: "currency",
        currency: "COP",
        maximumFractionDigits: 0,
    }).format(amount || 0);

const formatDateTime = (dateString: string) =>
    parseApiDate(dateString).toLocaleString("es-CO", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
    });

export default function PsychologistPayoutsPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState<PsychologistPayoutListResponse>({
        items: [],
        totalCount: 0,
        page: 1,
        pageSize: 10,
        totalPages: 0,
        summaryGrossAmount: 0,
        summaryTotalCharges: 0,
        summaryNetAmount: 0,
        summaryTotalSessions: 0,
    });

    const [page, setPage] = useState(1);
    const pageSize = 10;
    const [searchInput, setSearchInput] = useState("");
    const [appliedSearch, setAppliedSearch] = useState("");
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");

    const fetchPayouts = useCallback(async () => {
        setLoading(true);
        try {
            const response = await invoiceService.getMyPayouts({
                page,
                pageSize,
                startDate: startDate || undefined,
                endDate: endDate || undefined,
                search: appliedSearch || undefined,
            });
            setData(response);
        } catch (error: unknown) {
            console.error("Error loading psychologist payouts:", error);
            const message = error instanceof Error ? error.message : "No se pudieron cargar tus liquidaciones.";
            toast.error(message);
        } finally {
            setLoading(false);
        }
    }, [page, pageSize, startDate, endDate, appliedSearch]);

    useEffect(() => {
        fetchPayouts();
    }, [fetchPayouts]);

    const handleApplyFilters = (e: React.FormEvent) => {
        e.preventDefault();
        setPage(1);
        setAppliedSearch(searchInput.trim());
    };

    const handleClearFilters = () => {
        setSearchInput("");
        setAppliedSearch("");
        setStartDate("");
        setEndDate("");
        setPage(1);
    };

    const handleSelectPayout = (payoutId: number) => {
        router.push(`/dashboard/psychologist/payouts/${payoutId}`);
    };

    const columns: DataTableColumn<PsychologistPayoutSummary>[] = [
        {
            key: "invoiceNumber",
            header: "Liquidación",
            render: (payout) => (
                <button
                    type="button"
                    onClick={() => handleSelectPayout(payout.id)}
                    className="text-left group/link focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded"
                >
                    <div className="text-sm font-bold text-gray-900 group-hover/link:text-primary transition-colors">
                        {payout.invoiceNumber}
                    </div>
                    <div className="text-xs text-gray-500 mt-0.5">
                        {formatDateTime(payout.issueDate)}
                    </div>
                </button>
            ),
        },
        {
            key: "processedBy",
            header: "Liquidada por",
            render: (payout) => (
                <div className="text-sm">
                    <div className="font-semibold text-gray-900 flex items-center gap-1.5">
                        <UserCheck className="w-3.5 h-3.5 text-primary shrink-0" />
                        {payout.processedByName || "Administración TelePsy"}
                    </div>
                    {payout.processedByEmail && (
                        <div className="text-xs text-gray-400 mt-0.5">
                            {payout.processedByEmail}
                        </div>
                    )}
                </div>
            ),
        },
        {
            key: "sessions",
            header: "Sesiones",
            render: (payout) => (
                <div className="space-y-1">
                    <div className="text-sm font-bold text-gray-900">
                        {payout.sessionCount}{" "}
                        {payout.sessionCount === 1 ? "sesión" : "sesiones"}
                    </div>
                    <div className="flex flex-wrap gap-1">
                        {payout.packageSessionCount > 0 && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                                <Package className="w-3 h-3" />
                                {payout.packageSessionCount} paquete
                            </span>
                        )}
                        {payout.individualSessionCount > 0 && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                                {payout.individualSessionCount} indiv.
                            </span>
                        )}
                    </div>
                </div>
            ),
        },
        {
            key: "grossAmount",
            header: "Bruto",
            headerClassName: "text-right",
            className: "text-right whitespace-nowrap",
            render: (payout) => (
                <span className="text-sm font-medium text-gray-700">
                    {formatCurrency(payout.grossAmount)}
                </span>
            ),
        },
        {
            key: "totalCharges",
            header: "Comisiones / Cargos",
            headerClassName: "text-right",
            className: "text-right whitespace-nowrap",
            render: (payout) => (
                <span className="text-sm font-semibold text-amber-600">
                    -{formatCurrency(payout.totalCharges)}
                </span>
            ),
        },
        {
            key: "netAmount",
            header: "Neto Pagado",
            headerClassName: "text-right",
            className: "text-right whitespace-nowrap",
            render: (payout) => (
                <span className="text-sm font-black text-primary">
                    {formatCurrency(payout.netAmount)}
                </span>
            ),
        },
        {
            key: "status",
            header: "Estado",
            render: (payout) => <PayoutStatusBadge status={payout.status} />,
        },
        {
            key: "action",
            header: "Detalle",
            headerClassName: "text-right",
            className: "text-right whitespace-nowrap",
            render: (payout) => (
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleSelectPayout(payout.id)}
                    className="rounded-xl gap-1 text-xs font-semibold hover:border-primary hover:text-primary"
                >
                    Ver detalle
                    <ChevronRight className="w-4 h-4" />
                </Button>
            ),
        },
    ];

    return (
        <div className="space-y-8 animate-in fade-in duration-500 pb-12">
            {/* Header */}
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/60 backdrop-blur-md p-6 rounded-3xl border border-glass-border shadow-sm">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                        <Receipt className="w-8 h-8 text-primary" />
                        Mis Liquidaciones
                    </h1>
                    <p className="text-gray-500 mt-1">
                        Consulta los pagos realizados y selecciona cualquier liquidación para ver el detalle de sesiones, pacientes, paquetes y cargos asociados.
                    </p>
                </div>
            </header>

            {/* KPI Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                <div className="bg-white p-6 rounded-2xl border border-glass-border shadow-sm relative overflow-hidden bg-gradient-to-br from-white to-primary/5">
                    <div className="absolute top-0 right-0 p-4 opacity-5">
                        <Layers className="w-16 h-16 text-primary" />
                    </div>
                    <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                        Liquidaciones
                    </p>
                    <h3 className="text-3xl font-black text-gray-900 mt-2">
                        {data.totalCount}
                    </h3>
                    <p className="mt-3 text-xs font-medium text-gray-500">
                        {data.summaryTotalSessions}{" "}
                        {data.summaryTotalSessions === 1 ? "sesión liquidada" : "sesiones liquidadas"}
                    </p>
                </div>

                <div className="bg-white p-6 rounded-2xl border border-glass-border shadow-sm relative overflow-hidden bg-gradient-to-br from-white to-blue-500/5">
                    <div className="absolute top-0 right-0 p-4 opacity-5">
                        <DollarSign className="w-16 h-16 text-blue-600" />
                    </div>
                    <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                        Total Bruto
                    </p>
                    <h3 className="text-3xl font-black text-gray-900 mt-2">
                        {formatCurrency(data.summaryGrossAmount)}
                    </h3>
                    <p className="mt-3 text-xs font-medium text-gray-400">
                        Valor facturado de sesiones
                    </p>
                </div>

                <div className="bg-white p-6 rounded-2xl border border-glass-border shadow-sm relative overflow-hidden bg-gradient-to-br from-white to-amber-500/5">
                    <div className="absolute top-0 right-0 p-4 opacity-5">
                        <ArrowDownRight className="w-16 h-16 text-amber-600" />
                    </div>
                    <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                        Cargos y Comisiones
                    </p>
                    <h3 className="text-3xl font-black text-amber-600 mt-2">
                        -{formatCurrency(data.summaryTotalCharges)}
                    </h3>
                    <p className="mt-3 text-xs font-medium text-gray-400">
                        Comisiones y deducciones aplicadas
                    </p>
                </div>

                <div className="bg-white p-6 rounded-2xl border-2 border-primary/20 shadow-md shadow-primary/5 relative overflow-hidden bg-gradient-to-br from-white to-primary/10">
                    <div className="absolute top-0 right-0 p-4 opacity-10">
                        <Wallet className="w-16 h-16 text-primary" />
                    </div>
                    <p className="text-xs font-bold text-primary uppercase tracking-wider">
                        Total Neto Liquidado
                    </p>
                    <h3 className="text-3xl font-black text-primary mt-2">
                        {formatCurrency(data.summaryNetAmount)}
                    </h3>
                    <p className="mt-3 text-xs font-semibold text-primary/70">
                        Monto neto recibido
                    </p>
                </div>
            </div>

            {/* Filters */}
            <form
                onSubmit={handleApplyFilters}
                className="bg-white/80 backdrop-blur-sm p-6 rounded-2xl border border-glass-border shadow-sm"
            >
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                    <div className="md:col-span-5">
                        <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5 block">
                            Buscar
                        </label>
                        <div className="relative">
                            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Número de liquidación, paciente o responsable..."
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                                className="w-full pl-10 pr-4 py-2.5 bg-gray-50/70 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                            />
                        </div>
                    </div>

                    <div className="md:col-span-2">
                        <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5 block">
                            Desde
                        </label>
                        <div className="relative">
                            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                            <input
                                type="date"
                                value={startDate}
                                onChange={(e) => {
                                    setStartDate(e.target.value);
                                    setPage(1);
                                }}
                                className="w-full pl-9 pr-3 py-2.5 bg-gray-50/70 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                            />
                        </div>
                    </div>

                    <div className="md:col-span-2">
                        <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5 block">
                            Hasta
                        </label>
                        <div className="relative">
                            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                            <input
                                type="date"
                                value={endDate}
                                onChange={(e) => {
                                    setEndDate(e.target.value);
                                    setPage(1);
                                }}
                                className="w-full pl-9 pr-3 py-2.5 bg-gray-50/70 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                            />
                        </div>
                    </div>

                    <div className="md:col-span-3 flex gap-2">
                        <Button type="submit" className="flex-1 rounded-xl h-[42px]">
                            <Filter className="w-4 h-4 mr-1.5" />
                            Filtrar
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleClearFilters}
                            className="rounded-xl h-[42px] px-3"
                            title="Limpiar filtros"
                        >
                            <RefreshCw className="w-4 h-4" />
                        </Button>
                    </div>
                </div>
            </form>

            {/* Settlements Table */}
            <DataTable
                columns={columns}
                data={data.items}
                isLoading={loading}
                emptyMessage="Aún no tienes liquidaciones registradas para los filtros seleccionados."
                showPagination={data.totalCount > 0}
                page={data.page}
                pageSize={data.pageSize}
                totalCount={data.totalCount}
                onPageChange={(nextPage) => setPage(nextPage)}
            />
        </div>
    );
}
