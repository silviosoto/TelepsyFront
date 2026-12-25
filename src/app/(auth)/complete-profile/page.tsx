"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Calendar, FileText, Loader2, LogOut, MapPin, ShieldCheck, User } from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import { authService } from "@/services/auth.service";
import { patientService } from "@/services/patient.service";
import { CityUI, DepartmentUI, locationService } from "@/services/location.service";
import { trackProfileCompleted } from "@/lib/analytics";

interface CompleteProfileFormState {
    firstName: string;
    lastName: string;
    dateOfBirth: string;
    documentType: string;
    documentNumber: string;
    gender: string;
    state: string;
    city: string;
}

const DOCUMENT_TYPES = [
    { value: "CC", label: "CC – Cédula de Ciudadanía" },
    { value: "TI", label: "TI – Tarjeta de Identidad" },
    { value: "CE", label: "CE – Cédula de Extranjería" },
    { value: "NIT", label: "NIT – Número de Identificación Tributaria" },
    { value: "RC", label: "RC – Registro Civil" },
];

const GENDERS = [
    { value: "Masculino", label: "Masculino" },
    { value: "Femenino", label: "Femenino" },
    { value: "Otro", label: "Otro / No binario" },
];

function isValidDateOfBirth(value?: string | null): boolean {
    if (!value) return false;
    const datePart = value.split("T")[0];
    const year = Number(datePart.slice(0, 4));
    return Number.isFinite(year) && year > 1900;
}

export default function CompleteProfilePage() {
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState("");

    const [departments, setDepartments] = useState<DepartmentUI[]>([]);
    const [selectedDepartmentId, setSelectedDepartmentId] = useState<number>(0);
    const [cities, setCities] = useState<CityUI[]>([]);
    const [isLoadingCities, setIsLoadingCities] = useState(false);

    const [formData, setFormData] = useState<CompleteProfileFormState>({
        firstName: "",
        lastName: "",
        dateOfBirth: "",
        documentType: "",
        documentNumber: "",
        gender: "",
        state: "",
        city: "",
    });

    const todayIso = useMemo(() => new Date().toISOString().split("T")[0], []);

    useEffect(() => {
        if (!authService.isAuthenticated()) {
            router.replace("/login");
            return;
        }

        const currentUser = authService.getUser();
        if (currentUser?.role && currentUser.role !== "Patient") {
            router.replace(authService.getDashboardRoute(currentUser.role, currentUser.email, false));
            return;
        }

        let cancelled = false;

        const loadInitialData = async () => {
            try {
                const [profile, loadedDepartments] = await Promise.all([
                    patientService.getProfile(),
                    locationService.getDepartments().catch(() => [] as DepartmentUI[]),
                ]);

                if (cancelled) return;

                setDepartments(loadedDepartments);

                const dob = isValidDateOfBirth(profile?.dateOfBirth)
                    ? String(profile.dateOfBirth).split("T")[0]
                    : "";
                const city = profile?.city && profile.city !== "Sin ciudad" ? profile.city : "";
                const state = profile?.state && profile.state !== "Sin departamento" ? profile.state : "";
                const gender = profile?.gender && profile.gender !== "No especificado" ? profile.gender : "";
                const documentType = profile?.documentType || "";
                const documentNumber = profile?.documentNumber || "";
                const firstName = profile?.firstName || currentUser?.firstName || "";
                const lastName = profile?.lastName || currentUser?.lastName || "";

                const isAlreadyComplete = Boolean(
                    dob && city && documentType && documentNumber && gender
                );

                if (isAlreadyComplete) {
                    authService.updateStoredUser({
                        firstName,
                        lastName,
                        requiresProfileCompletion: false,
                    });
                    router.replace("/dashboard/patient");
                    return;
                }

                setFormData({
                    firstName,
                    lastName,
                    dateOfBirth: dob,
                    documentType,
                    documentNumber,
                    gender,
                    state,
                    city,
                });

                if (state && loadedDepartments.length > 0) {
                    const matchedDept = loadedDepartments.find(
                        (d) => d.name.toLowerCase() === state.toLowerCase()
                    );
                    if (matchedDept) {
                        setSelectedDepartmentId(matchedDept.id);
                    }
                }
            } catch (err: unknown) {
                if (!cancelled) {
                    const message = err instanceof Error ? err.message : "No se pudo cargar tu información.";
                    setError(message);
                }
            } finally {
                if (!cancelled) {
                    setIsLoading(false);
                }
            }
        };

        loadInitialData();

        return () => {
            cancelled = true;
        };
    }, [router]);

    useEffect(() => {
        if (!selectedDepartmentId) {
            setCities([]);
            return;
        }

        let cancelled = false;
        setIsLoadingCities(true);

        locationService
            .getCities(selectedDepartmentId)
            .then((loadedCities) => {
                if (!cancelled) {
                    setCities(loadedCities);
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setCities([]);
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setIsLoadingCities(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [selectedDepartmentId]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
        setError("");
    };

    const handleDepartmentChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const deptId = Number(e.target.value);
        const dept = departments.find((d) => d.id === deptId);
        setSelectedDepartmentId(deptId);
        setFormData((prev) => ({
            ...prev,
            state: dept?.name || "",
            city: "",
        }));
        setError("");
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");

        const trimmedFirstName = formData.firstName.trim();
        const trimmedLastName = formData.lastName.trim();
        const trimmedDocumentNumber = formData.documentNumber.trim();
        const trimmedCity = formData.city.trim();

        if (!trimmedFirstName || !trimmedLastName) {
            setError("Ingresa tu nombre y apellido.");
            return;
        }
        if (!formData.dateOfBirth || !isValidDateOfBirth(formData.dateOfBirth) || formData.dateOfBirth > todayIso) {
            setError("Ingresa una fecha de nacimiento válida.");
            return;
        }
        if (!formData.documentType) {
            setError("Selecciona tu tipo de documento.");
            return;
        }
        if (trimmedDocumentNumber.length < 4) {
            setError("Ingresa un número de documento válido.");
            return;
        }
        if (!formData.gender) {
            setError("Selecciona tu género.");
            return;
        }
        if (!trimmedCity) {
            setError("Selecciona o ingresa tu ciudad de residencia.");
            return;
        }

        setIsSaving(true);
        try {
            await patientService.updateProfile({
                firstName: trimmedFirstName,
                lastName: trimmedLastName,
                dateOfBirth: formData.dateOfBirth,
                documentType: formData.documentType,
                documentNumber: trimmedDocumentNumber,
                gender: formData.gender,
                city: trimmedCity,
                state: formData.state || undefined,
            });

            authService.updateStoredUser({
                firstName: trimmedFirstName,
                lastName: trimmedLastName,
                requiresProfileCompletion: false,
            });

            trackProfileCompleted();

            toast.success("¡Perfil completado con éxito!", {
                description: "Ya puedes explorar psicólogos y agendar tu primera sesión.",
            });

            router.replace("/dashboard/patient");
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "No se pudieron guardar tus datos.";
            setError(message);
        } finally {
            setIsSaving(false);
        }
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-background flex flex-col items-center justify-center p-8 space-y-4">
                <Loader2 className="w-10 h-10 text-primary animate-spin" />
                <p className="text-foreground/60 text-sm font-medium">Preparando tu perfil...</p>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background flex flex-col md:flex-row relative">
            {/* Left Content (Visual) */}
            <div className="hidden md:flex w-1/2 p-12 flex-col justify-between bg-primary/5">
                <div>
                    <Logo />
                </div>

                <div className="max-w-md space-y-6">
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-bold uppercase tracking-wider">
                        <ShieldCheck className="w-4 h-4" />
                        Último paso
                    </div>
                    <h1 className="text-4xl font-bold text-foreground">
                        Completa tus datos básicos para empezar.
                    </h1>
                    <p className="text-foreground/70 text-lg leading-relaxed">
                        Necesitamos tu fecha de nacimiento, ciudad, documento y género para personalizar tu experiencia y habilitar tus citas y facturación.
                    </p>
                </div>

                <p className="text-xs text-foreground/50">
                    Tus datos están protegidos y solo se utilizan para tu atención clínica y facturación.
                </p>
            </div>

            {/* Right Content (Form) */}
            <div className="w-full md:w-1/2 flex items-center justify-center p-6 md:p-10 bg-background overflow-y-auto">
                <div className="w-full max-w-lg space-y-6">
                    <div className="flex items-center justify-between">
                        <div className="md:hidden">
                            <Logo />
                        </div>
                        <span className="text-xs font-bold uppercase tracking-wider text-primary bg-primary/10 px-3 py-1 rounded-full">
                            Completar perfil
                        </span>
                        <button
                            type="button"
                            onClick={() => authService.logout()}
                            className="text-xs font-medium text-foreground/60 hover:text-red-500 flex items-center gap-1.5 cursor-pointer transition-colors"
                        >
                            <LogOut className="w-3.5 h-3.5" />
                            Cambiar cuenta
                        </button>
                    </div>

                    <div>
                        <h2 className="text-2xl font-bold text-foreground">
                            {formData.firstName ? `¡Hola, ${formData.firstName}!` : "¡Bienvenido!"}
                        </h2>
                        <p className="text-sm text-foreground/60 mt-1">
                            Completa estos datos básicos antes de ingresar a tu panel de paciente.
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-5" data-clarity-mask="true">
                        {error && (
                            <div className="p-3 rounded-xl bg-red-50 text-red-600 text-sm border border-red-100 flex items-center gap-2">
                                <AlertTriangle className="w-4 h-4 shrink-0" />
                                <span>{error}</span>
                            </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <Input
                                label="Nombre"
                                name="firstName"
                                placeholder="Tu nombre"
                                icon={<User />}
                                value={formData.firstName}
                                onChange={handleChange}
                                required
                                autoComplete="given-name"
                            />
                            <Input
                                label="Apellido"
                                name="lastName"
                                placeholder="Tu apellido"
                                value={formData.lastName}
                                onChange={handleChange}
                                required
                                autoComplete="family-name"
                            />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <Input
                                label="Fecha de Nacimiento"
                                name="dateOfBirth"
                                type="date"
                                max={todayIso}
                                min="1900-01-01"
                                icon={<Calendar />}
                                value={formData.dateOfBirth}
                                onChange={handleChange}
                                required
                            />

                            <div>
                                <label className="block text-sm font-medium text-foreground mb-1.5 ml-1">
                                    Género
                                </label>
                                <select
                                    name="gender"
                                    value={formData.gender}
                                    onChange={handleChange}
                                    required
                                    className="w-full h-12 rounded-xl border border-input bg-background/50 px-4 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                                >
                                    <option value="">Selecciona...</option>
                                    {GENDERS.map((g) => (
                                        <option key={g.value} value={g.value}>
                                            {g.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-foreground mb-1.5 ml-1">
                                    Tipo de Documento
                                </label>
                                <select
                                    name="documentType"
                                    value={formData.documentType}
                                    onChange={handleChange}
                                    required
                                    className="w-full h-12 rounded-xl border border-input bg-background/50 px-4 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                                >
                                    <option value="">Selecciona...</option>
                                    {DOCUMENT_TYPES.map((doc) => (
                                        <option key={doc.value} value={doc.value}>
                                            {doc.label}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <Input
                                label="Número de Documento"
                                name="documentNumber"
                                placeholder="Ej: 1020304050"
                                icon={<FileText />}
                                value={formData.documentNumber}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        {departments.length > 0 ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1.5 ml-1">
                                        Departamento
                                    </label>
                                    <select
                                        name="departmentId"
                                        value={selectedDepartmentId || ""}
                                        onChange={handleDepartmentChange}
                                        required
                                        className="w-full h-12 rounded-xl border border-input bg-background/50 px-4 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                                    >
                                        <option value="">Selecciona departamento...</option>
                                        {departments.map((dept) => (
                                            <option key={dept.id} value={dept.id}>
                                                {dept.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1.5 ml-1">
                                        Ciudad
                                    </label>
                                    <select
                                        name="city"
                                        value={formData.city}
                                        onChange={handleChange}
                                        required
                                        disabled={!selectedDepartmentId || isLoadingCities}
                                        className="w-full h-12 rounded-xl border border-input bg-background/50 px-4 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:opacity-50"
                                    >
                                        <option value="">
                                            {isLoadingCities
                                                ? "Cargando ciudades..."
                                                : selectedDepartmentId
                                                    ? "Selecciona ciudad..."
                                                    : "Primero elige departamento"}
                                        </option>
                                        {cities.map((city) => (
                                            <option key={city.id} value={city.name}>
                                                {city.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        ) : (
                            <Input
                                label="Ciudad"
                                name="city"
                                placeholder="Ej: Bogotá, Medellín, Cali"
                                icon={<MapPin />}
                                value={formData.city}
                                onChange={handleChange}
                                required
                            />
                        )}

                        <div className="pt-2">
                            <Button
                                type="submit"
                                disabled={isSaving}
                                className="w-full h-12 text-base font-medium shadow-xl shadow-primary/20"
                            >
                                {isSaving ? (
                                    <span className="flex items-center justify-center gap-2">
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        Guardando perfil...
                                    </span>
                                ) : (
                                    "Guardar y continuar al panel"
                                )}
                            </Button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}
