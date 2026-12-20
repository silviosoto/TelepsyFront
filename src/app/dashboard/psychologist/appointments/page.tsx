"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { motion, AnimatePresence } from "framer-motion";
import { appointmentService } from "@/services/appointment.service";
import { psychologistService } from "@/services/psychologist.service";
import { clinicalHistoryService } from "@/services/clinical-history.service";
import { Input } from "@/components/Input";
import { Button } from "@/components/Button";
import { 
    Calendar, Search, Filter, ChevronLeft, ChevronRight, Clock, User, 
    FileText, CalendarClock, X, Loader2, AlertCircle, MessageSquare,
    CheckCircle2, FilePlus, Stethoscope, Heart, Brain, BookOpen, Shield,
    Activity, Info, Save, ExternalLink, Sparkles, PlusCircle, Layers
} from "lucide-react";
import { parseApiDate } from "@/lib/utils";

interface Appointment {
    id: number;
    patientId: number;
    patient: {
        person: {
            firstName: string;
            lastName: string;
        };
    };
    scheduledTime: string;
    status: number; // 0: Pending, 1: Confirmed, 2: Completed, 3: Cancelled
    psychologistInvoiceId?: number;
    isPaidToPsychologist?: boolean;
    psychologistPayoutAmount?: number;
    durationMinutes: number;
    notes?: string;
    therapyId?: number;
    therapyName?: string;
    reasonForConsultation?: string;
    sessionPackage?: {
        id: number;
        totalSessions: number;
        usedSessions: number;
    };
    hasClinicalHistory?: boolean;
    hasServiceAttentionRecord?: boolean;
    serviceAttentionRecordId?: number;
    hasEvolutionNote?: boolean;
    evolutionNoteId?: number;
}

export default function AppointmentsPage() {
    const router = useRouter();
    const [appointments, setAppointments] = useState<Appointment[]>([]);
    const [loading, setLoading] = useState(true);
    const [psychologistId, setPsychologistId] = useState<number | null>(null);
    const [pageNumber, setPageNumber] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalCount, setTotalCount] = useState(0);

    const [patientName, setPatientName] = useState("");
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [statusFilter, setStatusFilter] = useState<number | undefined>(1); // Default to Confirmed

    // Reschedule Modal States
    const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
    const [showRescheduleModal, setShowRescheduleModal] = useState(false);
    const [rescheduleDate, setRescheduleDate] = useState("");
    const [availableSlots, setAvailableSlots] = useState<any[]>([]);
    const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
    const [isRescheduling, setIsRescheduling] = useState(false);
    const [isLoadingSlots, setIsLoadingSlots] = useState(false);

    // Reason for Consultation Modal
    const [showReasonModal, setShowReasonModal] = useState(false);
    const [reasonModalAppointment, setReasonModalAppointment] = useState<Appointment | null>(null);

    // Clinical History Modal States
    const [showHistoryModal, setShowHistoryModal] = useState(false);
    const [historyModalAppointment, setHistoryModalAppointment] = useState<Appointment | null>(null);
    const [historyIsLoading, setHistoryIsLoading] = useState(false);
    const [historyIsSaving, setHistoryIsSaving] = useState(false);
    const [historyActiveTab, setHistoryActiveTab] = useState("concepto");
    const [isNewHistory, setIsNewHistory] = useState(false);

    // Evolution Note Modal States (Level 3)
    const [showEvolutionModal, setShowEvolutionModal] = useState(false);
    const [evolutionModalAppointment, setEvolutionModalAppointment] = useState<Appointment | null>(null);
    const [evolutionIsLoading, setEvolutionIsLoading] = useState(false);
    const [evolutionIsSaving, setEvolutionIsSaving] = useState(false);
    const [evolutionFormData, setEvolutionFormData] = useState({
        id: undefined as number | undefined,
        sessionNumber: 1,
        reasonForSession: "",
        interventions: "",
        focusedMentalExam: "",
        evolution: "",
        therapeuticPlan: "",
        professionalSignature: ""
    });

    const defaultHistoryData = {
        lacerations: "", hematomas: "", burns: "", scars: "", fractures: "", physicalObservations: "",
        cognitiveDisability: "", epilepsy: "", hereditaryFamilyDiseases: "", psychoactiveSubstanceConsumption: "",
        alcoholConsumption: "", mentalHealthDiagnosis: "", suicideAttempts: "", traumaticEvents: "",
        isMedicated: "", selfHarmHistory: "", psychiatricHospitalizations: "", mentalHealthObservations: "",
        schoolEntryAge: "", initialAdaptation: "", academicPerformance: "", lostYears: "", currentGrade: "",
        easyAndDifficultSubjects: "", dailyStudyTimeHours: "",
        familyEnvironmentRelated: "", socialEnvironmentRelated: "", academicEnvironmentRelated: "", individualCharacteristicsRelated: "",
        developmentAge: "", sexualIdentity: "", sexualOrientation: "", ageOfFirstSexualIntercourse: "",
        familyPlanningMethodsUse: "", hasBeenSexuallyAbused: "", sexuallyTransmittedDiseases: "", teenageParent: "",
        consciousnessLevel: "", attention: "", sensoryPerception: "", affect: "", language: "", orientation: "",
        sleep: "", thought: "", motorConduct: "", memory: "", feedingPattern: "", intelligence: "",
        reasoningLevel: "", postureAndAttitude: "",
        analysis: "", mainDiagnosis: "", treatmentPlan: "", objectives: "", recommendations: "", commitments: ""
    };

    const [historyFormData, setHistoryFormData] = useState<any>(defaultHistoryData);

    const fetchPsychologistId = async () => {
        try {
            const storedUser = localStorage.getItem("user");
            if (!storedUser) return null;

            const user = JSON.parse(storedUser);
            const profile = await psychologistService.getPsychologistByUserId(user.id);
            if (profile) {
                setPsychologistId(profile.id);
                return profile.id;
            }
        } catch (error) {
            console.error("Error resolving psychologist ID:", error);
        }
        return null;
    };

    const fetchAppointments = async (overrideId?: number) => {
        setLoading(true);
        try {
            const id = overrideId || psychologistId;
            if (!id) return;

            const filter = {
                psychologistId: id,
                patientName: patientName || undefined,
                startDate: startDate || undefined,
                endDate: endDate || undefined,
                pageNumber,
                pageSize: 10,
                status: statusFilter,
                onlyPaid: true
            };

            const result: any = await appointmentService.getPsychologistAppointments(filter);
            if (result && result.items) {
                setAppointments(result.items);
                setTotalCount(result.totalCount);
                setTotalPages(Math.ceil(result.totalCount / result.pageSize));
            } else {
                setAppointments([]);
                setTotalCount(0);
                setTotalPages(1);
            }
        } catch (error) {
            console.error("Error fetching appointments:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleMarkAsCompleted = async (app: Appointment) => {
        try {
            await appointmentService.markAsCompleted(app.id);
            toast.success("Cita completada correctamente");
            fetchAppointments();
            // Abrir directamente la nota de evolución para registrar la sesión
            handleOpenEvolutionModal(app);
        } catch (error) {
            console.error("Error marking appointment as completed", error);
            toast.error("Error al marcar la cita como completada");
        }
    };

    const handleMarkAsNoShow = async (id: number) => {
        try {
            await appointmentService.markAsNoShow(id);
            toast.success("Cita marcada como no asistida");
            fetchAppointments();
        } catch (error) {
            console.error("Error marking appointment as no show", error);
            toast.error("Error al marcar la cita como no asistida");
        }
    };

    const minDateStr = format(new Date(), "yyyy-MM-dd");

    const maxRescheduleDate = (() => {
        const now = new Date();
        if (!selectedAppointment) {
            return new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
        }
        const appDate = parseApiDate(selectedAppointment.scheduledTime);
        const baseDate = appDate > now ? appDate : now;
        return new Date(baseDate.getTime() + 30 * 24 * 60 * 60 * 1000);
    })();

    const maxDateStr = format(maxRescheduleDate, "yyyy-MM-dd");

    const openRescheduleModal = (app: Appointment) => {
        setSelectedAppointment(app);
        setRescheduleDate("");
        setAvailableSlots([]);
        setSelectedSlot(null);
        setShowRescheduleModal(true);
    };

    const fetchSlots = async (date: string) => {
        if (!selectedAppointment || !psychologistId) return;
        try {
            setIsLoadingSlots(true);
            const duration = selectedAppointment.durationMinutes || 60;
            const slots: any = await appointmentService.getAvailableSlots(psychologistId, date, duration);
            setAvailableSlots(slots || []);
        } catch (error) {
            console.error("Error fetching slots:", error);
            toast.error("Error al cargar horarios disponibles");
        } finally {
            setIsLoadingSlots(false);
        }
    };

    useEffect(() => {
        if (rescheduleDate && showRescheduleModal) {
            fetchSlots(rescheduleDate);
        }
    }, [rescheduleDate, showRescheduleModal]);

    const handleReschedule = async () => {
        if (!selectedAppointment || !selectedSlot) return;

        try {
            setIsRescheduling(true);
            await appointmentService.rescheduleAppointment(selectedAppointment.id, selectedSlot);
            toast.success("Cita reagendada correctamente");
            setShowRescheduleModal(false);
            fetchAppointments();
        } catch (error: any) {
            toast.error(error.message || "Error al reagendar la cita");
        } finally {
            setIsRescheduling(false);
        }
    };

    const handleHistoryChange = (e: React.ChangeEvent<HTMLTextAreaElement | HTMLInputElement>) => {
        const { name, value } = e.target;
        setHistoryFormData((prev: any) => ({ ...prev, [name]: value }));
    };

    const handleOpenClinicalHistoryModal = async (app: Appointment, forceCreate: boolean = false) => {
        setHistoryModalAppointment(app);
        setHistoryActiveTab("concepto");
        setShowHistoryModal(true);
        setHistoryIsLoading(true);

        const baseInitial = {
            ...defaultHistoryData,
            analysis: app.reasonForConsultation ? `Motivo inicial de consulta: ${app.reasonForConsultation}` : ""
        };

        try {
            const data = await clinicalHistoryService.getClinicalHistory(app.patientId);
            const hasData = data && Object.keys(data).length > 0;
            if (hasData) {
                setHistoryFormData({ ...baseInitial, ...data });
                setIsNewHistory(false);
            } else {
                setHistoryFormData(baseInitial);
                setIsNewHistory(true);
            }
        } catch (error) {
            console.error("Error loading clinical history:", error);
            setHistoryFormData(baseInitial);
            setIsNewHistory(forceCreate || !app.hasClinicalHistory);
        } finally {
            setHistoryIsLoading(false);
        }
    };

    const handleSaveHistory = async () => {
        if (!historyModalAppointment) return;

        setHistoryIsSaving(true);
        try {
            await clinicalHistoryService.updateClinicalHistory(historyModalAppointment.patientId, historyFormData);
            
            toast.success(
                isNewHistory 
                    ? `¡Historia clínica creada exitosamente para ${historyModalAppointment.patient?.person?.firstName || "el paciente"}!` 
                    : "Historia clínica actualizada correctamente"
            );

            // Update all appointments in local state for this patient
            setAppointments(prev => prev.map(app => 
                app.patientId === historyModalAppointment.patientId
                    ? { ...app, hasClinicalHistory: true }
                    : app
            ));

            setIsNewHistory(false);
            setShowHistoryModal(false);
        } catch (error) {
            console.error("Error saving clinical history:", error);
            toast.error("Error al guardar la historia clínica");
        } finally {
            setHistoryIsSaving(false);
        }
    };

    const handleOpenEvolutionModal = async (app: Appointment) => {
        setEvolutionModalAppointment(app);
        setShowEvolutionModal(true);
        setEvolutionIsLoading(true);

        try {
            const res = await clinicalHistoryService.getEvolutionNoteByAppointment(app.id);
            if (res.exists && res.note) {
                setEvolutionFormData({
                    id: res.note.id,
                    sessionNumber: res.note.sessionNumber || 1,
                    reasonForSession: res.note.reasonForSession || "",
                    interventions: res.note.interventions || "",
                    focusedMentalExam: res.note.focusedMentalExam || "",
                    evolution: res.note.evolution || "",
                    therapeuticPlan: res.note.therapeuticPlan || "",
                    professionalSignature: res.note.professionalSignature || ""
                });
            } else {
                setEvolutionFormData({
                    id: undefined,
                    sessionNumber: 1,
                    reasonForSession: app.reasonForConsultation ? `Motivo inicial: ${app.reasonForConsultation}` : "",
                    interventions: "",
                    focusedMentalExam: "",
                    evolution: "",
                    therapeuticPlan: "",
                    professionalSignature: ""
                });
            }
        } catch (error) {
            console.error("Error loading evolution note:", error);
            toast.error("Error al cargar la nota de evolución");
        } finally {
            setEvolutionIsLoading(false);
        }
    };

    const handleSaveEvolutionNote = async () => {
        if (!evolutionModalAppointment) return;
        if (!evolutionFormData.reasonForSession?.trim()) {
            toast.error("El motivo / observaciones de la sesión son obligatorios");
            return;
        }

        setEvolutionIsSaving(true);
        try {
            const payload: any = {
                ...evolutionFormData,
                patientId: evolutionModalAppointment.patientId,
                appointmentId: evolutionModalAppointment.id,
                serviceAttentionRecordId: evolutionModalAppointment.serviceAttentionRecordId,
                sessionNumber: Number(evolutionFormData.sessionNumber) || 1
            };

            if (evolutionFormData.id) {
                await clinicalHistoryService.updateEvolutionNote(evolutionFormData.id, payload);
                toast.success("Nota de evolución actualizada correctamente");
            } else {
                await clinicalHistoryService.createEvolutionNote(payload);
                toast.success("Nota de evolución registrada exitosamente");
            }

            setAppointments(prev => prev.map(a => 
                a.id === evolutionModalAppointment.id
                    ? { ...a, hasEvolutionNote: true }
                    : a
            ));

            setShowEvolutionModal(false);
        } catch (error) {
            console.error("Error saving evolution note:", error);
            toast.error("Error al guardar la nota de evolución");
        } finally {
            setEvolutionIsSaving(false);
        }
    };

    useEffect(() => {
        const init = async () => {
            const id = await fetchPsychologistId();
            if (id) {
                fetchAppointments(id);
            }
        };
        init();
    }, [pageNumber, statusFilter]);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        setPageNumber(1); // Reset to first page
        fetchAppointments();
    };

    const handleClearFilters = () => {
        setPatientName("");
        setStartDate("");
        setEndDate("");
        setStatusFilter(1);
        setPageNumber(1);
        fetchAppointments(); // Fetch appointments with cleared filters
    };

    const getStatusBadge = (status: number) => {
        switch (status) {
            case 1: return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">Confirmada</span>;
            case 2: return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">Completada</span>;
            case 3: return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">Cancelada</span>;
            case 4: return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-orange-100 text-orange-800">No Asistió</span>;
            default: return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-800">Desconocido</span>;
        }
    };

    const formatDate = (dateString: string) => {
        return parseApiDate(dateString).toLocaleDateString('es-ES', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('es-CO', {
            style: 'currency',
            currency: 'COP',
            minimumFractionDigits: 0
        }).format(amount || 0);
    };

    const handleJoinCall = (appointmentId: number) => {
        router.push(`/session/${appointmentId}`);
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Agenda de Citas</h1>
                    <p className="text-gray-500">Gestiona tus próximas sesiones y el historial</p>
                </div>
                <div className="flex items-center gap-2 bg-white px-3 py-1 rounded-full border shadow-sm">
                    <span className="text-sm font-medium text-gray-600">Total: {totalCount} citas</span>
                </div>
            </div>

            <div className="flex bg-white p-1 rounded-2xl border border-glass-border shadow-sm w-fit">
                {[
                    { id: 1, label: "Confirmadas" },
                    { id: 2, label: "Realizadas" },
                    { id: 3, label: "Canceladas" },
                    { id: 4, label: "No Asistió" }
                ].map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => {
                            setStatusFilter(tab.id);
                            setPageNumber(1);
                        }}
                        className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${statusFilter === tab.id
                            ? "bg-primary text-white shadow-lg shadow-primary/20"
                            : "text-gray-500 hover:text-gray-900 hover:bg-gray-50"
                            }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Filters Bar */}
            <form onSubmit={handleSearch} className="grid grid-cols-1 md:grid-cols-5 gap-4 bg-white/80 backdrop-blur-sm p-6 rounded-2xl shadow-sm border border-glass-border">
                <div className="relative md:col-span-2">
                    <Search className="absolute left-4 top-3.5 h-4 w-4 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Buscar paciente..."
                        value={patientName}
                        onChange={(e) => setPatientName(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 rounded-xl border border-input bg-background/50 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                    />
                </div>
                <div>
                    <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-input bg-background/50 text-sm text-gray-600 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                    />
                </div>
                <div>
                    <input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-input bg-background/50 text-sm text-gray-600 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                    />
                </div>
                <div className="flex gap-2">
                    <Button type="button" variant="outline" onClick={handleClearFilters} className="w-1/3 h-[46px] rounded-xl flex items-center justify-center p-0" title="Limpiar filtros">
                        <span className="text-gray-500 text-lg">×</span>
                    </Button>
                    <Button type="submit" variant="primary" className="w-2/3 h-[46px] rounded-xl">
                        <Filter className="h-4 w-4 mr-2" />
                        Filtrar
                    </Button>
                </div>
            </form>

            {/* Appointments List */}
            <div className="bg-white/50 backdrop-blur-sm rounded-2xl shadow-sm border border-glass-border overflow-hidden">
                {loading ? (
                    <div className="p-12 text-center text-gray-500">Cargando citas...</div>
                ) : appointments.length === 0 ? (
                    <div className="p-16 text-center">
                        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Calendar className="h-8 w-8 text-gray-400" />
                        </div>
                        <h3 className="text-lg font-medium text-gray-900">No se encontraron citas</h3>
                        <p className="text-gray-500 mt-2">Prueba ajustando los filtros de búsqueda.</p>
                    </div>
                ) : (
                    <div className="space-y-4 p-4 sm:p-5">
                        {appointments.map((appointment) => (
                            <article key={appointment.id} className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition hover:border-primary/20 hover:shadow-md sm:p-5">
                                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                                    <div className="flex min-w-0 items-start gap-3 sm:gap-4">
                                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary sm:h-14 sm:w-14">
                                            <User className="h-6 w-6" />
                                        </div>
                                        <div className="min-w-0">
                                            <button
                                                type="button"
                                                onClick={() => router.push(`/dashboard/psychologist/patients/${appointment.patientId}`)}
                                                className="text-left font-bold text-gray-900 transition hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded"
                                            >
                                                <span className="text-base sm:text-lg">
                                                    {appointment.patient?.person?.firstName} {appointment.patient?.person?.lastName}
                                                </span>
                                            </button>
                                            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-500">
                                                <span className="inline-flex items-center gap-1.5">
                                                    <Calendar className="h-4 w-4 text-gray-400" />
                                                    {parseApiDate(appointment.scheduledTime).toLocaleDateString("es-ES", {
                                                        weekday: "short",
                                                        day: "numeric",
                                                        month: "short",
                                                        year: "numeric"
                                                    })}
                                                </span>
                                                <span className="inline-flex items-center gap-1.5">
                                                    <Clock className="h-4 w-4 text-gray-400" />
                                                    {parseApiDate(appointment.scheduledTime).toLocaleTimeString([], {
                                                        hour: "2-digit",
                                                        minute: "2-digit"
                                                    })}
                                                    <span className="text-gray-400">· {appointment.durationMinutes} min</span>
                                                </span>
                                            </div>
                                            {appointment.reasonForConsultation && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setReasonModalAppointment(appointment);
                                                        setShowReasonModal(true);
                                                    }}
                                                    className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
                                                >
                                                    <MessageSquare className="h-3.5 w-3.5" />
                                                    Ver motivo de consulta
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                                        {getStatusBadge(appointment.status)}
                                        {appointment.isPaidToPsychologist ? (
                                            appointment.psychologistInvoiceId ? (
                                                <button
                                                    type="button"
                                                    onClick={() => router.push(`/dashboard/psychologist/payouts/${appointment.psychologistInvoiceId}`)}
                                                    className="inline-flex items-center gap-1 rounded-full border border-emerald-200/60 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
                                                    title="Ver detalle de la liquidación"
                                                >
                                                    <CheckCircle2 className="h-3 w-3" />
                                                    Liquidación generada: {formatCurrency(appointment.psychologistPayoutAmount || 0)}
                                                </button>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/60 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                                                    <CheckCircle2 className="h-3 w-3" />
                                                    Liquidación generada: {formatCurrency(appointment.psychologistPayoutAmount || 0)}
                                                </span>
                                            )
                                        ) : (
                                            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
                                                <AlertCircle className="h-3 w-3" />
                                                Pendiente de liquidación
                                            </span>
                                        )}
                                        {appointment.sessionPackage && (
                                            <span className="rounded-full bg-purple-50 px-2.5 py-1 text-xs font-semibold text-purple-700">
                                                Paquete {appointment.sessionPackage.usedSessions}/{appointment.sessionPackage.totalSessions}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {(!appointment.hasClinicalHistory || (!appointment.hasServiceAttentionRecord && !appointment.hasEvolutionNote)) && (
                                    <div className="mt-4 flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50/70 p-3 sm:flex-row sm:flex-wrap sm:items-center">
                                        {!appointment.hasClinicalHistory && (
                                            <span className="inline-flex items-center gap-2 text-sm font-medium text-amber-800">
                                                <AlertCircle className="h-4 w-4 shrink-0" />
                                                Falta crear la historia clínica del paciente.
                                            </span>
                                        )}
                                        {!appointment.hasServiceAttentionRecord && !appointment.hasEvolutionNote && (
                                            <span className="inline-flex items-center gap-2 text-sm font-medium text-amber-800">
                                                <AlertCircle className="h-4 w-4 shrink-0" />
                                                Falta registrar la valoración inicial de esta atención.
                                            </span>
                                        )}
                                    </div>
                                )}

                                <div className="mt-4 grid gap-4 border-t border-gray-100 pt-4 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-end">
                                    <section aria-label="Gestión clínica del paciente">
                                        <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-500">Gestión clínica</h4>
                                        <div className="flex flex-wrap gap-2">
                                            {appointment.hasClinicalHistory ? (
                                                <Button
                                                    variant="outline"
                                                    className="h-9 w-full gap-1.5 px-3 text-xs font-semibold sm:w-auto"
                                                    onClick={() => handleOpenClinicalHistoryModal(appointment, false)}
                                                    title="Ver o editar historia clínica de este paciente"
                                                >
                                                    <FileText className="h-3.5 w-3.5" />
                                                    Historia clínica
                                                </Button>
                                            ) : (
                                                <Button
                                                    variant="primary"
                                                    className="h-9 w-full gap-1.5 border-0 bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700 sm:w-auto"
                                                    onClick={() => handleOpenClinicalHistoryModal(appointment, true)}
                                                    title="Crear historia clínica para este paciente"
                                                >
                                                    <FilePlus className="h-3.5 w-3.5" />
                                                    Crear historia clínica
                                                </Button>
                                            )}

                                            {appointment.hasEvolutionNote ? (
                                                <Button
                                                    variant="outline"
                                                    className="h-9 w-full gap-1.5 border-emerald-300 bg-emerald-50 px-3 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 sm:w-auto"
                                                    onClick={() => handleOpenEvolutionModal(appointment)}
                                                    title="Ver o editar nota de evolución de esta sesión"
                                                >
                                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                                    Evolución registrada
                                                </Button>
                                            ) : appointment.hasServiceAttentionRecord ? (
                                                <Button
                                                    variant="primary"
                                                    className="h-9 w-full gap-1.5 px-3 text-xs font-semibold sm:w-auto"
                                                    onClick={() => handleOpenEvolutionModal(appointment)}
                                                    title="Diligenciar nota de evolución de esta sesión"
                                                >
                                                    <PlusCircle className="h-3.5 w-3.5" />
                                                    Registrar evolución
                                                </Button>
                                            ) : (
                                                <Button
                                                    variant="outline"
                                                    className="h-9 w-full gap-1.5 border-amber-300 bg-amber-50 px-3 text-xs font-semibold text-amber-800 hover:bg-amber-100 sm:w-auto"
                                                    onClick={() => router.push(
                                                        `/dashboard/psychologist/patients/${appointment.patientId}/history?tab=atenciones&therapyId=${appointment.therapyId ?? ""}&appointmentId=${appointment.id}`
                                                    )}
                                                    title="Abrir valoración inicial para este servicio"
                                                >
                                                    <AlertCircle className="h-3.5 w-3.5" />
                                                    Completar valoración inicial
                                                </Button>
                                            )}
                                        </div>
                                    </section>

                                    {(appointment.status === 1 || appointment.status === 0) && (
                                        <section aria-label="Acciones de la cita">
                                            <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-500">Acciones de la cita</h4>
                                            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                                                {appointment.status === 1 && (
                                                    <Button
                                                        variant="primary"
                                                        onClick={() => handleJoinCall(appointment.id)}
                                                        className="h-9 w-full px-4 text-xs sm:w-auto"
                                                    >
                                                        Unirse a llamada
                                                    </Button>
                                                )}
                                                <Button
                                                    variant="outline"
                                                    onClick={() => openRescheduleModal(appointment)}
                                                    className="h-9 w-full gap-1.5 border-amber-300 px-3 text-xs font-semibold text-amber-800 hover:bg-amber-50 sm:w-auto"
                                                    title="Reagendar cita"
                                                >
                                                    <CalendarClock className="h-3.5 w-3.5" />
                                                    Reagendar
                                                </Button>
                                                {appointment.status === 1 && parseApiDate(appointment.scheduledTime) < new Date() && (
                                                    <>
                                                        <Button
                                                            variant="outline"
                                                            onClick={() => handleMarkAsCompleted(appointment)}
                                                            className="h-9 w-full border-green-300 px-3 text-xs font-semibold text-green-700 hover:bg-green-50 sm:w-auto"
                                                            title="Marcar como completada"
                                                        >
                                                            Marcar completada
                                                        </Button>
                                                        <Button
                                                            variant="outline"
                                                            onClick={() => handleMarkAsNoShow(appointment.id)}
                                                            className="h-9 w-full border-red-300 px-3 text-xs font-semibold text-red-700 hover:bg-red-50 sm:w-auto"
                                                            title="Marcar como no asistió"
                                                        >
                                                            Marcar no asistió
                                                        </Button>
                                                    </>
                                                )}
                                            </div>
                                        </section>
                                    )}
                                </div>
                            </article>
                        ))}
                    </div>
                )}

                {/* Pagination */}
                {!loading && appointments.length > 0 && (
                    <div className="bg-gray-50 px-4 py-3 border-t flex items-center justify-between">
                        <div className="text-sm text-gray-500">
                            Página <span className="font-medium">{pageNumber}</span> de <span className="font-medium">{totalPages}</span>
                        </div>
                        <div className="flex gap-2">
                            <Button
                                variant="outline"
                                disabled={pageNumber <= 1}
                                onClick={() => setPageNumber(prev => Math.max(1, prev - 1))}
                                className="h-8 w-8 p-0"
                            >
                                <ChevronLeft className="h-4 w-4" />
                            </Button>
                            <Button
                                variant="outline"
                                disabled={pageNumber >= totalPages}
                                onClick={() => setPageNumber(prev => Math.min(totalPages, prev + 1))}
                                className="h-8 w-8 p-0"
                            >
                                <ChevronRight className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                )}
            </div>

            {/* Modal Motivo de Consulta */}
            <AnimatePresence>
                {showReasonModal && reasonModalAppointment && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setShowReasonModal(false)}
                            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                            className="bg-white rounded-[2rem] w-full max-w-md overflow-hidden shadow-2xl relative z-10 border border-gray-100"
                        >
                            {/* Gradient header */}
                            <div className="bg-gradient-to-br from-indigo-500 to-purple-600 p-6 relative">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                                            <MessageSquare className="w-5 h-5 text-white" />
                                        </div>
                                        <div>
                                            <h2 className="text-lg font-black text-white">Motivo de Consulta</h2>
                                            <p className="text-xs text-white/70 mt-0.5">
                                                {reasonModalAppointment.patient?.person?.firstName} {reasonModalAppointment.patient?.person?.lastName}
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => setShowReasonModal(false)}
                                        className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
                                    >
                                        <X className="w-4 h-4 text-white" />
                                    </button>
                                </div>
                                {/* Decorative circles */}
                                <div className="absolute -bottom-4 -right-4 w-24 h-24 rounded-full bg-white/5" />
                                <div className="absolute -top-4 -left-4 w-16 h-16 rounded-full bg-white/5" />
                            </div>

                            {/* Content */}
                            <div className="p-6 space-y-4">
                                {/* Date chip */}
                                <div className="flex items-center gap-2 text-xs text-gray-500">
                                    <Calendar className="h-3.5 w-3.5" />
                                    <span className="font-medium">
                                        {parseApiDate(reasonModalAppointment.scheduledTime).toLocaleDateString('es-ES', {
                                            weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
                                        })}
                                    </span>
                                    <span className="mx-1">·</span>
                                    <Clock className="h-3.5 w-3.5" />
                                    <span className="font-medium">
                                        {parseApiDate(reasonModalAppointment.scheduledTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                </div>

                                {/* Reason text */}
                                <div className="bg-indigo-50/60 border border-indigo-100 rounded-2xl p-5">
                                    <p className="text-sm text-gray-700 leading-relaxed italic whitespace-pre-wrap">
                                        &ldquo;{reasonModalAppointment.reasonForConsultation}&rdquo;
                                    </p>
                                </div>

                                <button
                                    onClick={() => setShowReasonModal(false)}
                                    className="w-full py-3 rounded-xl bg-gray-900 text-white text-sm font-bold hover:bg-gray-700 transition-colors"
                                >
                                    Cerrar
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Modal Reagendar Cita */}
            <AnimatePresence>
                {showRescheduleModal && selectedAppointment && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => !isRescheduling && setShowRescheduleModal(false)}
                            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                            className="bg-white rounded-[2rem] w-full max-w-lg overflow-hidden shadow-2xl relative z-10 border border-gray-100"
                        >
                            <div className="p-6 md:p-8 space-y-6">
                                {/* Header */}
                                <div className="flex items-start justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="w-12 h-12 rounded-2xl bg-amber-500/10 flex items-center justify-center">
                                            <CalendarClock className="w-6 h-6 text-amber-600" />
                                        </div>
                                        <div>
                                            <h2 className="text-xl font-black text-gray-900">Reagendar Cita</h2>
                                            <p className="text-xs text-gray-500 mt-0.5">
                                                Paciente: <span className="font-bold text-gray-800">{selectedAppointment.patient?.person?.firstName} {selectedAppointment.patient?.person?.lastName}</span>
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => !isRescheduling && setShowRescheduleModal(false)}
                                        className="text-gray-400 hover:text-gray-600 p-2 rounded-xl hover:bg-gray-100 transition-colors"
                                    >
                                        <X className="w-5 h-5" />
                                    </button>
                                </div>

                                {/* Current appointment details */}
                                <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100 space-y-1">
                                    <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">Horario actual</span>
                                    <div className="flex items-center gap-2 text-sm font-bold text-gray-700">
                                        <Calendar className="w-4 h-4 text-primary" />
                                        <span>{formatDate(selectedAppointment.scheduledTime)}</span>
                                    </div>
                                    <p className="text-xs text-gray-400 mt-1">
                                        Máximo permitido para reagendar:{" "}
                                        <span className="font-bold text-primary">
                                            {format(maxRescheduleDate, "dd 'de' MMMM, yyyy", { locale: es })}
                                        </span>
                                    </p>
                                </div>

                                {/* Form */}
                                <div className="space-y-4">
                                    <div>
                                        <label className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2 block">
                                            Seleccionar nueva fecha
                                        </label>
                                        <input
                                            type="date"
                                            value={rescheduleDate}
                                            min={minDateStr}
                                            max={maxDateStr}
                                            onChange={(e) => {
                                                setRescheduleDate(e.target.value);
                                                setSelectedSlot(null);
                                            }}
                                            className="w-full p-3.5 rounded-xl border border-gray-200 bg-gray-50 font-bold text-gray-900 focus:bg-white focus:outline-none focus:ring-4 focus:ring-primary/10 focus:border-primary transition-all text-sm"
                                        />
                                    </div>

                                    {rescheduleDate && (
                                        <div className="space-y-2">
                                            <div className="flex items-center justify-between">
                                                <label className="text-xs font-bold uppercase tracking-wider text-gray-500 block">
                                                    Horarios disponibles en tu agenda
                                                </label>
                                                {selectedSlot && (
                                                    <span className="text-xs font-bold text-primary">
                                                        Seleccionado: {format(parseApiDate(selectedSlot), "HH:mm")}
                                                    </span>
                                                )}
                                            </div>

                                            {isLoadingSlots ? (
                                                <div className="flex flex-col items-center justify-center p-8 space-y-2 bg-gray-50/50 rounded-2xl border border-gray-100">
                                                    <Loader2 className="w-6 h-6 text-primary animate-spin" />
                                                    <p className="text-xs text-gray-400 font-medium">Buscando horarios disponibles...</p>
                                                </div>
                                            ) : availableSlots.length > 0 ? (
                                                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-48 overflow-y-auto p-1 scrollbar-thin">
                                                    {availableSlots.map((slot: any) => {
                                                        const isSelected = selectedSlot === slot.startTime;
                                                        return (
                                                            <button
                                                                key={slot.startTime}
                                                                type="button"
                                                                onClick={() => setSelectedSlot(slot.startTime)}
                                                                className={`p-2.5 rounded-xl text-xs font-bold transition-all text-center border ${
                                                                    isSelected
                                                                        ? "bg-primary text-white border-primary shadow-md shadow-primary/20 scale-105"
                                                                        : "bg-gray-50 text-gray-700 hover:bg-gray-100 border-gray-200/60"
                                                                }`}
                                                            >
                                                                {format(parseApiDate(slot.startTime), "HH:mm")}
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            ) : (
                                                <div className="p-4 bg-amber-50/80 rounded-2xl border border-amber-200/60 text-center space-y-1">
                                                    <div className="inline-flex p-1.5 bg-amber-100 rounded-full mb-1">
                                                        <AlertCircle className="w-4 h-4 text-amber-700" />
                                                    </div>
                                                    <p className="text-xs font-bold text-amber-800">
                                                        No hay horarios disponibles configurados para este día
                                                    </p>
                                                    <p className="text-[11px] text-amber-600">
                                                        Verifica tu horario de atención configurado en tu pestaña de Agenda.
                                                    </p>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>

                                {/* Modal Actions */}
                                <div className="flex gap-3 pt-2">
                                    <Button
                                        variant="outline"
                                        onClick={() => setShowRescheduleModal(false)}
                                        disabled={isRescheduling}
                                        className="flex-1 rounded-xl h-12 text-sm"
                                    >
                                        Cancelar
                                    </Button>
                                    <Button
                                        variant="primary"
                                        onClick={handleReschedule}
                                        disabled={!selectedSlot || isRescheduling}
                                        isLoading={isRescheduling}
                                        className="flex-1 rounded-xl h-12 text-sm font-bold shadow-lg shadow-primary/20"
                                    >
                                        Confirmar Reagendado
                                    </Button>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Modal de Historia Clínica (Creación y Edición directa en Citas) */}
            <AnimatePresence>
                {showHistoryModal && historyModalAppointment && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => !historyIsSaving && setShowHistoryModal(false)}
                            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                            className="bg-white rounded-[2rem] w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl relative z-10 border border-gray-100"
                        >
                            {/* Header */}
                            <div className={`p-6 text-white relative flex-shrink-0 ${
                                isNewHistory 
                                    ? "bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700" 
                                    : "bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900"
                            }`}>
                                <div className="flex items-start justify-between gap-4 relative z-10">
                                    <div className="flex items-center gap-3.5">
                                        <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center text-white shadow-inner">
                                            {isNewHistory ? <FilePlus className="w-6 h-6" /> : <Stethoscope className="w-6 h-6" />}
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <h2 className="text-xl font-black text-white">
                                                    {isNewHistory ? "Crear Historia Clínica" : "Historia Clínica del Paciente"}
                                                </h2>
                                                <span className={`px-2 py-0.5 text-[10px] font-black uppercase tracking-wider rounded-full ${
                                                    isNewHistory 
                                                        ? "bg-amber-400 text-amber-950" 
                                                        : "bg-white/20 text-white"
                                                }`}>
                                                    {isNewHistory ? "Nueva Apertura" : "Existente"}
                                                </span>
                                            </div>
                                            <p className="text-xs text-white/80 mt-0.5 font-medium">
                                                Paciente: <span className="font-bold text-white">{historyModalAppointment.patient?.person?.firstName} {historyModalAppointment.patient?.person?.lastName}</span>
                                                <span className="mx-2 opacity-50">·</span>
                                                Cita: {parseApiDate(historyModalAppointment.scheduledTime).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => router.push(`/dashboard/psychologist/patients/${historyModalAppointment.patientId}/history`)}
                                            className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white flex items-center gap-1.5 transition-colors"
                                            title="Abrir en pantalla completa"
                                        >
                                            <span>Pantalla completa</span>
                                            <ExternalLink className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                            onClick={() => !historyIsSaving && setShowHistoryModal(false)}
                                            className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
                                        >
                                            <X className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>

                                {/* Background decorative shapes */}
                                <div className="absolute -bottom-6 -right-6 w-32 h-32 rounded-full bg-white/5 pointer-events-none" />
                                <div className="absolute -top-6 -left-6 w-24 h-24 rounded-full bg-white/5 pointer-events-none" />
                            </div>

                            {/* Patient consultation reason reminder banner */}
                            {historyModalAppointment.reasonForConsultation && (
                                <div className="bg-indigo-50/80 border-b border-indigo-100 px-6 py-2.5 flex items-center justify-between gap-3 text-xs">
                                    <div className="flex items-center gap-2 text-indigo-900 truncate">
                                        <MessageSquare className="w-4 h-4 text-indigo-600 flex-shrink-0" />
                                        <span className="font-semibold text-indigo-700 flex-shrink-0">Motivo de consulta del paciente:</span>
                                        <span className="italic truncate">&ldquo;{historyModalAppointment.reasonForConsultation}&rdquo;</span>
                                    </div>
                                    {(!historyFormData.analysis || !historyFormData.analysis.includes(historyModalAppointment.reasonForConsultation)) && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setHistoryFormData((prev: any) => ({
                                                    ...prev,
                                                    analysis: prev.analysis 
                                                        ? `${prev.analysis}\n\nMotivo inicial reportado: ${historyModalAppointment.reasonForConsultation}` 
                                                        : `Motivo inicial reportado: ${historyModalAppointment.reasonForConsultation}`
                                                }));
                                                setHistoryActiveTab("concepto");
                                                toast.success("Motivo insertado en el análisis clínico");
                                            }}
                                            className="text-[11px] font-bold text-indigo-700 hover:text-indigo-900 hover:underline flex items-center gap-1 flex-shrink-0"
                                        >
                                            <Sparkles className="w-3 h-3 text-indigo-500" />
                                            Copiar al Análisis
                                        </button>
                                    )}
                                </div>
                            )}

                            {/* Tabs Navigation */}
                            <div className="px-6 pt-3 pb-2 border-b border-gray-100 bg-gray-50/50 flex-shrink-0 overflow-x-auto scrollbar-none">
                                <div className="flex gap-1.5 min-w-max">
                                    {[
                                        { id: "concepto", label: "Concepto y Diagnóstico", icon: Info },
                                        { id: "fisico", label: "Signos Físicos", icon: Stethoscope },
                                        { id: "mental", label: "Salud Mental", icon: Heart },
                                        { id: "examen", label: "Examen Mental", icon: Brain },
                                        { id: "academico", label: "Hist. Académica", icon: BookOpen },
                                        { id: "conducta", label: "Conducta", icon: Activity },
                                        { id: "psicosexual", label: "Psicosexual", icon: Shield },
                                    ].map((tab) => {
                                        const Icon = tab.icon;
                                        const isActive = historyActiveTab === tab.id;
                                        return (
                                            <button
                                                key={tab.id}
                                                type="button"
                                                onClick={() => setHistoryActiveTab(tab.id)}
                                                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                                                    isActive 
                                                        ? "bg-primary text-white shadow-sm shadow-primary/20 scale-[1.02]" 
                                                        : "bg-white text-gray-600 hover:bg-gray-100/80 border border-gray-200/60"
                                                }`}
                                            >
                                                <Icon className="w-3.5 h-3.5" />
                                                <span>{tab.label}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Content Body */}
                            <div className="p-6 overflow-y-auto flex-1 scrollbar-thin">
                                {historyIsLoading ? (
                                    <div className="flex flex-col items-center justify-center py-20 space-y-3">
                                        <Loader2 className="w-8 h-8 text-primary animate-spin" />
                                        <p className="text-sm font-semibold text-gray-500">Cargando información clínica del paciente...</p>
                                    </div>
                                ) : (
                                    <div className="space-y-6">
                                        {historyActiveTab === "concepto" && (
                                            <div className="space-y-4">
                                                <div className="bg-primary/5 border border-primary/15 rounded-2xl p-4 mb-2 flex items-center justify-between">
                                                    <div>
                                                        <h3 className="text-sm font-bold text-foreground">Concepto y Plan Terapéutico</h3>
                                                        <p className="text-xs text-gray-500">Registra el diagnóstico, objetivos y compromisos de la intervención.</p>
                                                    </div>
                                                    <span className="text-xs font-bold text-primary bg-primary/10 px-2.5 py-1 rounded-lg">Sección Principal</span>
                                                </div>
                                                <div className="space-y-1.5 flex flex-col">
                                                    <label className="text-[11px] font-bold text-foreground/50 uppercase tracking-widest pl-1">
                                                        Diagnóstico Principal (CIE-10 / DSM-5)
                                                    </label>
                                                    <input
                                                        type="text"
                                                        name="mainDiagnosis"
                                                        value={historyFormData.mainDiagnosis || ""}
                                                        onChange={handleHistoryChange}
                                                        placeholder="Ej: F41.1 Trastorno de ansiedad generalizada"
                                                        className="bg-gray-50 border border-gray-200 focus:bg-white focus:border-primary/40 focus:ring-2 focus:ring-primary/10 rounded-xl px-4 py-3 text-sm outline-none transition-all font-medium"
                                                    />
                                                </div>
                                                <div className="space-y-1.5 flex flex-col">
                                                    <label className="text-[11px] font-bold text-foreground/50 uppercase tracking-widest pl-1">
                                                        Análisis Clínico y Motivo de Consulta
                                                    </label>
                                                    <textarea
                                                        name="analysis"
                                                        value={historyFormData.analysis || ""}
                                                        onChange={handleHistoryChange}
                                                        rows={4}
                                                        placeholder="Describe los hallazgos principales, evolución del caso y análisis..."
                                                        className="bg-gray-50 border border-gray-200 focus:bg-white focus:border-primary/40 focus:ring-2 focus:ring-primary/10 rounded-xl px-4 py-3 text-sm outline-none transition-all resize-none font-medium"
                                                    />
                                                </div>
                                                <div className="space-y-1.5 flex flex-col">
                                                    <label className="text-[11px] font-bold text-foreground/50 uppercase tracking-widest pl-1">
                                                        Plan de Tratamiento
                                                    </label>
                                                    <textarea
                                                        name="treatmentPlan"
                                                        value={historyFormData.treatmentPlan || ""}
                                                        onChange={handleHistoryChange}
                                                        rows={3}
                                                        placeholder="Estrategias terapéuticas, número estimado de sesiones y enfoque..."
                                                        className="bg-gray-50 border border-gray-200 focus:bg-white focus:border-primary/40 focus:ring-2 focus:ring-primary/10 rounded-xl px-4 py-3 text-sm outline-none transition-all resize-none font-medium"
                                                    />
                                                </div>
                                                <div className="grid md:grid-cols-2 gap-4">
                                                    <div className="space-y-1.5 flex flex-col">
                                                        <label className="text-[11px] font-bold text-foreground/50 uppercase tracking-widest pl-1">
                                                            Objetivos Terapéuticos
                                                        </label>
                                                        <textarea
                                                            name="objectives"
                                                            value={historyFormData.objectives || ""}
                                                            onChange={handleHistoryChange}
                                                            rows={3}
                                                            placeholder="Metas clínicas a corto y mediano plazo..."
                                                            className="bg-gray-50 border border-gray-200 focus:bg-white focus:border-primary/40 focus:ring-2 focus:ring-primary/10 rounded-xl px-4 py-3 text-sm outline-none transition-all resize-none font-medium"
                                                        />
                                                    </div>
                                                    <div className="space-y-1.5 flex flex-col">
                                                        <label className="text-[11px] font-bold text-foreground/50 uppercase tracking-widest pl-1">
                                                            Recomendaciones
                                                        </label>
                                                        <textarea
                                                            name="recommendations"
                                                            value={historyFormData.recommendations || ""}
                                                            onChange={handleHistoryChange}
                                                            rows={3}
                                                            placeholder="Pautas para el paciente o cuidadores..."
                                                            className="bg-gray-50 border border-gray-200 focus:bg-white focus:border-primary/40 focus:ring-2 focus:ring-primary/10 rounded-xl px-4 py-3 text-sm outline-none transition-all resize-none font-medium"
                                                        />
                                                    </div>
                                                </div>
                                                <div className="space-y-1.5 flex flex-col">
                                                    <label className="text-[11px] font-bold text-foreground/50 uppercase tracking-widest pl-1">
                                                        Compromisos del Paciente
                                                    </label>
                                                    <textarea
                                                        name="commitments"
                                                        value={historyFormData.commitments || ""}
                                                        onChange={handleHistoryChange}
                                                        rows={2}
                                                        placeholder="Tareas entre sesiones, acuerdos de asistencia..."
                                                        className="bg-gray-50 border border-gray-200 focus:bg-white focus:border-primary/40 focus:ring-2 focus:ring-primary/10 rounded-xl px-4 py-3 text-sm outline-none transition-all resize-none font-medium"
                                                    />
                                                </div>
                                            </div>
                                        )}

                                        {historyActiveTab === "fisico" && (
                                            <div className="space-y-4">
                                                <div className="grid md:grid-cols-2 gap-4">
                                                    <ModalInputField label="Laceraciones" name="lacerations" value={historyFormData.lacerations} onChange={handleHistoryChange} />
                                                    <ModalInputField label="Hematomas" name="hematomas" value={historyFormData.hematomas} onChange={handleHistoryChange} />
                                                    <ModalInputField label="Quemaduras" name="burns" value={historyFormData.burns} onChange={handleHistoryChange} />
                                                    <ModalInputField label="Cicatrices" name="scars" value={historyFormData.scars} onChange={handleHistoryChange} />
                                                    <ModalInputField label="Fracturas" name="fractures" value={historyFormData.fractures} onChange={handleHistoryChange} />
                                                </div>
                                                <ModalTextAreaField label="Observaciones de Signos Físicos" name="physicalObservations" value={historyFormData.physicalObservations} onChange={handleHistoryChange} />
                                            </div>
                                        )}

                                        {historyActiveTab === "mental" && (
                                            <div className="space-y-4">
                                                <div className="grid md:grid-cols-2 gap-4">
                                                    <ModalInputField label="Discapacidad Cognitiva" name="cognitiveDisability" value={historyFormData.cognitiveDisability} onChange={handleHistoryChange} />
                                                    <ModalInputField label="Epilepsia" name="epilepsy" value={historyFormData.epilepsy} onChange={handleHistoryChange} />
                                                    <ModalInputField label="Enfermedades Familiares Hereditarias" name="hereditaryFamilyDiseases" value={historyFormData.hereditaryFamilyDiseases} onChange={handleHistoryChange} />
                                                    <ModalInputField label="Consumo SPA" name="psychoactiveSubstanceConsumption" value={historyFormData.psychoactiveSubstanceConsumption} onChange={handleHistoryChange} />
                                                    <ModalInputField label="Consumo de Alcohol" name="alcoholConsumption" value={historyFormData.alcoholConsumption} onChange={handleHistoryChange} />
                                                    <ModalInputField label="Diagnóstico Previo Salud Mental" name="mentalHealthDiagnosis" value={historyFormData.mentalHealthDiagnosis} onChange={handleHistoryChange} />
                                                    <ModalInputField label="Intentos de Suicidio" name="suicideAttempts" value={historyFormData.suicideAttempts} onChange={handleHistoryChange} />
                                                    <ModalInputField label="Eventos Traumáticos" name="traumaticEvents" value={historyFormData.traumaticEvents} onChange={handleHistoryChange} />
                                                    <ModalInputField label="¿Está Medicado actualmente?" name="isMedicated" value={historyFormData.isMedicated} onChange={handleHistoryChange} />
                                                    <ModalInputField label="Historial de Autolesión" name="selfHarmHistory" value={historyFormData.selfHarmHistory} onChange={handleHistoryChange} />
                                                    <ModalInputField label="Hospitalizaciones Psiquiátricas" name="psychiatricHospitalizations" value={historyFormData.psychiatricHospitalizations} onChange={handleHistoryChange} />
                                                </div>
                                                <ModalTextAreaField label="Observaciones de Salud Mental" name="mentalHealthObservations" value={historyFormData.mentalHealthObservations} onChange={handleHistoryChange} />
                                            </div>
                                        )}

                                        {historyActiveTab === "examen" && (
                                            <div className="space-y-4">
                                                <div className="grid md:grid-cols-2 gap-4">
                                                    <ModalInputField label="Nivel de Conciencia" name="consciousnessLevel" value={historyFormData.consciousnessLevel} onChange={handleHistoryChange} />
                                                    <ModalInputField label="Atención" name="attention" value={historyFormData.attention} onChange={handleHistoryChange} />
                                                    <ModalInputField label="Sensopercepción" name="sensoryPerception" value={historyFormData.sensoryPerception} onChange={handleHistoryChange} />
                                                    <ModalInputField label="Afecto" name="affect" value={historyFormData.affect} onChange={handleHistoryChange} />
                                                    <ModalInputField label="Lenguaje" name="language" value={historyFormData.language} onChange={handleHistoryChange} />
                                                    <ModalInputField label="Orientación" name="orientation" value={historyFormData.orientation} onChange={handleHistoryChange} />
                                                    <ModalInputField label="Sueño" name="sleep" value={historyFormData.sleep} onChange={handleHistoryChange} />
                                                    <ModalInputField label="Pensamiento" name="thought" value={historyFormData.thought} onChange={handleHistoryChange} />
                                                    <ModalInputField label="Conducta Motora" name="motorConduct" value={historyFormData.motorConduct} onChange={handleHistoryChange} />
                                                    <ModalInputField label="Memoria" name="memory" value={historyFormData.memory} onChange={handleHistoryChange} />
                                                    <ModalInputField label="Patrón Alimentario" name="feedingPattern" value={historyFormData.feedingPattern} onChange={handleHistoryChange} />
                                                    <ModalInputField label="Inteligencia / Nivel Cognitivo" name="intelligence" value={historyFormData.intelligence} onChange={handleHistoryChange} />
                                                    <ModalInputField label="Nivel de Razonamiento" name="reasoningLevel" value={historyFormData.reasoningLevel} onChange={handleHistoryChange} />
                                                    <ModalInputField label="Porte y Actitud" name="postureAndAttitude" value={historyFormData.postureAndAttitude} onChange={handleHistoryChange} />
                                                </div>
                                            </div>
                                        )}

                                        {historyActiveTab === "academico" && (
                                            <div className="space-y-4">
                                                <div className="grid md:grid-cols-2 gap-4">
                                                    <ModalInputField label="Edad de Ingreso a la Escuela" name="schoolEntryAge" value={historyFormData.schoolEntryAge} onChange={handleHistoryChange} />
                                                    <ModalInputField label="Adaptación Inicial" name="initialAdaptation" value={historyFormData.initialAdaptation} onChange={handleHistoryChange} />
                                                    <ModalInputField label="Desempeño Académico / Laboral" name="academicPerformance" value={historyFormData.academicPerformance} onChange={handleHistoryChange} />
                                                    <ModalInputField label="Años Perdidos / Repetidos" name="lostYears" value={historyFormData.lostYears} onChange={handleHistoryChange} />
                                                    <ModalInputField label="Grado / Nivel de Estudios Actual" name="currentGrade" value={historyFormData.currentGrade} onChange={handleHistoryChange} />
                                                    <ModalInputField label="Materias / Áreas Fáciles y Difíciles" name="easyAndDifficultSubjects" value={historyFormData.easyAndDifficultSubjects} onChange={handleHistoryChange} />
                                                    <ModalInputField label="Horas de Estudio / Trabajo Diarias" name="dailyStudyTimeHours" value={historyFormData.dailyStudyTimeHours} onChange={handleHistoryChange} />
                                                </div>
                                            </div>
                                        )}

                                        {historyActiveTab === "conducta" && (
                                            <div className="space-y-4">
                                                <ModalInputField label="Factores del Ambiente Familiar" name="familyEnvironmentRelated" value={historyFormData.familyEnvironmentRelated} onChange={handleHistoryChange} />
                                                <ModalInputField label="Factores del Ambiente Social" name="socialEnvironmentRelated" value={historyFormData.socialEnvironmentRelated} onChange={handleHistoryChange} />
                                                <ModalInputField label="Factores del Ambiente Académico / Laboral" name="academicEnvironmentRelated" value={historyFormData.academicEnvironmentRelated} onChange={handleHistoryChange} />
                                                <ModalInputField label="Características Individuales Relevantes" name="individualCharacteristicsRelated" value={historyFormData.individualCharacteristicsRelated} onChange={handleHistoryChange} />
                                            </div>
                                        )}

                                        {historyActiveTab === "psicosexual" && (
                                            <div className="space-y-4">
                                                <div className="grid md:grid-cols-2 gap-4">
                                                    <ModalInputField label="Edad de Desarrollo" name="developmentAge" value={historyFormData.developmentAge} onChange={handleHistoryChange} />
                                                    <ModalInputField label="Identidad Sexual" name="sexualIdentity" value={historyFormData.sexualIdentity} onChange={handleHistoryChange} />
                                                    <ModalInputField label="Orientación Sexual" name="sexualOrientation" value={historyFormData.sexualOrientation} onChange={handleHistoryChange} />
                                                    <ModalInputField label="Edad de Inicio Vida Sexual" name="ageOfFirstSexualIntercourse" value={historyFormData.ageOfFirstSexualIntercourse} onChange={handleHistoryChange} />
                                                    <ModalInputField label="Métodos de Planificación Familiar" name="familyPlanningMethodsUse" value={historyFormData.familyPlanningMethodsUse} onChange={handleHistoryChange} />
                                                    <ModalInputField label="Antecedente de Abuso Sexual" name="hasBeenSexuallyAbused" value={historyFormData.hasBeenSexuallyAbused} onChange={handleHistoryChange} />
                                                    <ModalInputField label="Enfermedades de Transmisión Sexual" name="sexuallyTransmittedDiseases" value={historyFormData.sexuallyTransmittedDiseases} onChange={handleHistoryChange} />
                                                    <ModalInputField label="Madre / Padre Adolescente" name="teenageParent" value={historyFormData.teenageParent} onChange={handleHistoryChange} />
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* Footer Actions */}
                            <div className="p-5 border-t border-gray-100 bg-gray-50 flex flex-col sm:flex-row items-center justify-between gap-3 flex-shrink-0">
                                <div className="text-xs text-gray-500 font-medium text-center sm:text-left">
                                    <span>🔒 Los datos se guardan con cifrado de extremo a extremo (1 historia por paciente).</span>
                                </div>
                                <div className="flex items-center gap-3 w-full sm:w-auto">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => setShowHistoryModal(false)}
                                        disabled={historyIsSaving}
                                        className="flex-1 sm:flex-none rounded-xl h-11 px-5 text-sm"
                                    >
                                        Cancelar
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="primary"
                                        onClick={handleSaveHistory}
                                        disabled={historyIsSaving || historyIsLoading}
                                        isLoading={historyIsSaving}
                                        className={`flex-1 sm:flex-none rounded-xl h-11 px-6 text-sm font-bold shadow-lg ${
                                            isNewHistory 
                                                ? "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/25" 
                                                : "shadow-primary/20"
                                        }`}
                                    >
                                        <Save className="w-4 h-4 mr-1.5" />
                                        {isNewHistory ? "Crear Historia Clínica" : "Guardar Cambios"}
                                    </Button>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Modal de Nota de Evolución Ágil (Nivel 3) */}
            <AnimatePresence>
                {showEvolutionModal && evolutionModalAppointment && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm overflow-y-auto">
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.95, opacity: 0 }}
                            className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-glass-border space-y-6 my-8 max-h-[90vh] overflow-y-auto"
                        >
                            <div className="flex items-center justify-between pb-4 border-b border-glass-border">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h3 className="text-xl font-bold text-foreground">
                                            {evolutionFormData.id ? "Editar Nota de Evolución" : "Registrar Nota de Evolución"}
                                        </h3>
                                        <span className="bg-primary/10 text-primary text-xs font-bold px-2.5 py-0.5 rounded-full">
                                            Nivel 3
                                        </span>
                                    </div>
                                    <p className="text-foreground/50 text-xs mt-1">
                                        Paciente: {evolutionModalAppointment.patient?.person?.firstName} {evolutionModalAppointment.patient?.person?.lastName} | Servicio: {evolutionModalAppointment.therapyName || "Terapia"}
                                    </p>
                                </div>
                                <button
                                    onClick={() => setShowEvolutionModal(false)}
                                    className="p-2 text-foreground/40 hover:text-foreground hover:bg-secondary/10 rounded-xl transition-all"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            {evolutionIsLoading ? (
                                <div className="py-12 flex justify-center">
                                    <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    <div className="grid md:grid-cols-2 gap-4">
                                        <ModalInputField
                                            label="Número de Sesión"
                                            name="sessionNumber"
                                            value={String(evolutionFormData.sessionNumber)}
                                            onChange={(e: any) => setEvolutionFormData(prev => ({ ...prev, sessionNumber: Number(e.target.value) || 1 }))}
                                        />
                                        <ModalInputField
                                            label="Firma Profesional / Matrícula"
                                            name="professionalSignature"
                                            value={evolutionFormData.professionalSignature}
                                            onChange={(e: any) => setEvolutionFormData(prev => ({ ...prev, professionalSignature: e.target.value }))}
                                        />
                                    </div>

                                    <ModalTextAreaField
                                        label="1. Observaciones de la Sesión (Subjetivo del Paciente)"
                                        name="reasonForSession"
                                        value={evolutionFormData.reasonForSession}
                                        onChange={(e: any) => setEvolutionFormData(prev => ({ ...prev, reasonForSession: e.target.value }))}
                                        rows={3}
                                    />

                                    <ModalTextAreaField
                                        label="2. Intervenciones y Técnicas Aplicadas"
                                        name="interventions"
                                        value={evolutionFormData.interventions}
                                        onChange={(e: any) => setEvolutionFormData(prev => ({ ...prev, interventions: e.target.value }))}
                                        rows={2}
                                    />

                                    <ModalTextAreaField
                                        label="3. Examen Mental Focalizado (Cambios en afecto, pensamiento, etc.)"
                                        name="focusedMentalExam"
                                        value={evolutionFormData.focusedMentalExam}
                                        onChange={(e: any) => setEvolutionFormData(prev => ({ ...prev, focusedMentalExam: e.target.value }))}
                                        rows={2}
                                    />

                                    <ModalTextAreaField
                                        label="4. Apreciación Clínica / Evolución del Diagnóstico"
                                        name="evolution"
                                        value={evolutionFormData.evolution}
                                        onChange={(e: any) => setEvolutionFormData(prev => ({ ...prev, evolution: e.target.value }))}
                                        rows={2}
                                    />

                                    <ModalTextAreaField
                                        label="5. Tareas y Compromisos Asignados para la Casa"
                                        name="therapeuticPlan"
                                        value={evolutionFormData.therapeuticPlan}
                                        onChange={(e: any) => setEvolutionFormData(prev => ({ ...prev, therapeuticPlan: e.target.value }))}
                                        rows={2}
                                    />
                                </div>
                            )}

                            <div className="flex items-center justify-end gap-3 pt-4 border-t border-glass-border">
                                <Button
                                    variant="outline"
                                    onClick={() => setShowEvolutionModal(false)}
                                    className="rounded-xl h-11 px-5 text-sm"
                                >
                                    Cancelar
                                </Button>
                                <Button
                                    variant="primary"
                                    onClick={handleSaveEvolutionNote}
                                    isLoading={evolutionIsSaving}
                                    disabled={evolutionIsSaving || evolutionIsLoading}
                                    className="rounded-xl h-11 px-6 text-sm font-bold shadow-md shadow-primary/20"
                                >
                                    <Save className="w-4 h-4 mr-2" />
                                    {evolutionFormData.id ? "Guardar Cambios" : "Registrar Evolución"}
                                </Button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}

function ModalInputField({ label, name, value, onChange }: { label: string; name: string; value: string; onChange: any }) {
    return (
        <div className="space-y-1.5 flex flex-col">
            <label className="text-[11px] font-bold text-foreground/50 uppercase tracking-widest pl-1">{label}</label>
            <input
                type="text"
                name={name}
                value={value || ""}
                onChange={onChange}
                placeholder="---"
                className="bg-gray-50 border border-gray-200 focus:bg-white focus:border-primary/40 focus:ring-2 focus:ring-primary/10 rounded-xl px-4 py-2.5 text-sm outline-none transition-all"
            />
        </div>
    );
}

function ModalTextAreaField({ label, name, value, onChange, rows = 3 }: { label: string; name: string; value: string; onChange: any; rows?: number }) {
    return (
        <div className="space-y-1.5 flex flex-col w-full">
            <label className="text-[11px] font-bold text-foreground/50 uppercase tracking-widest pl-1">{label}</label>
            <textarea
                name={name}
                value={value || ""}
                onChange={onChange}
                rows={rows}
                placeholder="Describe los hallazgos aquí..."
                className="bg-gray-50 border border-gray-200 focus:bg-white focus:border-primary/40 focus:ring-2 focus:ring-primary/10 rounded-xl px-4 py-2.5 text-sm outline-none transition-all resize-none w-full"
            />
        </div>
    );
}
