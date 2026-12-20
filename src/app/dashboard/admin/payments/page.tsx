"use client";

import { useState, useEffect } from "react";
import {
    Search,
    Calendar,
    CreditCard,
    RefreshCw,
    DollarSign,
    Download
} from "lucide-react";
import { Input } from "@/components/Input";
import { Button } from "@/components/Button";
import { DataTable, DataTableColumn } from "@/components/DataTable";
import { toast } from "sonner";
import { adminService } from "@/services/admin.service";
import { ConfirmationModal } from "@/components/ConfirmationModal";
import Link from "next/link";

interface PaymentItem {
    invoiceId: number;
    invoiceNumber: string;
    date: string;
    patientId: number;
    patientName: string;
    psychologistId: number;
    psychologistName: string;
    serviceName: string;
    totalAmount: number;
    psychologistShare: number;
    platformCommission: number;
    isPaidToPsychologist: boolean;
    patientAttended: boolean;
    psychologistAttended: boolean;
    appointmentId: number;
    psychologistPaymentAccount?: string;
}

export default function AdminPaymentsPage() {
    const [payments, setPayments] = useState<PaymentItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isProcessing, setIsProcessing] = useState<number | null>(null);
    const [selectedAppointmentIds, setSelectedAppointmentIds] = useState<number[]>([]);
    const [page, setPage] = useState(1);
    const [pageSize] = useState(10);
    const [totalCount, setTotalCount] = useState(0);

    // Modal state
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedPayout, setSelectedPayout] = useState<{ psychId: number, apptId: number } | null>(null);

    // List sources for filters
    const [psychologists, setPsychologists] = useState<{ id: number, fullName: string }[]>([]);
    const [patients, setPatients] = useState<{ id: number, fullName: string }[]>([]);

    // Filter state
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "paid">("all");
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [selectedPsychologistId, setSelectedPsychologistId] = useState<string>("all");
    const [selectedPatientId, setSelectedPatientId] = useState<string>("all");

    const fetchFiltersData = async () => {
        try {
            const [psyData, patData] = await Promise.all([
                adminService.getPsychologists(1, 1000),
                adminService.getPatients(1, 1000)
            ]);
            if (psyData?.data) setPsychologists(psyData.data);
            if (patData?.data) setPatients(patData.data);
        } catch (error) {
            console.error("Error fetching filter options:", error);
        }
    };

    const fetchPayments = async () => {
        setIsLoading(true);
        try {
            const psychId = selectedPsychologistId === "all" ? undefined : parseInt(selectedPsychologistId);
            const patientId = selectedPatientId === "all" ? undefined : parseInt(selectedPatientId);

            const data = await adminService.getPaymentManagement(
                psychId,
                patientId,
                startDate || undefined,
                endDate || undefined,
                searchTerm || undefined,
                statusFilter,
                page,
                pageSize
            );

            if (data?.data) {
                setPayments(data.data);
                setTotalCount(data.totalCount || 0);
            } else {
                setPayments([]);
                setTotalCount(0);
            }
        } catch (error) {
            console.error(error);
            toast.error("Error al cargar la gestión de pagos.");
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchFiltersData();
    }, []);

    useEffect(() => {
        setPage(1);
    }, [selectedPsychologistId, selectedPatientId, startDate, endDate, searchTerm, statusFilter]);

    useEffect(() => {
        fetchPayments();
    }, [page, selectedPsychologistId, selectedPatientId, startDate, endDate, searchTerm, statusFilter, pageSize]);

    useEffect(() => {
        setSelectedAppointmentIds(prev => prev.filter(id =>
            payments.some(p =>
                p.appointmentId === id &&
                !p.isPaidToPsychologist &&
                p.patientAttended &&
                p.psychologistAttended
            )
        ));
    }, [payments]);

    const toggleAppointmentSelection = (payment: PaymentItem) => {
        if (payment.isPaidToPsychologist) return;
        if (!payment.patientAttended || !payment.psychologistAttended) {
            toast.error("Solo se pueden liquidar sesiones con asistencia confirmada del paciente y del psicólogo.");
            return;
        }

        const alreadySelected = selectedAppointmentIds.includes(payment.appointmentId);
        const currentSelection = payments.filter(p => selectedAppointmentIds.includes(p.appointmentId));

        if (!alreadySelected) {
            if (currentSelection.length > 0 && currentSelection.some(p => p.psychologistId !== payment.psychologistId)) {
                toast.error("Solo puedes liquidar sesiones del mismo psicólogo a la vez.");
                return;
            }

            setSelectedAppointmentIds(prev => [...prev, payment.appointmentId]);
            return;
        }

        setSelectedAppointmentIds(prev => prev.filter(id => id !== payment.appointmentId));
    };

    const handleProcessPayout = (psychologistId: number, appointmentId: number) => {
        setSelectedPayout({ psychId: psychologistId, apptId: appointmentId });
        setIsModalOpen(true);
    };

    const handleBulkPayout = async () => {
        if (selectedAppointmentIds.length === 0) {
            toast.error("Selecciona al menos una sesión para liquidar.");
            return;
        }

        const selectedPayments = payments.filter(p => selectedAppointmentIds.includes(p.appointmentId));
        if (selectedPayments.length === 0) {
            toast.error("Las sesiones seleccionadas ya no están disponibles.");
            return;
        }

        const invalidPayments = selectedPayments.filter(p => !p.patientAttended || !p.psychologistAttended);
        if (invalidPayments.length > 0) {
            toast.error("Solo se pueden liquidar sesiones con asistencia confirmada del paciente y del psicólogo.");
            return;
        }

        const distinctPsychologists = new Set(selectedPayments.map(p => p.psychologistId));
        if (distinctPsychologists.size > 1) {
            toast.error("La liquidación masiva debe hacerse por un solo psicólogo.");
            return;
        }

        const psychologistId = selectedPayments[0].psychologistId;
        setIsProcessing(-1);
        setIsModalOpen(false);

        try {
            await adminService.processPayout({
                psychologistId,
                appointmentIds: selectedAppointmentIds
            });
            toast.success(`Se liquidaron ${selectedAppointmentIds.length} sesiones correctamente.`);
            setSelectedAppointmentIds([]);
            fetchPayments();
        } catch (error: any) {
            console.error(error);
            toast.error(error.message || "Error al procesar la liquidación masiva.");
        } finally {
            setIsProcessing(null);
        }
    };

    const confirmPayout = async () => {
        if (!selectedPayout) return;

        const { psychId, apptId } = selectedPayout;
        setIsProcessing(apptId);
        setIsModalOpen(false);

        try {
            await adminService.processPayout({
                psychologistId: psychId,
                appointmentIds: [apptId]
            });
            toast.success("Pago procesado exitosamente.");
            setSelectedAppointmentIds(prev => prev.filter(id => id !== apptId));
            fetchPayments();
        } catch (error: any) {
            console.error(error);
            toast.error(error.message || "Error al procesar el pago.");
        } finally {
            setIsProcessing(null);
        }
    };

    const handleExportReport = async () => {
        try {
            const psychId = selectedPsychologistId === "all" ? undefined : parseInt(selectedPsychologistId);
            const patientId = selectedPatientId === "all" ? undefined : parseInt(selectedPatientId);

            await adminService.exportPaymentReport(
                psychId,
                patientId,
                startDate || undefined,
                endDate || undefined,
                searchTerm || undefined,
                statusFilter
            );
            toast.success("Reporte Excel generado correctamente.");
        } catch (error: any) {
            console.error(error);
            toast.error(error.message || "Error al generar el reporte Excel.");
        }
    };

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('es-CO', {
            style: 'currency',
            currency: 'COP',
            minimumFractionDigits: 0
        }).format(amount);
    };

    const tableColumns: DataTableColumn<PaymentItem>[] = [
        {
            key: 'selection',
            header: (
                <input
                    type="checkbox"
                    checked={payments.filter(p => !p.isPaidToPsychologist && p.patientAttended && p.psychologistAttended).length > 0 && payments.filter(p => !p.isPaidToPsychologist && p.patientAttended && p.psychologistAttended).every(p => selectedAppointmentIds.includes(p.appointmentId))}
                    onChange={(e) => {
                        const pending = payments.filter(p => !p.isPaidToPsychologist && p.patientAttended && p.psychologistAttended);
                        if (e.target.checked) {
                            const psychologistIds = new Set(pending.map(p => p.psychologistId));
                            if (psychologistIds.size > 1) {
                                toast.error("La selección masiva debe hacerse por un solo psicólogo.");
                                return;
                            }
                            setSelectedAppointmentIds(prev => [...new Set([...prev, ...pending.map(p => p.appointmentId)])]);
                        } else {
                            setSelectedAppointmentIds(prev => prev.filter(id => !pending.some(p => p.appointmentId === id)));
                        }
                    }}
                    className="h-4 w-4 rounded border-gray-300"
                    aria-label="Seleccionar todas las sesiones visibles"
                />
            ),
            render: (payment) => (!payment.isPaidToPsychologist && payment.patientAttended && payment.psychologistAttended ? (
                <input
                    type="checkbox"
                    checked={selectedAppointmentIds.includes(payment.appointmentId)}
                    onChange={() => toggleAppointmentSelection(payment)}
                    className="h-4 w-4 rounded border-gray-300"
                    aria-label={`Seleccionar sesión ${payment.invoiceNumber}`}
                />
            ) : (
                <span className="text-[10px] text-foreground/40 italic">Sin elegibilidad</span>
            )),
            className: "w-12"
        },
        {
            key: 'date',
            header: 'Fecha',
            render: (payment) => <span className="text-sm text-foreground/70">{new Date(payment.date).toLocaleDateString('es-CO')}</span>
        },
        {
            key: 'invoice',
            header: 'Factura',
            render: (payment) => (
                <div className="text-sm">
                    <div className="font-semibold text-foreground">{payment.invoiceNumber}</div>
                    <div className="text-foreground/50">{payment.appointmentId}</div>
                </div>
            )
        },
        {
            key: 'psychologist',
            header: 'Psicólogo / Servicio',
            render: (payment) => (
                <div className="text-sm">
                    <div className="font-semibold text-foreground">{payment.psychologistName}</div>
                    <div className="text-foreground/50">{payment.serviceName}</div>
                </div>
            )
        },
        {
            key: 'patient',
            header: 'Paciente',
            render: (payment) => (
                <div className="text-sm">
                    <div className="font-semibold text-foreground">{payment.patientName}</div>
                    <div className="text-foreground/50">#{payment.patientId}</div>
                </div>
            )
        },
        {
            key: 'total',
            header: 'Total',
            render: (payment) => <div className="text-sm font-medium text-right">{formatCurrency(payment.totalAmount)}</div>,
            className: 'text-right'
        },
        {
            key: 'commission',
            header: 'Comisión',
            render: (payment) => <div className="text-sm font-medium text-right">{formatCurrency(payment.platformCommission)}</div>,
            className: 'text-right'
        },
        {
            key: 'share',
            header: 'A Pagar',
            render: (payment) => <div className="text-sm font-bold text-right text-primary">{formatCurrency(payment.psychologistShare)}</div>,
            className: 'text-right text-primary'
        },
        {
            key: 'attendance',
            header: 'Asistencia',
            render: (payment) => (
                <div className="text-xs">
                    <div className={payment.patientAttended ? "text-green-600" : "text-foreground/40"}>Pac: {payment.patientAttended ? 'Sí' : 'No'}</div>
                    <div className={payment.psychologistAttended ? "text-green-600" : "text-foreground/40"}>Psi: {payment.psychologistAttended ? 'Sí' : 'No'}</div>
                </div>
            )
        },
        {
            key: 'status',
            header: 'Estado',
            render: (payment) => (
                <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${payment.isPaidToPsychologist ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                    {payment.isPaidToPsychologist ? 'Pagado' : 'Pendiente'}
                </span>
            )
        },
        {
            key: 'action',
            header: 'Acción',
            render: (payment) => (
                payment.isPaidToPsychologist ? (
                    <span className="text-xs text-foreground/40">Finalizado</span>
                ) : (
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleProcessPayout(payment.psychologistId, payment.appointmentId)}
                        disabled={isProcessing === payment.appointmentId || !payment.patientAttended || !payment.psychologistAttended}
                        className="h-9 rounded-lg"
                    >
                        {isProcessing === payment.appointmentId ? 'Procesando...' : 'Liquidar'}
                    </Button>
                )
            )
        }
    ];

    return (
        <div className="space-y-8 pb-12">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-glass-border pb-6">
                <div>
                    <h1 className="text-3xl font-bold text-foreground mb-1">Gestión de Pagos</h1>
                    <p className="text-foreground/60">Administra los pagos de los pacientes y liquida las sesiones a los psicólogos.</p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                    <Button
                        variant="outline"
                        onClick={handleExportReport}
                        className="h-11 rounded-2xl shadow-lg border-primary/20 text-primary hover:bg-primary/5"
                    >
                        <Download className="w-4 h-4 mr-2" /> Descargar Excel
                    </Button>
                    <Link href="/dashboard/admin/payments/history">
                        <Button variant="outline" className="h-11 rounded-2xl shadow-lg border-primary/20 text-primary hover:bg-primary/5">
                            <CreditCard className="w-4 h-4 mr-2" /> Ver Historial
                        </Button>
                    </Link>
                </div>
            </div>

            {/* Filters */}
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-glass-border space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="space-y-1.5">
                        <label className="text-xs font-bold text-foreground/50 uppercase ml-1">Psicólogo</label>
                        <select
                            value={selectedPsychologistId}
                            onChange={(e) => setSelectedPsychologistId(e.target.value)}
                            className="w-full bg-secondary/5 border border-glass-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all cursor-pointer"
                        >
                            <option value="all">Todos los Psicólogos</option>
                            {psychologists.filter(p => p.fullName).map(p => (
                                <option key={p.id} value={p.id}>{p.fullName}</option>
                            ))}
                        </select>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-xs font-bold text-foreground/50 uppercase ml-1">Paciente</label>
                        <select
                            value={selectedPatientId}
                            onChange={(e) => setSelectedPatientId(e.target.value)}
                            className="w-full bg-secondary/5 border border-glass-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all cursor-pointer"
                        >
                            <option value="all">Todos los Pacientes</option>
                            {patients.filter(p => p.fullName).map(p => (
                                <option key={p.id} value={p.id}>{p.fullName}</option>
                            ))}
                        </select>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-xs font-bold text-foreground/50 uppercase ml-1">Fecha Inicio</label>
                        <div className="relative">
                            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground/30 pointer-events-none" />
                            <input
                                type="date"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                className="w-full pl-10 pr-4 py-2 bg-secondary/5 border border-glass-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-xs font-bold text-foreground/50 uppercase ml-1">Fecha Fin</label>
                        <div className="relative">
                            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground/30 pointer-events-none" />
                            <input
                                type="date"
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                                className="w-full pl-10 pr-4 py-2 bg-secondary/5 border border-glass-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                            />
                        </div>
                    </div>
                </div>

                <div className="flex flex-col md:flex-row gap-4 pt-2 border-t border-glass-border/30">
                    <div className="flex-1 relative">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground/40 z-10" />
                        <Input
                            placeholder="Filtrar resultados actuales..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-12 w-full h-11"
                        />
                    </div>
                    <div className="flex gap-2">
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value as any)}
                            className="bg-secondary/5 border border-glass-border rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 font-medium"
                        >
                            <option value="all">Todos los estados</option>
                            <option value="pending">Solo pendientes por liquidar</option>
                            <option value="paid">Liquidados</option>
                        </select>
                        <Button
                            variant="outline"
                            onClick={() => {
                                setSearchTerm("");
                                setStatusFilter("all");
                                setStartDate("");
                                setEndDate("");
                                setSelectedPsychologistId("all");
                                setSelectedPatientId("all");
                            }}
                            className="px-6 h-11 rounded-xl"
                        >
                            <RefreshCw className="w-4 h-4 mr-2" /> Limpiar Filtros
                        </Button>
                    </div>
                </div>
            </div>

            {selectedAppointmentIds.length > 0 && (
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 bg-primary/5 border border-primary/20 rounded-2xl p-4">
                    <div className="text-sm font-medium text-foreground/80">
                        {selectedAppointmentIds.length} sesión(es) seleccionada(s) para liquidar.
                    </div>
                    <Button
                        onClick={handleBulkPayout}
                        className="h-10 rounded-xl"
                        disabled={isProcessing !== null}
                    >
                        <DollarSign className="w-4 h-4 mr-2" />
                        Liquidar seleccionados
                    </Button>
                </div>
            )}

            <DataTable
                columns={tableColumns}
                data={payments}
                isLoading={isLoading}
                emptyMessage="No se encontraron registros de pagos."
                showPagination={totalCount > 0}
                page={page}
                pageSize={pageSize}
                totalCount={totalCount}
                onPageChange={(nextPage) => setPage(nextPage)}
            />

            <ConfirmationModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onConfirm={confirmPayout}
                title="¿Confirmar Liquidación?"
                description="Esta acción generará una factura de liquidación para el psicólogo y marcará la sesión como pagada. Asegúrese de haber verificado los montos antes de continuar."
                confirmText="Liquidar Sesión"
                cancelText="Revisar de nuevo"
                variant="primary"
            />
        </div>
    );
}
