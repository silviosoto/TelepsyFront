"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
    FileText, Save, ArrowLeft, History, Heart, Activity,
    BookOpen, Shield, Brain, Info, Stethoscope, PlusCircle,
    Calendar, CheckCircle2, Clock, Sparkles, ChevronDown, ChevronUp,
    Layers, UserCheck, AlertCircle, RefreshCw, User, Download, Printer,
    CheckSquare, Square
} from "lucide-react";
import { Button } from "@/components/Button";
import { clinicalHistoryService, ServiceAttentionRecord, EvolutionNote } from "@/services/clinical-history.service";
import { patientService } from "@/services/patient.service";
import { psychologistService } from "@/services/psychologist.service";
import { printClinicalDocument } from "@/lib/clinical-export";
import { fetchClient } from "@/lib/api-client";
import { toast } from "sonner";
import { format } from "date-fns";
import { es } from "date-fns/locale";

export default function ClinicalHistoryPage() {
    const params = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();
    const patientId = Number(params.id);
    const requestedTherapyId = Number(searchParams.get("therapyId"));
    const requestedAppointmentId = Number(searchParams.get("appointmentId"));

    // Main Top-Level Tab: "historia" (Nivel 1) | "atenciones" (Niveles 2 y 3)
    const initialTab = searchParams.get("tab") === "atenciones" ? "atenciones" : "historia";
    const [mainTab, setMainTab] = useState<"historia" | "atenciones">(initialTab);

    // Patient & Psychologist info state
    const [patientInfo, setPatientInfo] = useState<{
        id: number;
        fullName: string;
        documentType?: string;
        documentNumber?: string;
        email?: string;
        phone?: string;
        gender?: string;
        birthDate?: string;
        city?: string;
        address?: string;
        occupation?: string;
        emergencyContact?: string;
    } | null>(null);
    const [psychologistInfo, setPsychologistInfo] = useState<{ fullName?: string; documentNumber?: string; specialization?: string } | null>(null);

    // Export Modal State
    const [showExportModal, setShowExportModal] = useState(false);
    const [exportOptions, setExportOptions] = useState({
        includeHistory: true,
        includeServiceRecord: true,
        includeEvolutionNotes: true
    });

    // ========================================================
    // NIVEL 1: HISTORIA CLÍNICA (ESTADOS)
    // ========================================================
    const [isLoadingHistory, setIsLoadingHistory] = useState(true);
    const [isSavingHistory, setIsSavingHistory] = useState(false);
    const [activeHistorySection, setActiveHistorySection] = useState("personales");

    const [historyData, setHistoryData] = useState<any>({
        // Salud mental personal y familiar
        cognitiveDisability: "", epilepsy: "", hereditaryFamilyDiseases: "", psychoactiveSubstanceConsumption: "",
        alcoholConsumption: "", mentalHealthDiagnosis: "", suicideAttempts: "", traumaticEvents: "",
        isMedicated: "", selfHarmHistory: "", psychiatricHospitalizations: "", mentalHealthObservations: "",
        // Historia académica
        schoolEntryAge: "", initialAdaptation: "", academicPerformance: "", lostYears: "", currentGrade: "",
        easyAndDifficultSubjects: "", dailyStudyTimeHours: "",
        // Desarrollo psicosexual
        developmentAge: "", sexualIdentity: "", sexualOrientation: "", ageOfFirstSexualIntercourse: "",
        familyPlanningMethodsUse: "", hasBeenSexuallyAbused: "", sexuallyTransmittedDiseases: "", teenageParent: ""
    });

    // ========================================================
    // NIVEL 2 Y 3: REGISTROS DE ATENCIÓN Y NOTAS DE EVOLUCIÓN
    // ========================================================
    const [serviceRecords, setServiceRecords] = useState<ServiceAttentionRecord[]>([]);
    const [selectedServiceRecord, setSelectedServiceRecord] = useState<ServiceAttentionRecord | null>(null);
    const [isLoadingRecords, setIsLoadingRecords] = useState(true);
    const [isSavingRecord, setIsSavingRecord] = useState(false);

    // Subtab inside a selected service: "valoracion" (Nivel 2) | "evoluciones" (Nivel 3)
    const [serviceSubTab, setServiceSubTab] = useState<"valoracion" | "evoluciones">("valoracion");
    const [activeEvaluationSection, setActiveEvaluationSection] = useState("fisico");

    // Modal state for starting a new therapy process
    const [showNewServiceModal, setShowNewServiceModal] = useState(false);
    const [availableTherapies, setAvailableTherapies] = useState<any[]>([]);
    const [selectedTherapyId, setSelectedTherapyId] = useState<number | "">("");
    const [isCreatingService, setIsCreatingService] = useState(false);

    // Nivel 3 Evolution Notes State
    const [evolutionNotes, setEvolutionNotes] = useState<EvolutionNote[]>([]);
    const [isLoadingNotes, setIsLoadingNotes] = useState(false);
    const [showEvolutionModal, setShowEvolutionModal] = useState(false);
    const [isSavingEvolution, setIsSavingEvolution] = useState(false);
    const [currentEvolution, setCurrentEvolution] = useState<Partial<EvolutionNote>>({
        sessionNumber: 1,
        reasonForSession: "",
        interventions: "",
        focusedMentalExam: "",
        evolution: "",
        therapeuticPlan: "",
        professionalSignature: ""
    });

    // ========================================================
    // EFECTOS DE CARGA INICIAL
    // ========================================================
    useEffect(() => {
        if (!patientId) return;

        // Cargar Historia Clínica (Nivel 1)
        const loadHistory = async () => {
            try {
                setIsLoadingHistory(true);
                const data = await clinicalHistoryService.getClinicalHistory(patientId);
                if (data && Object.keys(data).length > 0) {
                    setHistoryData((prev: any) => ({ ...prev, ...data }));
                }
            } catch (error) {
                console.error("Error loading clinical history:", error);
                toast.error("Error al cargar la Historia Clínica base");
            } finally {
                setIsLoadingHistory(false);
            }
        };

        // Cargar Registros de Atención por Servicio (Nivel 2)
        const loadServiceRecords = async () => {
            try {
                setIsLoadingRecords(true);
                const records = await clinicalHistoryService.getServiceAttentionRecords(patientId);
                setServiceRecords(records);
                if (records.length > 0) {
                    const reqServiceId = Number(searchParams.get("serviceId"));
                    const requestedMatch = requestedTherapyId
                        ? records.find(r => r.therapyId === requestedTherapyId)
                        : null;
                    const matched = records.find(r => r.id === reqServiceId)
                        || requestedMatch
                        || (!requestedTherapyId ? records[0] : null);
                    setSelectedServiceRecord(matched);
                    if (requestedTherapyId && !requestedMatch) {
                        await handleOpenNewServiceModal();
                    }
                } else if (requestedTherapyId) {
                    await handleOpenNewServiceModal();
                }
            } catch (error) {
                console.error("Error loading service attention records:", error);
            } finally {
                setIsLoadingRecords(false);
            }
        };

        // Cargar datos del paciente
        const loadPatient = async () => {
            try {
                const data = await patientService.getPatientById(patientId);
                if (data && data.fullName) {
                    setPatientInfo(data);
                }
            } catch (error) {
                console.error("Error loading patient info:", error);
            }
        };

        // Cargar datos del psicólogo logueado
        const loadPsychologist = async () => {
            try {
                const storedUser = localStorage.getItem("user");
                if (storedUser) {
                    const user = JSON.parse(storedUser);
                    const psyProfile = await psychologistService.getPsychologistByUserId(user.id);
                    if (psyProfile) {
                        setPsychologistInfo({
                            fullName: `${psyProfile.firstName} ${psyProfile.lastName}`.trim() || "Profesional Asignado",
                            documentNumber: psyProfile.licenseNumber || psyProfile.documentNumber || "",
                            specialization: psyProfile.specialization || "Psicología Clínica"
                        });
                    }
                }
            } catch (err) {
                console.error("Error loading psychologist info:", err);
            }
        };

        loadPatient();
        loadPsychologist();
        loadHistory();
        loadServiceRecords();
    }, [patientId]);

    // Cargar Notas de Evolución cuando cambia el servicio seleccionado
    useEffect(() => {
        if (!selectedServiceRecord) {
            setEvolutionNotes([]);
            return;
        }

        const loadNotes = async () => {
            try {
                setIsLoadingNotes(true);
                const notes = await clinicalHistoryService.getEvolutionNotesForRecord(selectedServiceRecord.id);
                setEvolutionNotes(notes);
            } catch (error) {
                console.error("Error loading evolution notes:", error);
            } finally {
                setIsLoadingNotes(false);
            }
        };

        loadNotes();
    }, [selectedServiceRecord?.id]);

    // ========================================================
    // MANEJADORES DE NIVEL 1: HISTORIA CLÍNICA
    // ========================================================
    const handleHistoryChange = (e: React.ChangeEvent<HTMLTextAreaElement | HTMLInputElement>) => {
        const { name, value } = e.target;
        setHistoryData((prev: any) => ({ ...prev, [name]: value }));
    };

    const handleSaveHistory = async () => {
        setIsSavingHistory(true);
        try {
            await clinicalHistoryService.updateClinicalHistory(patientId, historyData);
            toast.success("Historia Clínica guardada correctamente");
        } catch (error) {
            console.error("Error saving history:", error);
            toast.error("Error al guardar la Historia Clínica");
        } finally {
            setIsSavingHistory(false);
        }
    };

    // ========================================================
    // MANEJADORES DE NIVEL 2: VALORACIÓN INICIAL
    // ========================================================
    const handleEvaluationFieldChange = (section: "physicalExam" | "relatedFactors" | "mentalStateExam" | "initialConcept", field: string, value: string) => {
        if (!selectedServiceRecord) return;
        setSelectedServiceRecord(prev => {
            if (!prev) return null;
            return {
                ...prev,
                [section]: {
                    ...(prev as any)[section],
                    [field]: value
                }
            };
        });
    };

    const handleSaveServiceEvaluation = async () => {
        if (!selectedServiceRecord) return;
        setIsSavingRecord(true);
        try {
            const updated = await clinicalHistoryService.updateServiceAttentionRecord(selectedServiceRecord.id, {
                status: selectedServiceRecord.status,
                physicalExam: selectedServiceRecord.physicalExam,
                relatedFactors: selectedServiceRecord.relatedFactors,
                mentalStateExam: selectedServiceRecord.mentalStateExam,
                initialConcept: selectedServiceRecord.initialConcept
            });
            setSelectedServiceRecord(updated);
            setServiceRecords(prev => prev.map(r => r.id === updated.id ? updated : r));
            toast.success(`Valoración de ${selectedServiceRecord.therapyName} guardada exitosamente`);
        } catch (error) {
            console.error("Error updating service record:", error);
            toast.error("Error al guardar la valoración del servicio");
        } finally {
            setIsSavingRecord(false);
        }
    };

    // Modal para abrir nuevo servicio terapéutico
    const handleOpenNewServiceModal = async () => {
        try {
            const therapies = await fetchClient<any[]>("/Therapy");
            const available = therapies || [];
            setAvailableTherapies(available);
            const requestedTherapy = available.find((therapy) => therapy.id === requestedTherapyId);
            if (requestedTherapyId && !requestedTherapy) {
                toast.error("No se encontró el servicio asociado a esta cita");
                return;
            }
            setSelectedTherapyId(requestedTherapy?.id ?? (available.length > 0 ? available[0].id : ""));
            setShowNewServiceModal(true);
        } catch (error) {
            toast.error("No se pudieron cargar las terapias disponibles");
        }
    };

    const handleCreateServiceRecord = async () => {
        if (!selectedTherapyId) {
            toast.error("Por favor selecciona un tipo de terapia");
            return;
        }

        setIsCreatingService(true);
        try {
            const created = await clinicalHistoryService.createServiceAttentionRecord({
                patientId,
                therapyId: Number(selectedTherapyId),
                initialAppointmentId: requestedAppointmentId || undefined,
                status: "EnTratamiento",
                physicalExam: { lacerations: "", hematomas: "", burns: "", scars: "", fractures: "", physicalObservations: "" },
                relatedFactors: { familyEnvironmentRelated: "", socialEnvironmentRelated: "", academicEnvironmentRelated: "", individualCharacteristicsRelated: "" },
                mentalStateExam: { consciousnessLevel: "", attention: "", sensoryPerception: "", affect: "", language: "", orientation: "", sleep: "", thought: "", motorConduct: "", memory: "", feedingPattern: "", intelligence: "", reasoningLevel: "", postureAndAttitude: "" },
                initialConcept: { analysis: "", mainDiagnosis: "", treatmentPlan: "", objectives: "", recommendations: "", commitments: "" }
            });

            setServiceRecords(prev => [created, ...prev]);
            setSelectedServiceRecord(created);
            setShowNewServiceModal(false);
            setMainTab("atenciones");
            setServiceSubTab("valoracion");
            toast.success(`Proceso de ${created.therapyName} iniciado correctamente`);
        } catch (error) {
            console.error("Error creating service record:", error);
            toast.error("Error al iniciar el proceso de servicio");
        } finally {
            setIsCreatingService(false);
        }
    };

    // ========================================================
    // MANEJADORES DE NIVEL 3: NOTAS DE EVOLUCIÓN
    // ========================================================
    const handleOpenNewEvolutionModal = () => {
        if (!selectedServiceRecord) {
            toast.error("Debes seleccionar un proceso terapéutico primero");
            return;
        }
        setCurrentEvolution({
            patientId,
            serviceAttentionRecordId: selectedServiceRecord.id,
            sessionNumber: evolutionNotes.length + 1,
            reasonForSession: "",
            interventions: "",
            focusedMentalExam: "",
            evolution: "",
            therapeuticPlan: "",
            professionalSignature: ""
        });
        setShowEvolutionModal(true);
    };

    const handleEditEvolution = (note: EvolutionNote) => {
        setCurrentEvolution(note);
        setShowEvolutionModal(true);
    };

    const handleSaveEvolution = async () => {
        if (!selectedServiceRecord) return;
        if (!currentEvolution.reasonForSession?.trim()) {
            toast.error("El motivo/observaciones de la sesión son obligatorios");
            return;
        }

        setIsSavingEvolution(true);
        try {
            const payload: any = {
                ...currentEvolution,
                patientId,
                serviceAttentionRecordId: selectedServiceRecord.id,
                sessionNumber: Number(currentEvolution.sessionNumber) || 1
            };

            if (currentEvolution.id) {
                // Actualizar
                await clinicalHistoryService.updateEvolutionNote(currentEvolution.id, payload);
                setEvolutionNotes(prev => prev.map(n => n.id === currentEvolution.id ? { ...n, ...payload } : n));
                toast.success("Nota de evolución actualizada correctamente");
            } else {
                // Crear
                const res = await clinicalHistoryService.createEvolutionNote(payload);
                setEvolutionNotes(prev => [...prev, res.note || { ...payload, id: res.noteId, date: new Date().toISOString() }]);
                toast.success("Nota de evolución agregada al servicio");
            }

            setShowEvolutionModal(false);
        } catch (error) {
            console.error("Error saving evolution note:", error);
            toast.error("Error al guardar la nota de evolución");
        } finally {
            setIsSavingEvolution(false);
        }
    };

    // Secciones de navegación
    const historySections = [
        { id: "personales", label: "Datos Personales y de Identificación", icon: User },
        { id: "mental", label: "Salud Mental Personal y Familiar", icon: Heart },
        { id: "academico", label: "Historia Académica", icon: BookOpen },
        { id: "psicosexual", label: "Desarrollo Psicosexual", icon: Shield },
    ];

    const evaluationSections = [
        { id: "fisico", label: "Signos Somáticos / Físicos", icon: Stethoscope },
        { id: "conducta", label: "Factores Relacionados", icon: Activity },
        { id: "examen", label: "Examen Mental Completo", icon: Brain },
        { id: "concepto", label: "Concepto de Ingreso", icon: Info },
    ];

    if (isLoadingHistory && isLoadingRecords) {
        return (
            <div className="flex h-[60vh] items-center justify-center">
                <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
            </div>
        );
    }

    return (
        <div className="space-y-6 pb-24">
            {/* Cabecera Principal */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white rounded-3xl p-6 shadow-sm border border-glass-border">
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => router.back()}
                        className="p-2.5 hover:bg-secondary/10 rounded-2xl transition-colors text-foreground/50 hover:text-foreground"
                    >
                        <ArrowLeft className="w-6 h-6" />
                    </button>
                    <div>
                        <div className="flex items-center gap-3">
                            <h1 className="text-2xl md:text-3xl font-extrabold text-foreground tracking-tight">Expediente Clínico</h1>
                            <span className="bg-primary/10 text-primary text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider flex items-center gap-1.5">
                                <User className="w-3.5 h-3.5" />
                                {patientInfo?.fullName || `Paciente #${patientId}`}
                            </span>
                        </div>
                        <p className="text-foreground/50 text-sm mt-0.5">
                            {patientInfo?.documentNumber ? `Doc: ${patientInfo.documentNumber} • ` : ""}
                            Gestión integral de Historia Clínica y Registros de Atención por Servicio
                        </p>
                    </div>
                </div>

                {/* Acciones principales */}
                <div className="flex flex-wrap items-center gap-3.5">
                    <Button
                        variant="outline"
                        onClick={() => setShowExportModal(true)}
                        className="rounded-2xl h-12 px-6 border-glass-border hover:bg-secondary/10 text-sm font-bold flex items-center gap-2.5 shadow-sm whitespace-nowrap transition-all"
                    >
                        <Download className="w-4 h-4 text-primary shrink-0" />
                        <span>Descargar / Imprimir</span>
                    </Button>

                    {mainTab === "historia" ? (
                        <Button
                            variant="primary"
                            onClick={handleSaveHistory}
                            isLoading={isSavingHistory}
                            className="rounded-2xl h-12 px-7 shadow-md shadow-primary/20 text-sm font-bold flex items-center gap-2.5 whitespace-nowrap transition-all"
                        >
                            <Save className="w-4 h-4 shrink-0" />
                            <span>Guardar Historia Clínica</span>
                        </Button>
                    ) : (
                        selectedServiceRecord && serviceSubTab === "valoracion" && (
                            <Button
                                variant="primary"
                                onClick={handleSaveServiceEvaluation}
                                isLoading={isSavingRecord}
                                className="rounded-2xl h-12 px-7 shadow-md shadow-primary/20 text-sm font-bold flex items-center gap-2.5 whitespace-nowrap transition-all"
                            >
                                <Save className="w-4 h-4 shrink-0" />
                                <span>Guardar Valoración</span>
                            </Button>
                        )
                    )}
                </div>
            </div>

            {/* Pestañas Principales Superiores (Nivel 1 vs Niveles 2 y 3) */}
            <div className="flex items-center gap-2 p-1.5 bg-secondary/10 rounded-2xl max-w-xl">
                <button
                    onClick={() => setMainTab("historia")}
                    className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm transition-all ${mainTab === "historia"
                            ? "bg-white text-primary shadow-sm scale-[1.01]"
                            : "text-foreground/60 hover:text-foreground"
                        }`}
                >
                    <FileText className="w-4 h-4" />
                    1. Historia Clínica
                </button>
                <button
                    onClick={() => setMainTab("atenciones")}
                    className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm transition-all ${mainTab === "atenciones"
                            ? "bg-white text-primary shadow-sm scale-[1.01]"
                            : "text-foreground/60 hover:text-foreground"
                        }`}
                >
                    <Layers className="w-4 h-4" />
                    2. Registros de Atención por Servicio
                </button>
            </div>

            {/* ========================================================================= */}
            {/* VISTA 1: HISTORIA CLÍNICA (NIVEL 1) */}
            {/* ========================================================================= */}
            {mainTab === "historia" && (
                <div className="grid lg:grid-cols-4 gap-8">
                    {/* Barra lateral de secciones de Historia Clínica */}
                    <div className="lg:col-span-1 space-y-2">
                        <div className="bg-primary/5 p-4 rounded-2xl border border-primary/10 mb-4 text-xs text-foreground/70 leading-relaxed">
                            <span className="font-bold text-primary block mb-1">Ficha Permanente del Paciente</span>
                            Reúne los antecedentes de vida del usuario que sirven de consulta permanente para cualquier servicio o profesional.
                            <Button
                                variant="outline"
                                onClick={() => {
                                    printClinicalDocument({
                                        patient: {
                                            id: patientId,
                                            fullName: patientInfo?.fullName || `Paciente #${patientId}`,
                                            documentNumber: patientInfo?.documentNumber,
                                            email: patientInfo?.email,
                                            phone: patientInfo?.phone,
                                            gender: patientInfo?.gender,
                                            birthDate: patientInfo?.birthDate,
                                            city: patientInfo?.city,
                                            address: patientInfo?.address,
                                            occupation: patientInfo?.occupation,
                                            emergencyContact: patientInfo?.emergencyContact
                                        },
                                        psychologist: psychologistInfo,
                                        historyData,
                                        options: { includeHistory: true, includeServiceRecord: false, includeEvolutionNotes: false }
                                    });
                                }}
                                className="w-full rounded-xl h-9 text-xs font-bold border-primary/20 text-primary hover:bg-primary/10 flex items-center justify-center gap-1.5 mt-3"
                            >
                                <Download className="w-3.5 h-3.5" /> Descargar Hoja de Vida (PDF)
                            </Button>
                        </div>

                        {historySections.map((section) => {
                            const Icon = section.icon;
                            return (
                                <button
                                    key={section.id}
                                    onClick={() => setActiveHistorySection(section.id)}
                                    className={`w-full flex items-center gap-3 px-5 py-4 rounded-2xl transition-all font-bold text-sm text-left ${activeHistorySection === section.id
                                            ? "bg-primary text-white shadow-md shadow-primary/20 scale-[1.02]"
                                            : "bg-white text-foreground/60 hover:bg-secondary/10"
                                        }`}
                                >
                                    <Icon className="w-5 h-5 shrink-0" />
                                    <span>{section.label}</span>
                                </button>
                            );
                        })}
                    </div>

                    {/* Contenido de Historia Clínica */}
                    <div className="lg:col-span-3">
                        <motion.div
                            key={activeHistorySection}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="bg-white rounded-[2rem] p-8 shadow-sm border border-glass-border min-h-[500px]"
                        >
                            {activeHistorySection === "personales" && (
                                <div className="space-y-6">
                                    <SectionHeader
                                        title="Datos Personales y de Identificación"
                                        subtitle="Ficha demográfica, datos de contacto y filiación del paciente"
                                    />

                                    <div className="bg-secondary/5 rounded-3xl p-6 md:p-8 border border-glass-border space-y-6">
                                        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 pb-6 border-b border-glass-border">
                                            <div className="w-20 h-20 rounded-3xl bg-primary/10 text-primary flex items-center justify-center font-bold text-3xl shadow-sm shrink-0">
                                                <User className="w-10 h-10" />
                                            </div>
                                            <div className="text-center sm:text-left space-y-1.5 flex-1">
                                                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                                                    <h3 className="text-2xl font-bold text-foreground">{patientInfo?.fullName || `Paciente #${patientId}`}</h3>
                                                    <span className="bg-primary/10 text-primary text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                                                        Paciente #{patientId}
                                                    </span>
                                                    <span className="bg-emerald-500/10 text-emerald-600 text-xs font-bold px-3 py-1 rounded-full">
                                                        Activo
                                                    </span>
                                                </div>
                                                <p className="text-foreground/50 text-sm">
                                                    {patientInfo?.documentType ? `${patientInfo.documentType}: ` : "Doc: "}
                                                    <strong className="text-foreground/80">{patientInfo?.documentNumber || "No registrado"}</strong> • {patientInfo?.gender || "Género no registrado"} • {patientInfo?.city || "Colombia"}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                                            <div className="bg-white p-4 rounded-2xl border border-glass-border space-y-1">
                                                <span className="text-[11px] font-bold text-foreground/40 uppercase tracking-widest block">Nombres y Apellidos</span>
                                                <p className="text-sm font-bold text-foreground">{patientInfo?.fullName || "No registrado"}</p>
                                            </div>

                                            <div className="bg-white p-4 rounded-2xl border border-glass-border space-y-1">
                                                <span className="text-[11px] font-bold text-foreground/40 uppercase tracking-widest block">Documento de Identidad</span>
                                                <p className="text-sm font-bold text-foreground">
                                                    {patientInfo?.documentType ? `${patientInfo.documentType} ` : ""}{patientInfo?.documentNumber || "No registrado"}
                                                </p>
                                            </div>

                                            <div className="bg-white p-4 rounded-2xl border border-glass-border space-y-1">
                                                <span className="text-[11px] font-bold text-foreground/40 uppercase tracking-widest block">Fecha de Nacimiento</span>
                                                <p className="text-sm font-bold text-foreground">
                                                    {patientInfo?.birthDate ? format(new Date(patientInfo.birthDate), "dd 'de' MMMM, yyyy", { locale: es }) : "No registrada"}
                                                </p>
                                            </div>

                                            <div className="bg-white p-4 rounded-2xl border border-glass-border space-y-1">
                                                <span className="text-[11px] font-bold text-foreground/40 uppercase tracking-widest block">Género / Sexo</span>
                                                <p className="text-sm font-bold text-foreground">{patientInfo?.gender || "No registrado"}</p>
                                            </div>

                                            <div className="bg-white p-4 rounded-2xl border border-glass-border space-y-1">
                                                <span className="text-[11px] font-bold text-foreground/40 uppercase tracking-widest block">Ocupación / Profesión</span>
                                                <p className="text-sm font-bold text-foreground">{patientInfo?.occupation || "No registrada"}</p>
                                            </div>

                                            <div className="bg-white p-4 rounded-2xl border border-glass-border space-y-1">
                                                <span className="text-[11px] font-bold text-foreground/40 uppercase tracking-widest block">Teléfono / Celular</span>
                                                <p className="text-sm font-bold text-foreground">{patientInfo?.phone || "No registrado"}</p>
                                            </div>

                                            <div className="bg-white p-4 rounded-2xl border border-glass-border space-y-1">
                                                <span className="text-[11px] font-bold text-foreground/40 uppercase tracking-widest block">Correo Electrónico</span>
                                                <p className="text-sm font-bold text-foreground truncate">{patientInfo?.email || "No registrado"}</p>
                                            </div>

                                            <div className="bg-white p-4 rounded-2xl border border-glass-border space-y-1">
                                                <span className="text-[11px] font-bold text-foreground/40 uppercase tracking-widest block">Ciudad de Residencia</span>
                                                <p className="text-sm font-bold text-foreground">{patientInfo?.city || "No registrada"}</p>
                                            </div>

                                            <div className="bg-white p-4 rounded-2xl border border-glass-border space-y-1">
                                                <span className="text-[11px] font-bold text-foreground/40 uppercase tracking-widest block">Dirección</span>
                                                <p className="text-sm font-bold text-foreground">{patientInfo?.address || "No registrada"}</p>
                                            </div>

                                            <div className="md:col-span-2 lg:col-span-3 bg-white p-4 rounded-2xl border border-glass-border space-y-1">
                                                <span className="text-[11px] font-bold text-foreground/40 uppercase tracking-widest block">Contacto de Emergencia</span>
                                                <p className="text-sm font-bold text-foreground">{patientInfo?.emergencyContact || "No registrado"}</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {activeHistorySection === "mental" && (
                                <div className="space-y-6">
                                    <SectionHeader title="Salud Mental Personal y Familiar" subtitle="Antecedentes patológicos, familiares y consumo" />
                                    <div className="grid md:grid-cols-2 gap-4">
                                        <InputField label="Discapacidad Cognitiva" name="cognitiveDisability" value={historyData.cognitiveDisability} onChange={handleHistoryChange} />
                                        <InputField label="Epilepsia" name="epilepsy" value={historyData.epilepsy} onChange={handleHistoryChange} />
                                        <InputField label="Enfermedades Hereditarias / Familiares" name="hereditaryFamilyDiseases" value={historyData.hereditaryFamilyDiseases} onChange={handleHistoryChange} />
                                        <InputField label="Consumo SPA (Sustancias)" name="psychoactiveSubstanceConsumption" value={historyData.psychoactiveSubstanceConsumption} onChange={handleHistoryChange} />
                                        <InputField label="Consumo de Alcohol" name="alcoholConsumption" value={historyData.alcoholConsumption} onChange={handleHistoryChange} />
                                        <InputField label="Diagnósticos Previos Salud Mental" name="mentalHealthDiagnosis" value={historyData.mentalHealthDiagnosis} onChange={handleHistoryChange} />
                                        <InputField label="Intentos de Suicidio" name="suicideAttempts" value={historyData.suicideAttempts} onChange={handleHistoryChange} />
                                        <InputField label="Eventos Traumáticos" name="traumaticEvents" value={historyData.traumaticEvents} onChange={handleHistoryChange} />
                                        <InputField label="Medicación Actual" name="isMedicated" value={historyData.isMedicated} onChange={handleHistoryChange} />
                                        <InputField label="Antecedentes de Autolesión" name="selfHarmHistory" value={historyData.selfHarmHistory} onChange={handleHistoryChange} />
                                        <InputField label="Hospitalizaciones Psiquiátricas" name="psychiatricHospitalizations" value={historyData.psychiatricHospitalizations} onChange={handleHistoryChange} />
                                    </div>
                                    <TextAreaField label="Observaciones de Salud Mental" name="mentalHealthObservations" value={historyData.mentalHealthObservations} onChange={handleHistoryChange} />
                                </div>
                            )}

                            {activeHistorySection === "academico" && (
                                <div className="space-y-6">
                                    <SectionHeader title="Historia Académica" subtitle="Evolución educativa y rendimiento escolar" />
                                    <div className="grid md:grid-cols-2 gap-4">
                                        <InputField label="Edad Ingreso Escuela" name="schoolEntryAge" value={historyData.schoolEntryAge} onChange={handleHistoryChange} />
                                        <InputField label="Adaptación Inicial" name="initialAdaptation" value={historyData.initialAdaptation} onChange={handleHistoryChange} />
                                        <InputField label="Desempeño Académico" name="academicPerformance" value={historyData.academicPerformance} onChange={handleHistoryChange} />
                                        <InputField label="Años Repetidos" name="lostYears" value={historyData.lostYears} onChange={handleHistoryChange} />
                                        <InputField label="Curso / Grado Actual" name="currentGrade" value={historyData.currentGrade} onChange={handleHistoryChange} />
                                        <InputField label="Materias de Mayor y Menor Facilidad" name="easyAndDifficultSubjects" value={historyData.easyAndDifficultSubjects} onChange={handleHistoryChange} />
                                        <InputField label="Tiempo Diario de Estudio (Horas)" name="dailyStudyTimeHours" value={historyData.dailyStudyTimeHours} onChange={handleHistoryChange} />
                                    </div>
                                </div>
                            )}

                            {activeHistorySection === "psicosexual" && (
                                <div className="space-y-6">
                                    <SectionHeader title="Desarrollo Psicosexual" subtitle="Historial de desarrollo, identidad y salud sexual" />
                                    <div className="grid md:grid-cols-2 gap-4">
                                        <InputField label="Edad de Desarrollo" name="developmentAge" value={historyData.developmentAge} onChange={handleHistoryChange} />
                                        <InputField label="Identidad Sexual" name="sexualIdentity" value={historyData.sexualIdentity} onChange={handleHistoryChange} />
                                        <InputField label="Orientación Sexual" name="sexualOrientation" value={historyData.sexualOrientation} onChange={handleHistoryChange} />
                                        <InputField label="Edad Inicio Vida Sexual" name="ageOfFirstSexualIntercourse" value={historyData.ageOfFirstSexualIntercourse} onChange={handleHistoryChange} />
                                        <InputField label="Uso Métodos Planificación" name="familyPlanningMethodsUse" value={historyData.familyPlanningMethodsUse} onChange={handleHistoryChange} />
                                        <InputField label="Antecedentes de Abuso Sexual" name="hasBeenSexuallyAbused" value={historyData.hasBeenSexuallyAbused} onChange={handleHistoryChange} />
                                        <InputField label="Enfermedades de Transmisión Sexual (ETS)" name="sexuallyTransmittedDiseases" value={historyData.sexuallyTransmittedDiseases} onChange={handleHistoryChange} />
                                        <InputField label="Maternidad / Paternidad Adolescente" name="teenageParent" value={historyData.teenageParent} onChange={handleHistoryChange} />
                                    </div>
                                </div>
                            )}
                        </motion.div>
                    </div>
                </div>
            )}

            {/* ========================================================================= */}
            {/* VISTA 2: REGISTROS DE ATENCIÓN Y NOTAS DE EVOLUCIÓN (NIVELES 2 Y 3) */}
            {/* ========================================================================= */}
            {mainTab === "atenciones" && (
                <div className="space-y-6">
                    {/* Selector de Proceso / Servicio */}
                    <div className="bg-white rounded-3xl p-6 shadow-sm border border-glass-border flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="flex-1">
                            <label className="text-[11px] font-bold text-foreground/40 uppercase tracking-widest pl-1 block mb-2">
                                Proceso Terapéutico Seleccionado
                            </label>

                            {serviceRecords.length === 0 ? (
                                <p className="text-foreground/50 text-sm italic">El paciente no tiene ningún proceso de servicio abierto todavía.</p>
                            ) : (
                                <div className="flex flex-wrap items-center gap-2">
                                    {serviceRecords.map((record) => {
                                        const isSelected = selectedServiceRecord?.id === record.id;
                                        return (
                                            <button
                                                key={record.id}
                                                onClick={() => setSelectedServiceRecord(record)}
                                                className={`px-4 py-2.5 rounded-2xl font-bold text-sm transition-all flex items-center gap-2 ${isSelected
                                                        ? "bg-primary text-white shadow-md shadow-primary/20 scale-[1.02]"
                                                        : "bg-secondary/10 text-foreground/70 hover:bg-secondary/20"
                                                    }`}
                                            >
                                                <span>{record.therapyName}</span>
                                                <span className={`text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider ${isSelected ? "bg-white/20 text-white" : "bg-emerald-500/10 text-emerald-600"
                                                    }`}>
                                                    {record.status}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        <Button
                            onClick={handleOpenNewServiceModal}
                            variant="outline"
                            className="rounded-2xl h-11 px-5 border-primary/20 text-primary hover:bg-primary/5 font-bold shrink-0"
                        >
                            <PlusCircle className="w-4 h-4 mr-2" /> Iniciar Nuevo Proceso de Servicio
                        </Button>
                    </div>

                    {/* Si no hay servicio seleccionado */}
                    {serviceRecords.length === 0 ? (
                        <div className="bg-white rounded-[2rem] p-12 text-center border border-dashed border-glass-border space-y-4">
                            <div className="w-16 h-16 rounded-3xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
                                <Layers className="w-8 h-8" />
                            </div>
                            <h3 className="text-xl font-bold text-foreground">Comienza una Valoración de Servicio</h3>
                            <p className="text-foreground/50 max-w-md mx-auto text-sm">
                                Cada vez que el paciente inicia una terapia (ej. Terapia de Pareja, Manejo de Duelo, Terapia Individual),
                                se abre su Registro de Atención con valoración inicial y seguimiento ágil por sesión.
                            </p>
                            <Button
                                onClick={handleOpenNewServiceModal}
                                variant="primary"
                                className="rounded-2xl h-12 px-8 shadow-md shadow-primary/20 font-bold"
                            >
                                <PlusCircle className="w-4 h-4 mr-2" /> Abrir Primer Registro de Atención
                            </Button>
                        </div>
                    ) : selectedServiceRecord && (
                        <div className="space-y-6">
                            {/* Navegación interna del Servicio: Valoración Inicial vs Notas de Evolución */}
                            <div className="flex border-b border-glass-border gap-8 px-2">
                                <button
                                    onClick={() => setServiceSubTab("valoracion")}
                                    className={`pb-4 font-bold text-base transition-all relative ${serviceSubTab === "valoracion"
                                            ? "text-primary"
                                            : "text-foreground/40 hover:text-foreground/70"
                                        }`}
                                >
                                    Valoración Inicial de Ingreso (Nivel 2)
                                    {serviceSubTab === "valoracion" && (
                                        <motion.div layoutId="subTabIndicator" className="absolute bottom-0 left-0 right-0 h-1 bg-primary rounded-full" />
                                    )}
                                </button>
                                <button
                                    onClick={() => setServiceSubTab("evoluciones")}
                                    className={`pb-4 font-bold text-base transition-all relative flex items-center gap-2 ${serviceSubTab === "evoluciones"
                                            ? "text-primary"
                                            : "text-foreground/40 hover:text-foreground/70"
                                        }`}
                                >
                                    <span>Notas de Evolución (Nivel 3)</span>
                                    <span className="bg-primary/10 text-primary text-xs px-2 py-0.5 rounded-full font-bold">
                                        {evolutionNotes.length}
                                    </span>
                                    {serviceSubTab === "evoluciones" && (
                                        <motion.div layoutId="subTabIndicator" className="absolute bottom-0 left-0 right-0 h-1 bg-primary rounded-full" />
                                    )}
                                </button>
                            </div>

                            {/* SUBTAB A: VALORACIÓN INICIAL DE INGRESO (NIVEL 2) */}
                            {serviceSubTab === "valoracion" && (
                                <div className="grid lg:grid-cols-4 gap-8">
                                    {/* Subsecciones de la Valoración */}
                                    <div className="lg:col-span-1 space-y-2">
                                        <div className="bg-white p-4 rounded-2xl border border-glass-border mb-3 text-xs text-foreground/60 space-y-1">
                                            <p className="font-bold text-foreground">Proceso: {selectedServiceRecord.therapyName}</p>
                                            <p>Apertura: {format(new Date(selectedServiceRecord.createdAt), "dd MMM yyyy", { locale: es })}</p>
                                            <p>Responsable: {selectedServiceRecord.psychologistName || "Psicóloga asignada"}</p>
                                            <Button
                                                variant="outline"
                                                onClick={() => {
                                                    printClinicalDocument({
                                                        patient: {
                                                            id: patientId,
                                                            fullName: patientInfo?.fullName || `Paciente #${patientId}`,
                                                            documentNumber: patientInfo?.documentNumber,
                                                            email: patientInfo?.email,
                                                            phone: patientInfo?.phone,
                                                            gender: patientInfo?.gender,
                                                            birthDate: patientInfo?.birthDate,
                                                            city: patientInfo?.city
                                                        },
                                                        psychologist: psychologistInfo,
                                                        serviceRecord: selectedServiceRecord,
                                                        options: { includeHistory: false, includeServiceRecord: true, includeEvolutionNotes: false }
                                                    });
                                                }}
                                                className="w-full rounded-xl h-9 text-xs font-bold border-glass-border hover:bg-secondary/10 flex items-center justify-center gap-1.5 mt-2"
                                            >
                                                <Download className="w-3.5 h-3.5 text-primary" /> Descargar Valoración (PDF)
                                            </Button>
                                        </div>

                                        {evaluationSections.map((section) => {
                                            const Icon = section.icon;
                                            return (
                                                <button
                                                    key={section.id}
                                                    onClick={() => setActiveEvaluationSection(section.id)}
                                                    className={`w-full flex items-center gap-3 px-5 py-4 rounded-2xl transition-all font-bold text-sm text-left ${activeEvaluationSection === section.id
                                                            ? "bg-primary text-white shadow-md shadow-primary/20 scale-[1.02]"
                                                            : "bg-white text-foreground/60 hover:bg-secondary/10"
                                                        }`}
                                                >
                                                    <Icon className="w-5 h-5 shrink-0" />
                                                    <span>{section.label}</span>
                                                </button>
                                            );
                                        })}
                                    </div>

                                    {/* Contenido de Valoración */}
                                    <div className="lg:col-span-3">
                                        <motion.div
                                            key={activeEvaluationSection}
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            className="bg-white rounded-[2rem] p-8 shadow-sm border border-glass-border min-h-[500px]"
                                        >
                                            {activeEvaluationSection === "fisico" && (
                                                <div className="space-y-6">
                                                    <SectionHeader title="Examen Físico / Signos Somáticos" subtitle="Registro de signos físicos en la condición de ingreso" />
                                                    <div className="grid md:grid-cols-2 gap-4">
                                                        <InputField label="Laceraciones" name="lacerations" value={selectedServiceRecord.physicalExam?.lacerations} onChange={(e: any) => handleEvaluationFieldChange("physicalExam", "lacerations", e.target.value)} />
                                                        <InputField label="Hematomas" name="hematomas" value={selectedServiceRecord.physicalExam?.hematomas} onChange={(e: any) => handleEvaluationFieldChange("physicalExam", "hematomas", e.target.value)} />
                                                        <InputField label="Quemaduras" name="burns" value={selectedServiceRecord.physicalExam?.burns} onChange={(e: any) => handleEvaluationFieldChange("physicalExam", "burns", e.target.value)} />
                                                        <InputField label="Cicatrices" name="scars" value={selectedServiceRecord.physicalExam?.scars} onChange={(e: any) => handleEvaluationFieldChange("physicalExam", "scars", e.target.value)} />
                                                        <InputField label="Fracturas" name="fractures" value={selectedServiceRecord.physicalExam?.fractures} onChange={(e: any) => handleEvaluationFieldChange("physicalExam", "fractures", e.target.value)} />
                                                    </div>
                                                    <TextAreaField label="Observaciones Físicas Relevantes" name="physicalObservations" value={selectedServiceRecord.physicalExam?.physicalObservations} onChange={(e: any) => handleEvaluationFieldChange("physicalExam", "physicalObservations", e.target.value)} />
                                                </div>
                                            )}

                                            {activeEvaluationSection === "conducta" && (
                                                <div className="space-y-6">
                                                    <SectionHeader title="Factores Relacionados" subtitle="Análisis de conducta según entornos vitales" />
                                                    <div className="space-y-4">
                                                        <InputField label="Entorno Familiar" name="familyEnvironmentRelated" value={selectedServiceRecord.relatedFactors?.familyEnvironmentRelated} onChange={(e: any) => handleEvaluationFieldChange("relatedFactors", "familyEnvironmentRelated", e.target.value)} />
                                                        <InputField label="Entorno Social" name="socialEnvironmentRelated" value={selectedServiceRecord.relatedFactors?.socialEnvironmentRelated} onChange={(e: any) => handleEvaluationFieldChange("relatedFactors", "socialEnvironmentRelated", e.target.value)} />
                                                        <InputField label="Entorno Académico / Laboral" name="academicEnvironmentRelated" value={selectedServiceRecord.relatedFactors?.academicEnvironmentRelated} onChange={(e: any) => handleEvaluationFieldChange("relatedFactors", "academicEnvironmentRelated", e.target.value)} />
                                                        <InputField label="Características Individuales" name="individualCharacteristicsRelated" value={selectedServiceRecord.relatedFactors?.individualCharacteristicsRelated} onChange={(e: any) => handleEvaluationFieldChange("relatedFactors", "individualCharacteristicsRelated", e.target.value)} />
                                                    </div>
                                                </div>
                                            )}

                                            {activeEvaluationSection === "examen" && (
                                                <div className="space-y-6">
                                                    <SectionHeader title="Examen del Estado Mental (Completo)" subtitle="Evaluación detallada de las funciones psicológicas básicas" />
                                                    <div className="grid md:grid-cols-2 gap-4">
                                                        <InputField label="Nivel Conciencia" name="consciousnessLevel" value={selectedServiceRecord.mentalStateExam?.consciousnessLevel} onChange={(e: any) => handleEvaluationFieldChange("mentalStateExam", "consciousnessLevel", e.target.value)} />
                                                        <InputField label="Atención" name="attention" value={selectedServiceRecord.mentalStateExam?.attention} onChange={(e: any) => handleEvaluationFieldChange("mentalStateExam", "attention", e.target.value)} />
                                                        <InputField label="Sensopercepción" name="sensoryPerception" value={selectedServiceRecord.mentalStateExam?.sensoryPerception} onChange={(e: any) => handleEvaluationFieldChange("mentalStateExam", "sensoryPerception", e.target.value)} />
                                                        <InputField label="Afecto" name="affect" value={selectedServiceRecord.mentalStateExam?.affect} onChange={(e: any) => handleEvaluationFieldChange("mentalStateExam", "affect", e.target.value)} />
                                                        <InputField label="Lenguaje" name="language" value={selectedServiceRecord.mentalStateExam?.language} onChange={(e: any) => handleEvaluationFieldChange("mentalStateExam", "language", e.target.value)} />
                                                        <InputField label="Orientación" name="orientation" value={selectedServiceRecord.mentalStateExam?.orientation} onChange={(e: any) => handleEvaluationFieldChange("mentalStateExam", "orientation", e.target.value)} />
                                                        <InputField label="Sueño" name="sleep" value={selectedServiceRecord.mentalStateExam?.sleep} onChange={(e: any) => handleEvaluationFieldChange("mentalStateExam", "sleep", e.target.value)} />
                                                        <InputField label="Pensamiento" name="thought" value={selectedServiceRecord.mentalStateExam?.thought} onChange={(e: any) => handleEvaluationFieldChange("mentalStateExam", "thought", e.target.value)} />
                                                        <InputField label="Conducta Motora" name="motorConduct" value={selectedServiceRecord.mentalStateExam?.motorConduct} onChange={(e: any) => handleEvaluationFieldChange("mentalStateExam", "motorConduct", e.target.value)} />
                                                        <InputField label="Memoria" name="memory" value={selectedServiceRecord.mentalStateExam?.memory} onChange={(e: any) => handleEvaluationFieldChange("mentalStateExam", "memory", e.target.value)} />
                                                        <InputField label="Patrón Alimentario" name="feedingPattern" value={selectedServiceRecord.mentalStateExam?.feedingPattern} onChange={(e: any) => handleEvaluationFieldChange("mentalStateExam", "feedingPattern", e.target.value)} />
                                                        <InputField label="Inteligencia" name="intelligence" value={selectedServiceRecord.mentalStateExam?.intelligence} onChange={(e: any) => handleEvaluationFieldChange("mentalStateExam", "intelligence", e.target.value)} />
                                                        <InputField label="Nivel Raciocinio" name="reasoningLevel" value={selectedServiceRecord.mentalStateExam?.reasoningLevel} onChange={(e: any) => handleEvaluationFieldChange("mentalStateExam", "reasoningLevel", e.target.value)} />
                                                        <InputField label="Postura y Actitud" name="postureAndAttitude" value={selectedServiceRecord.mentalStateExam?.postureAndAttitude} onChange={(e: any) => handleEvaluationFieldChange("mentalStateExam", "postureAndAttitude", e.target.value)} />
                                                    </div>
                                                </div>
                                            )}

                                            {activeEvaluationSection === "concepto" && (
                                                <div className="space-y-6">
                                                    <SectionHeader title="Concepto Psicológico de Ingreso" subtitle="Hipótesis diagnóstica y plan de intervención" />
                                                    <TextAreaField label="Análisis del Caso" name="analysis" value={selectedServiceRecord.initialConcept?.analysis} onChange={(e: any) => handleEvaluationFieldChange("initialConcept", "analysis", e.target.value)} height="110px" />
                                                    <InputField label="Diagnóstico Principal (CIE)" name="mainDiagnosis" value={selectedServiceRecord.initialConcept?.mainDiagnosis} onChange={(e: any) => handleEvaluationFieldChange("initialConcept", "mainDiagnosis", e.target.value)} />
                                                    <TextAreaField label="Plan de Tratamiento General" name="treatmentPlan" value={selectedServiceRecord.initialConcept?.treatmentPlan} onChange={(e: any) => handleEvaluationFieldChange("initialConcept", "treatmentPlan", e.target.value)} />
                                                    <div className="grid md:grid-cols-2 gap-4">
                                                        <TextAreaField label="Objetivos Terapéuticos" name="objectives" value={selectedServiceRecord.initialConcept?.objectives} onChange={(e: any) => handleEvaluationFieldChange("initialConcept", "objectives", e.target.value)} />
                                                        <TextAreaField label="Recomendaciones" name="recommendations" value={selectedServiceRecord.initialConcept?.recommendations} onChange={(e: any) => handleEvaluationFieldChange("initialConcept", "recommendations", e.target.value)} />
                                                    </div>
                                                    <TextAreaField label="Hitos y Compromisos Acordados" name="commitments" value={selectedServiceRecord.initialConcept?.commitments} onChange={(e: any) => handleEvaluationFieldChange("initialConcept", "commitments", e.target.value)} />
                                                </div>
                                            )}
                                        </motion.div>
                                    </div>
                                </div>
                            )}

                            {/* SUBTAB B: NOTAS DE EVOLUCIÓN (NIVEL 3) */}
                            {serviceSubTab === "evoluciones" && (
                                <div className="space-y-6">
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-glass-border">
                                        <div>
                                            <h3 className="text-xl font-bold text-foreground">Bitácora de Sesiones de Seguimiento</h3>
                                            <p className="text-foreground/50 text-sm">Registro ágil de intervenciones, variaciones observadas y tareas asignadas</p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Button
                                                onClick={() => {
                                                    printClinicalDocument({
                                                        patient: {
                                                            id: patientId,
                                                            fullName: patientInfo?.fullName || `Paciente #${patientId}`,
                                                            documentNumber: patientInfo?.documentNumber,
                                                            email: patientInfo?.email,
                                                            phone: patientInfo?.phone,
                                                            gender: patientInfo?.gender,
                                                            birthDate: patientInfo?.birthDate,
                                                            city: patientInfo?.city
                                                        },
                                                        psychologist: psychologistInfo,
                                                        serviceRecord: selectedServiceRecord,
                                                        evolutionNotes,
                                                        options: { includeHistory: false, includeServiceRecord: false, includeEvolutionNotes: true }
                                                    });
                                                }}
                                                variant="outline"
                                                className="rounded-2xl h-11 px-4 font-bold text-xs border-glass-border hover:bg-secondary/10 flex items-center gap-1.5"
                                            >
                                                <Download className="w-3.5 h-3.5 text-primary" /> Descargar Notas
                                            </Button>
                                            <Button
                                                onClick={handleOpenNewEvolutionModal}
                                                variant="primary"
                                                className="rounded-2xl h-11 px-6 shadow-md shadow-primary/20 font-bold shrink-0"
                                            >
                                                <PlusCircle className="w-4 h-4 mr-2" /> Nueva Nota de Evolución
                                            </Button>
                                        </div>
                                    </div>

                                    {/* Timeline de Sesiones */}
                                    {isLoadingNotes ? (
                                        <div className="py-12 flex justify-center">
                                            <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
                                        </div>
                                    ) : evolutionNotes.length === 0 ? (
                                        <div className="bg-white rounded-[2rem] p-12 text-center border border-dashed border-glass-border space-y-4">
                                            <div className="w-14 h-14 rounded-2xl bg-secondary/20 text-primary flex items-center justify-center mx-auto">
                                                <History className="w-7 h-7" />
                                            </div>
                                            <h4 className="text-lg font-bold text-foreground">No hay notas de evolución registradas</h4>
                                            <p className="text-foreground/50 max-w-sm mx-auto text-sm">
                                                Comienza registrando la primera sesión de seguimiento para este proceso terapéutico.
                                            </p>
                                            <Button onClick={handleOpenNewEvolutionModal} variant="outline" className="rounded-2xl h-11 px-6 font-bold">
                                                <PlusCircle className="w-4 h-4 mr-2" /> Agregar Primera Nota
                                            </Button>
                                        </div>
                                    ) : (
                                        <div className="space-y-4">
                                            {evolutionNotes.map((note) => (
                                                <motion.div
                                                    key={note.id}
                                                    initial={{ opacity: 0, y: 10 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    className="bg-white rounded-[2rem] p-6 shadow-sm border border-glass-border space-y-4 transition-all hover:shadow-md"
                                                >
                                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-glass-border gap-2">
                                                        <div className="flex items-center gap-3">
                                                            <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-black text-sm">
                                                                #{note.sessionNumber}
                                                            </div>
                                                            <div>
                                                                <h4 className="font-bold text-foreground text-base">Sesión #{note.sessionNumber}</h4>
                                                                <p className="text-foreground/40 text-xs">
                                                                    {note.date ? format(new Date(note.date), "dd 'de' MMMM, yyyy - HH:mm", { locale: es }) : "Fecha no registrada"}
                                                                </p>
                                                            </div>
                                                        </div>

                                                        <div className="flex items-center gap-2">
                                                            <button
                                                                onClick={() => handleEditEvolution(note)}
                                                                className="px-4 py-2 text-xs font-bold bg-secondary/10 hover:bg-secondary/20 text-foreground/70 rounded-xl transition-colors"
                                                            >
                                                                Editar Nota
                                                            </button>
                                                        </div>
                                                    </div>

                                                    <div className="grid md:grid-cols-2 gap-4 text-sm">
                                                        <div className="col-span-full bg-secondary/5 rounded-2xl p-4 space-y-1.5 min-w-0 overflow-hidden">
                                                            <p className="text-[11px] font-bold text-foreground/40 uppercase tracking-widest">Observaciones / Subjetivo</p>
                                                            <p className="text-foreground text-sm whitespace-pre-wrap break-words [overflow-wrap:anywhere] leading-relaxed">{note.reasonForSession || "Sin observaciones."}</p>
                                                        </div>

                                                        <div className="bg-secondary/5 rounded-2xl p-4 space-y-1.5 min-w-0 overflow-hidden">
                                                            <p className="text-[11px] font-bold text-foreground/40 uppercase tracking-widest">Intervenciones Aplicadas</p>
                                                            <p className="text-foreground text-sm whitespace-pre-wrap break-words [overflow-wrap:anywhere] leading-relaxed">{note.interventions || "Sin intervenciones especificadas."}</p>
                                                        </div>

                                                        {note.focusedMentalExam && (
                                                            <div className="bg-secondary/5 rounded-2xl p-4 space-y-1.5 min-w-0 overflow-hidden">
                                                                <p className="text-[11px] font-bold text-foreground/40 uppercase tracking-widest">Examen Mental Focalizado</p>
                                                                <p className="text-foreground text-sm whitespace-pre-wrap break-words [overflow-wrap:anywhere] leading-relaxed">{note.focusedMentalExam}</p>
                                                            </div>
                                                        )}

                                                        <div className={`${note.focusedMentalExam ? "col-span-full" : "col-span-1"} bg-secondary/5 rounded-2xl p-4 space-y-1.5 min-w-0 overflow-hidden`}>
                                                            <p className="text-[11px] font-bold text-foreground/40 uppercase tracking-widest">Apreciación / Evolución</p>
                                                            <p className="text-foreground text-sm whitespace-pre-wrap break-words [overflow-wrap:anywhere] leading-relaxed">{note.evolution || "Sin apreciación."}</p>
                                                        </div>
                                                    </div>

                                                    {note.therapeuticPlan && (
                                                        <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-2xl p-4 text-sm space-y-1 min-w-0 overflow-hidden">
                                                            <p className="text-[11px] font-bold text-emerald-600 uppercase tracking-widest">Compromisos / Tareas para Casa</p>
                                                            <p className="text-foreground/80 whitespace-pre-wrap break-words [overflow-wrap:anywhere] leading-relaxed">{note.therapeuticPlan}</p>
                                                        </div>
                                                    )}

                                                    {note.professionalSignature && (
                                                        <div className="text-right text-xs text-foreground/40 italic pt-2">
                                                            Firmado por: {note.professionalSignature}
                                                        </div>
                                                    )}
                                                </motion.div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* ========================================================================= */}
            {/* MODAL: INICIAR NUEVO PROCESO DE SERVICIO (NIVEL 2) */}
            {/* ========================================================================= */}
            <AnimatePresence>
                {showNewServiceModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.95, opacity: 0 }}
                            className="bg-white rounded-[2rem] max-w-md w-full p-8 shadow-2xl border border-glass-border space-y-6"
                        >
                            <div>
                                <h3 className="text-xl font-bold text-foreground">Abrir Proceso Terapéutico</h3>
                                <p className="text-foreground/50 text-sm mt-1">
                                    {requestedTherapyId
                                        ? "Usaremos el servicio asociado a esta cita para abrir su valoración inicial."
                                        : "Selecciona el servicio para abrir su Registro de Atención y Valoración Inicial."}
                                </p>
                            </div>

                            {requestedTherapyId ? (
                                <div className="rounded-2xl border border-primary/10 bg-primary/5 p-4">
                                    <p className="text-[11px] font-bold uppercase tracking-widest text-foreground/40">
                                        Servicio de la cita
                                    </p>
                                    <p className="mt-1 text-sm font-semibold text-foreground">
                                        {availableTherapies.find((therapy) => therapy.id === requestedTherapyId)?.name}
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    <label className="text-[11px] font-bold text-foreground/40 uppercase tracking-widest pl-1">
                                        Tipo de Terapia / Servicio
                                    </label>
                                    <select
                                        value={selectedTherapyId}
                                        onChange={(e) => setSelectedTherapyId(Number(e.target.value))}
                                        className="w-full bg-secondary/5 border border-transparent focus:border-primary/20 rounded-2xl p-4 text-sm font-medium outline-none"
                                    >
                                        {availableTherapies.map((t) => (
                                            <option key={t.id} value={t.id}>
                                                {t.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            <div className="flex items-center justify-end gap-3 pt-4 border-t border-glass-border">
                                <Button
                                    variant="outline"
                                    onClick={() => setShowNewServiceModal(false)}
                                    className="rounded-2xl h-11 px-6 font-bold"
                                >
                                    Cancelar
                                </Button>
                                <Button
                                    variant="primary"
                                    onClick={handleCreateServiceRecord}
                                    isLoading={isCreatingService}
                                    className="rounded-2xl h-11 px-6 font-bold"
                                >
                                    Abrir Proceso
                                </Button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* ========================================================================= */}
            {/* MODAL: NOTA DE EVOLUCIÓN ÁGIL (NIVEL 3) */}
            {/* ========================================================================= */}
            <AnimatePresence>
                {showEvolutionModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm overflow-y-auto">
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.95, opacity: 0 }}
                            className="bg-white rounded-[2rem] max-w-2xl w-full p-8 shadow-2xl border border-glass-border space-y-6 my-8 max-h-[90vh] overflow-y-auto"
                        >
                            <div className="flex items-center justify-between pb-4 border-b border-glass-border">
                                <div>
                                    <h3 className="text-xl font-bold text-foreground">
                                        {currentEvolution.id ? "Editar Nota de Evolución" : "Nueva Nota de Evolución"}
                                    </h3>
                                    <p className="text-foreground/50 text-xs mt-0.5">
                                        Servicio: {selectedServiceRecord?.therapyName} | Sesión #{currentEvolution.sessionNumber}
                                    </p>
                                </div>
                                <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">
                                    #{currentEvolution.sessionNumber}
                                </div>
                            </div>

                            <div className="space-y-4">
                                <div className="grid md:grid-cols-2 gap-4">
                                    <InputField
                                        label="Número de Sesión"
                                        name="sessionNumber"
                                        value={currentEvolution.sessionNumber}
                                        onChange={(e: any) => setCurrentEvolution(prev => ({ ...prev, sessionNumber: Number(e.target.value) }))}
                                    />
                                    <InputField
                                        label="Firma Profesional / Matrícula"
                                        name="professionalSignature"
                                        value={currentEvolution.professionalSignature}
                                        onChange={(e: any) => setCurrentEvolution(prev => ({ ...prev, professionalSignature: e.target.value }))}
                                    />
                                </div>

                                <TextAreaField
                                    label="1. Observaciones de la Sesión (Subjetivo del Paciente)"
                                    name="reasonForSession"
                                    value={currentEvolution.reasonForSession}
                                    onChange={(e: any) => setCurrentEvolution(prev => ({ ...prev, reasonForSession: e.target.value }))}
                                    height="90px"
                                />

                                <TextAreaField
                                    label="2. Intervenciones y Técnicas Aplicadas"
                                    name="interventions"
                                    value={currentEvolution.interventions}
                                    onChange={(e: any) => setCurrentEvolution(prev => ({ ...prev, interventions: e.target.value }))}
                                    height="80px"
                                />

                                <TextAreaField
                                    label="3. Examen Mental Focalizado (Cambios en afecto, pensamiento, etc.)"
                                    name="focusedMentalExam"
                                    value={currentEvolution.focusedMentalExam}
                                    onChange={(e: any) => setCurrentEvolution(prev => ({ ...prev, focusedMentalExam: e.target.value }))}
                                    height="70px"
                                />

                                <TextAreaField
                                    label="4. Apreciación Clínica / Evolución del Diagnóstico"
                                    name="evolution"
                                    value={currentEvolution.evolution}
                                    onChange={(e: any) => setCurrentEvolution(prev => ({ ...prev, evolution: e.target.value }))}
                                    height="80px"
                                />

                                <TextAreaField
                                    label="5. Tareas y Compromisos Asignados para la Casa"
                                    name="therapeuticPlan"
                                    value={currentEvolution.therapeuticPlan}
                                    onChange={(e: any) => setCurrentEvolution(prev => ({ ...prev, therapeuticPlan: e.target.value }))}
                                    height="80px"
                                />
                            </div>

                            <div className="flex items-center justify-end gap-3 pt-4 border-t border-glass-border">
                                <Button
                                    variant="outline"
                                    onClick={() => setShowEvolutionModal(false)}
                                    className="rounded-2xl h-11 px-6 font-bold"
                                >
                                    Cancelar
                                </Button>
                                <Button
                                    variant="primary"
                                    onClick={handleSaveEvolution}
                                    isLoading={isSavingEvolution}
                                    className="rounded-2xl h-11 px-6 font-bold shadow-md shadow-primary/20"
                                >
                                    <Save className="w-4 h-4 mr-2" /> Guardar Nota de Evolución
                                </Button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* ========================================================================= */}
            {/* MODAL: DESCARGAR / EXPORTAR EXPEDIENTE CLÍNICO */}
            {/* ========================================================================= */}
            <AnimatePresence>
                {showExportModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.95, opacity: 0 }}
                            className="bg-white rounded-[2rem] max-w-lg w-full p-8 shadow-2xl border border-glass-border space-y-6"
                        >
                            <div className="flex items-center justify-between pb-4 border-b border-glass-border">
                                <div>
                                    <h3 className="text-xl font-bold text-foreground">Descargar Documento Clínico</h3>
                                    <p className="text-foreground/50 text-xs mt-0.5">
                                        Genera el expediente en formato imprimible con opción de Guardar como PDF
                                    </p>
                                </div>
                                <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                                    <Printer className="w-5 h-5" />
                                </div>
                            </div>

                            <div className="space-y-3">
                                <p className="text-xs font-bold text-foreground/40 uppercase tracking-wider">
                                    Selecciona los módulos a incluir:
                                </p>

                                {/* Opción 1: Hoja de Vida / Historia Clínica */}
                                <div
                                    onClick={() => setExportOptions(prev => ({ ...prev, includeHistory: !prev.includeHistory }))}
                                    className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-start gap-3 ${exportOptions.includeHistory ? "border-primary bg-primary/5" : "border-glass-border hover:bg-secondary/5"}`}
                                >
                                    <div className="mt-0.5 text-primary">
                                        {exportOptions.includeHistory ? <CheckSquare className="w-5 h-5" /> : <Square className="w-5 h-5 text-foreground/30" />}
                                    </div>
                                    <div className="flex-1">
                                        <h4 className="font-bold text-foreground text-sm">1. Hoja de Vida / Historia Clínica Base</h4>
                                        <p className="text-foreground/50 text-xs mt-0.5">
                                            Antecedentes de salud mental personal y familiar, historia académica y desarrollo psicosexual.
                                        </p>
                                    </div>
                                </div>

                                {/* Opción 2: Registro de Atención */}
                                <div
                                    onClick={() => setExportOptions(prev => ({ ...prev, includeServiceRecord: !prev.includeServiceRecord }))}
                                    className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-start gap-3 ${exportOptions.includeServiceRecord ? "border-primary bg-primary/5" : "border-glass-border hover:bg-secondary/5"}`}
                                >
                                    <div className="mt-0.5 text-primary">
                                        {exportOptions.includeServiceRecord ? <CheckSquare className="w-5 h-5" /> : <Square className="w-5 h-5 text-foreground/30" />}
                                    </div>
                                    <div className="flex-1">
                                        <h4 className="font-bold text-foreground text-sm">2. Registro de Atención (Valoración Inicial)</h4>
                                        <p className="text-foreground/50 text-xs mt-0.5">
                                            {selectedServiceRecord ? `Servicio: ${selectedServiceRecord.therapyName}. ` : ""}Examen somático, factores de conducta, examen mental completo y concepto de ingreso.
                                        </p>
                                    </div>
                                </div>

                                {/* Opción 3: Notas de Evolución */}
                                <div
                                    onClick={() => setExportOptions(prev => ({ ...prev, includeEvolutionNotes: !prev.includeEvolutionNotes }))}
                                    className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-start gap-3 ${exportOptions.includeEvolutionNotes ? "border-primary bg-primary/5" : "border-glass-border hover:bg-secondary/5"}`}
                                >
                                    <div className="mt-0.5 text-primary">
                                        {exportOptions.includeEvolutionNotes ? <CheckSquare className="w-5 h-5" /> : <Square className="w-5 h-5 text-foreground/30" />}
                                    </div>
                                    <div className="flex-1">
                                        <h4 className="font-bold text-foreground text-sm">3. Notas de Evolución de Sesiones</h4>
                                        <p className="text-foreground/50 text-xs mt-0.5">
                                            Bitácora de {evolutionNotes.length} sesión(es) de seguimiento con observaciones subjetivas, técnicas, evolución y tareas.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center justify-between pt-4 border-t border-glass-border">
                                <button
                                    onClick={() => setExportOptions({ includeHistory: true, includeServiceRecord: true, includeEvolutionNotes: true })}
                                    className="text-xs font-bold text-primary hover:underline"
                                >
                                    Seleccionar Todo
                                </button>

                                <div className="flex items-center gap-2">
                                    <Button
                                        variant="outline"
                                        onClick={() => setShowExportModal(false)}
                                        className="rounded-2xl h-11 px-5 font-bold"
                                    >
                                        Cancelar
                                    </Button>
                                    <Button
                                        variant="primary"
                                        onClick={() => {
                                            printClinicalDocument({
                                                patient: {
                                                    id: patientId,
                                                    fullName: patientInfo?.fullName || `Paciente #${patientId}`,
                                                    documentNumber: patientInfo?.documentNumber,
                                                    email: patientInfo?.email,
                                                    phone: patientInfo?.phone,
                                                    gender: patientInfo?.gender,
                                                    birthDate: patientInfo?.birthDate,
                                                    city: patientInfo?.city,
                                                    address: patientInfo?.address,
                                                    occupation: patientInfo?.occupation,
                                                    emergencyContact: patientInfo?.emergencyContact
                                                },
                                                psychologist: psychologistInfo,
                                                historyData,
                                                serviceRecord: selectedServiceRecord,
                                                evolutionNotes,
                                                options: exportOptions
                                            });
                                            setShowExportModal(false);
                                        }}
                                        className="rounded-2xl h-11 px-6 font-bold shadow-md shadow-primary/20 flex items-center gap-2"
                                    >
                                        <Printer className="w-4 h-4" /> Generar PDF / Imprimir
                                    </Button>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}

function SectionHeader({ title, subtitle }: { title: string; subtitle?: string }) {
    return (
        <div className="mb-6 pb-3 border-b border-glass-border">
            <h2 className="text-xl md:text-2xl font-bold text-foreground tracking-tight">{title}</h2>
            {subtitle && <p className="text-foreground/40 text-xs mt-1">{subtitle}</p>}
        </div>
    );
}

function InputField({ label, name, value, onChange }: any) {
    return (
        <div className="space-y-1.5 flex flex-col">
            <label className="text-[11px] font-bold text-foreground/40 uppercase tracking-widest pl-1">{label}</label>
            <input
                type="text"
                name={name}
                value={value || ""}
                onChange={onChange}
                placeholder="---"
                className="bg-secondary/5 border border-transparent focus:bg-white focus:border-primary/20 rounded-xl px-4 py-3 text-sm outline-none transition-all"
            />
        </div>
    );
}

function TextAreaField({ label, name, value, onChange, height = "80px" }: any) {
    return (
        <div className="space-y-1.5 flex flex-col w-full">
            <label className="text-[11px] font-bold text-foreground/40 uppercase tracking-widest pl-1">{label}</label>
            <textarea
                name={name}
                value={value || ""}
                onChange={onChange}
                placeholder="Describe los hallazgos aquí..."
                style={{ minHeight: height }}
                className="bg-secondary/5 border border-transparent focus:bg-white focus:border-primary/20 rounded-2xl px-4 py-3 text-sm outline-none transition-all resize-y w-full leading-relaxed"
            />
        </div>
    );
}
