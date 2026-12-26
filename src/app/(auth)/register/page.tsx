"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, User, Briefcase, Mail, Lock, Phone, AlertTriangle, Award } from "lucide-react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import { SocialAuthButtons } from "@/components/auth/SocialAuthButtons";
import { useRouter, useSearchParams } from "next/navigation";
import { API_CONFIG } from "@/config";
import { AuthResponse, authService } from "@/services/auth.service";
import { trackRegisterRoleSwitch, trackSignUp } from "@/lib/analytics";


enum Role {
    PATIENT = "Patient",
    PSYCHOLOGIST = "Psychologist"
}

const ALLOWED_CV_EXTENSIONS = [".pdf", ".doc", ".docx"];

function extractRegisterErrorMessage(data: unknown): string {
    const fallback = "No se pudo completar el registro. Verifica los datos ingresados e inténtalo nuevamente.";
    if (!data || typeof data !== "object") {
        return fallback;
    }

    const payload = data as {
        message?: unknown;
        errors?: unknown;
    };

    if (Array.isArray(payload.errors)) {
        const firstStructured = payload.errors.find(
            (item): item is { message?: string } =>
                Boolean(item) && typeof item === "object" && typeof (item as { message?: unknown }).message === "string"
        );
        if (firstStructured?.message) {
            return firstStructured.message;
        }
    } else if (payload.errors && typeof payload.errors === "object") {
        const allErrors = Object.values(payload.errors)
            .flat()
            .filter((msg): msg is string => typeof msg === "string" && msg.trim().length > 0);
        if (allErrors.length > 0) {
            return allErrors[0];
        }
    }

    if (typeof payload.message === "string" && payload.message.trim().length > 0) {
        return payload.message;
    }

    return fallback;
}

function resolveInitialRole(roleParam: string | null): Role {
    return roleParam?.toLowerCase() === "psychologist" ? Role.PSYCHOLOGIST : Role.PATIENT;
}

function RegisterPageContent() {
    const searchParams = useSearchParams();
    const roleParam = searchParams.get("role");
    const [role, setRole] = useState<Role>(() => resolveInitialRole(roleParam));
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        if (!roleParam) return;
        setRole(resolveInitialRole(roleParam));
    }, [roleParam]);
    const [formData, setFormData] = useState({
        firstName: "",
        lastName: "",
        email: "",
        phoneNumber: "",
        password: "",
        rethus: ""
    });
    const [cvFile, setCvFile] = useState<File | null>(null);
    const [error, setError] = useState("");
    const router = useRouter();

    const handleRoleChange = (newRole: Role) => {
        setRole(newRole);
        setError("");
        trackRegisterRoleSwitch(newRole);
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleRethusChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 10);
        setFormData((prev) => ({ ...prev, rethus: digitsOnly }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError("");

        try {
            const trimmedFirstName = formData.firstName.trim();
            const trimmedLastName = formData.lastName.trim();
            const trimmedEmail = formData.email.trim();
            const trimmedPhone = formData.phoneNumber.trim();

            if (!trimmedFirstName) {
                throw new Error("El nombre es obligatorio.");
            }
            if (!trimmedLastName) {
                throw new Error("El apellido es obligatorio.");
            }
            if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
                throw new Error("Ingresa un correo electrónico válido.");
            }
            if (!trimmedPhone) {
                throw new Error("El teléfono es obligatorio.");
            }
            if (!formData.password) {
                throw new Error("La contraseña es obligatoria.");
            }
            if (formData.password.length < 6) {
                throw new Error("La contraseña debe tener al menos 6 caracteres.");
            }
            if (!/[A-Z]/.test(formData.password)) {
                throw new Error("La contraseña debe contener al menos una letra mayúscula (A-Z).");
            }
            if (!/[a-z]/.test(formData.password)) {
                throw new Error("La contraseña debe contener al menos una letra minúscula (a-z).");
            }
            if (!/\d/.test(formData.password)) {
                throw new Error("La contraseña debe contener al menos un número (0-9).");
            }
            if (!/[^A-Za-z0-9]/.test(formData.password)) {
                throw new Error("La contraseña debe contener al menos un carácter especial (por ejemplo: !, @, #, $).");
            }

            const endpoint = `${API_CONFIG.BASE_URL}/auth/register`;

            const payload = new FormData();
            payload.append("FirstName", trimmedFirstName);
            payload.append("LastName", trimmedLastName);
            payload.append("Email", trimmedEmail);
            payload.append("Password", formData.password);
            payload.append("Role", role);

            // Additional fields logic can go here if needed, such as phoneNumber 
            // the DTO does not have phone number but I will pass it if they ever add it
            // payload.append("PhoneNumber", formData.phoneNumber);

            if (role === Role.PSYCHOLOGIST) {
                const trimmedRethus = formData.rethus.trim();
                if (!trimmedRethus) {
                    throw new Error("Debes ingresar tu número de ReTHUS.");
                }
                if (!/^\d{1,10}$/.test(trimmedRethus)) {
                    throw new Error("El ReTHUS debe contener solo dígitos y tener como máximo 10 dígitos.");
                }
                if (!cvFile) {
                    throw new Error("Debes adjuntar tu hoja de vida (CV) con el ReTHUS incluido.");
                }
                const lowerName = cvFile.name.toLowerCase();
                const hasAllowedExtension = ALLOWED_CV_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
                if (!hasAllowedExtension) {
                    throw new Error("La hoja de vida (CV) debe estar en formato PDF, DOC o DOCX.");
                }
                payload.append("Rethus", trimmedRethus);
                payload.append("CvFile", cvFile);
            }

            let response: Response;
            try {
                response = await fetch(endpoint, {
                    method: 'POST',
                    body: payload
                });
            } catch {
                throw new Error("No se pudo conectar con el servidor. Verifica tu conexión e inténtalo nuevamente.");
            }

            const data = await response.json().catch(() => ({}));

            if (!response.ok) {
                throw new Error(extractRegisterErrorMessage(data));
            }

            const authData = data as AuthResponse;
            const resolvedRole = authData.role || role;
            const resolvedEmail = authData.email || trimmedEmail;

            trackSignUp("email", resolvedRole);

            if (resolvedRole === Role.PSYCHOLOGIST && authData?.token) {
                authService.persistSession({
                    ...authData,
                    role: resolvedRole,
                    email: resolvedEmail,
                    firstName: authData.firstName || trimmedFirstName,
                    lastName: authData.lastName || trimmedLastName,
                });
                if (typeof window !== "undefined" && trimmedPhone) {
                    try {
                        sessionStorage.setItem("salumia_psychologist_onboarding_phone", trimmedPhone);
                    } catch {
                        // Ignore storage restrictions
                    }
                }
                router.replace("/dashboard/psychologist/profile?onboarding=1");
                return;
            }

            router.push("/login");

        } catch (err: unknown) {
            if (err instanceof TypeError) {
                setError("No se pudo conectar con el servidor. Verifica tu conexión e inténtalo nuevamente.");
            } else {
                setError(err instanceof Error && err.message ? err.message : "Ocurrió un error al crear la cuenta. Inténtalo nuevamente.");
            }
        } finally {
            setIsLoading(false);
        }
    };

    const handleSocialSuccess = (data: AuthResponse) => {
        setError("");
        authService.persistSession(data);
        trackSignUp("google", data.role || Role.PATIENT);
        router.push(authService.getDashboardRoute(data.role, data.email, data.requiresProfileCompletion));
    };

    return (
        <div className="min-h-screen bg-background flex flex-col md:flex-row relative">
            {/* Left Content (Visual) */}
            <div className={`hidden md:flex w-1/2 p-12 flex-col justify-between transition-colors duration-500 ${role === Role.PATIENT ? 'bg-primary/5' : 'bg-secondary/5'}`}>
                <div>
                    <Logo />
                </div>

                <div className="max-w-md">
                    <h1 className="text-4xl font-bold text-foreground mb-6">
                        {role === Role.PATIENT
                            ? "Tu viaje hacia el bienestar comienza aquí."
                            : "Únete a la red de profesionales que está cambiando vidas."}
                    </h1>
                    <p className="text-foreground/70 text-lg leading-relaxed">
                        {role === Role.PATIENT
                            ? "Accede a terapia de calidad, a tu propio ritmo y desde donde te sientas cómodo."
                            : "Gestiona tus pacientes, optimiza tu agenda y expande tu práctica con herramientas diseñadas para ti."}
                    </p>
                </div>

                <div className="flex gap-2">
                    <div className={`w-3 h-3 rounded-full transition-colors ${role === Role.PATIENT ? 'bg-primary' : 'bg-foreground/20'}`} />
                    <div className={`w-3 h-3 rounded-full transition-colors ${role === Role.PSYCHOLOGIST ? 'bg-secondary' : 'bg-foreground/20'}`} />
                </div>
            </div>

            {/* Right Content (Form) */}
            <div className="w-full md:w-1/2 flex items-center justify-center p-8 bg-background relative overflow-y-auto">
                <div className="w-full max-w-md space-y-8">
                    <div className="flex justify-between items-center mb-8">
                        <Link href="/login" className="text-sm font-medium text-foreground/60 hover:text-foreground flex items-center gap-2">
                            <ArrowLeft className="w-4 h-4" /> Volver al Inicio
                        </Link>
                        <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Paso 1 de 2</span>
                    </div>

                    <div className="bg-secondary/10 p-1 rounded-xl flex gap-1 mb-8">
                        <button
                            onClick={() => handleRoleChange(Role.PATIENT)}
                            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg text-sm font-medium transition-all ${role === Role.PATIENT
                                ? "bg-white shadow-md text-primary"
                                : "text-foreground/60 hover:bg-white/50 hover:text-foreground"
                                }`}
                        >
                            <User className="w-4 h-4" /> Soy Paciente
                        </button>
                        <button
                            onClick={() => handleRoleChange(Role.PSYCHOLOGIST)}
                            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg text-sm font-medium transition-all ${role === Role.PSYCHOLOGIST
                                ? "bg-white shadow-md text-secondary"
                                : "text-foreground/60 hover:bg-white/50 hover:text-foreground"
                                }`}
                        >
                            <Briefcase className="w-4 h-4" /> Soy Psicólogo
                        </button>
                    </div>

                    <AnimatePresence mode="wait">
                        <motion.form
                            key={role}
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            transition={{ duration: 0.3 }}
                            className="space-y-6"
                            data-clarity-mask="true"
                            noValidate
                            onSubmit={handleSubmit}
                        >
                            {error && (
                                <div className="p-3 rounded-lg bg-red-50 text-red-600 text-sm border border-red-100 flex items-center gap-2">
                                    <AlertTriangle className="w-4 h-4" />
                                    {error}
                                </div>
                            )}

                            {role === Role.PATIENT && (
                                <div className="space-y-4">
                                    <SocialAuthButtons
                                        mode="register"
                                        disabled={isLoading}
                                        onSuccess={handleSocialSuccess}
                                        onError={(message) => setError(message)}
                                    />
                                    <div className="relative">
                                        <div className="absolute inset-0 flex items-center">
                                            <div className="w-full border-t border-glass-border" />
                                        </div>
                                        <div className="relative flex justify-center text-xs uppercase">
                                            <span className="bg-background px-3 text-foreground/50">o regístrate con tu correo</span>
                                        </div>
                                    </div>
                                </div>
                            )}

                            <div className="grid grid-cols-2 gap-4">
                                <Input label="Nombre" name="firstName" placeholder="Tu nombre" value={formData.firstName} required autoComplete="given-name" onChange={handleChange} />
                                <Input label="Apellido" name="lastName" placeholder="Tu apellido" value={formData.lastName} required autoComplete="family-name" onChange={handleChange} />
                            </div>

                            <Input label="Correo Electrónico" name="email" type="email" placeholder="nombre@ejemplo.com" icon={<Mail />} value={formData.email} required autoComplete="email" onChange={handleChange} />

                            <Input label="Teléfono (WhatsApp)" name="phoneNumber" type="tel" placeholder="+57 300 123 4567" icon={<Phone />} value={formData.phoneNumber} required autoComplete="tel" onChange={handleChange} />

                            <div>
                                <Input
                                    label="Contraseña"
                                    name="password"
                                    type="password"
                                    placeholder="Crear contraseña segura"
                                    icon={<Lock />}
                                    value={formData.password}
                                    required
                                    autoComplete="new-password"
                                    onChange={handleChange}
                                />
                                <p className="text-xs text-foreground/50 mt-1 ml-1">
                                    Mínimo 6 caracteres, incluyendo mayúscula, minúscula, número y carácter especial (ej. !@#$).
                                </p>
                            </div>

                            {role === Role.PSYCHOLOGIST && (
                                <motion.div
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: "auto" }}
                                    className="space-y-4 pt-4 border-t border-glass-border"
                                >
                                    <div>
                                        <Input
                                            label="Número de ReTHUS"
                                            name="rethus"
                                            type="text"
                                            inputMode="numeric"
                                            pattern="[0-9]{1,10}"
                                            maxLength={10}
                                            placeholder="Ej: 1234567890"
                                            icon={<Award />}
                                            value={formData.rethus}
                                            onChange={handleRethusChange}
                                            required
                                        />
                                        <p className="text-xs text-foreground/50 mt-1 ml-1">
                                            Solo números, máximo 10 dígitos ({formData.rethus.length}/10).
                                        </p>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-foreground mb-1.5 ml-1">
                                            Hoja de Vida (CV)
                                        </label>
                                        <input
                                            type="file"
                                            accept=".pdf,.doc,.docx"
                                            onChange={(e) => setCvFile(e.target.files?.[0] || null)}
                                            className="w-full h-12 rounded-xl border border-input bg-background/50 px-4 text-sm focus:ring-2 focus:ring-secondary pt-2"
                                            required
                                        />
                                        <p className="text-xs text-foreground/50 mt-1 ml-1">
                                            Debes adjuntar tu Hoja de Vida, la cual debe incluir el Rethus.
                                        </p>
                                    </div>
                                    <div className="p-4 bg-yellow-50 border border-yellow-100 rounded-lg text-xs text-yellow-700">
                                        ℹ️ Tu perfil pasará por un proceso de verificación manual antes de ser activado.
                                    </div>
                                </motion.div>
                            )}

                            <div className="pt-4">
                                <Button
                                    className={`w-full h-12 text-lg font-medium shadow-xl ${role === Role.PATIENT ? "shadow-primary/20 bg-primary" : "shadow-secondary/20 bg-secondary hover:bg-secondary/90"
                                        }`}
                                    disabled={isLoading}
                                >
                                    {isLoading ? "Creando cuenta..." : "Comenzar ahora"}
                                </Button>
                                <p className="text-xs text-center text-foreground/50 mt-4">
                                    Al registrarte, aceptas nuestros <Link href="#" className="underline">Términos y Condiciones</Link> y <Link href="#" className="underline">Política de Privacidad</Link>.
                                </p>
                            </div>
                        </motion.form>
                    </AnimatePresence>
                </div>
            </div>
        </div>
    );
}

export default function RegisterPage() {
    return (
        <Suspense
            fallback={
                <div className="min-h-screen bg-background flex items-center justify-center">
                    <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
                </div>
            }
        >
            <RegisterPageContent />
        </Suspense>
    );
}
