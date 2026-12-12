"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Globe, MapPin, Check, Loader2 } from "lucide-react";
import { MatchingDepartmentOption } from "@/services/matching.service";
import { CityUI } from "@/services/location.service";
import { cn } from "@/lib/utils";

interface StepLocationProps {
    departments: MatchingDepartmentOption[];
    cities: CityUI[];
    isLoadingCities: boolean;
    anyLocation: boolean;
    departmentId: number | null;
    cityId: number | null;
    onChangeAnyLocation: (anyLocation: boolean) => void;
    onChangeDepartment: (departmentId: number | null) => void;
    onChangeCity: (cityId: number | null) => void;
}

export function StepLocation({
    departments,
    cities,
    isLoadingCities,
    anyLocation,
    departmentId,
    cityId,
    onChangeAnyLocation,
    onChangeDepartment,
    onChangeCity,
}: StepLocationProps) {
    return (
        <div>
            <div className="mb-6">
                <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-2">
                    ¿Dónde quieres que esté el psicólogo?
                </h2>
                <p className="text-foreground/65">
                    Todas las sesiones son por videollamada segura. Puedes elegir una ciudad específica o ver especialistas de todo el país.
                </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 mb-6">
                {/* Online / Any location */}
                <button
                    type="button"
                    aria-pressed={anyLocation}
                    onClick={() => onChangeAnyLocation(true)}
                    className={cn(
                        "text-left p-5 rounded-2xl border-2 transition-all duration-200 cursor-pointer relative",
                        anyLocation
                            ? "bg-teal-50/60 border-teal-500 shadow-lg shadow-teal-500/10"
                            : "bg-white border-slate-200 hover:border-primary/40"
                    )}
                >
                    <div className="flex items-start justify-between mb-3">
                        <div className="w-11 h-11 rounded-2xl bg-teal-100 text-teal-700 flex items-center justify-center">
                            <Globe className="w-6 h-6" />
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-teal-500/15 text-teal-700">
                                Más opciones
                            </span>
                            <div
                                className={cn(
                                    "w-5 h-5 rounded-full flex items-center justify-center border",
                                    anyLocation
                                        ? "bg-teal-600 border-teal-600 text-white"
                                        : "border-slate-300 bg-white"
                                )}
                            >
                                {anyLocation && <Check className="w-3.5 h-3.5" />}
                            </div>
                        </div>
                    </div>
                    <div className="font-bold text-base text-foreground">
                        No importa la ubicación (100% Online)
                    </div>
                    <p className="text-xs text-foreground/60 mt-1">
                        Priorizamos tu especialidad y disponibilidad horaria entre todos los psicólogos verificados.
                    </p>
                </button>

                {/* Specific location */}
                <button
                    type="button"
                    aria-pressed={!anyLocation}
                    onClick={() => onChangeAnyLocation(false)}
                    className={cn(
                        "text-left p-5 rounded-2xl border-2 transition-all duration-200 cursor-pointer relative",
                        !anyLocation
                            ? "bg-primary/5 border-primary shadow-lg shadow-primary/10"
                            : "bg-white border-slate-200 hover:border-primary/40"
                    )}
                >
                    <div className="flex items-start justify-between mb-3">
                        <div className="w-11 h-11 rounded-2xl bg-primary/15 text-primary flex items-center justify-center">
                            <MapPin className="w-6 h-6" />
                        </div>
                        <div
                            className={cn(
                                "w-5 h-5 rounded-full flex items-center justify-center border",
                                !anyLocation
                                    ? "bg-primary border-primary text-white"
                                    : "border-slate-300 bg-white"
                            )}
                        >
                            {!anyLocation && <Check className="w-3.5 h-3.5" />}
                        </div>
                    </div>
                    <div className="font-bold text-base text-foreground">
                        Elegir departamento y ciudad
                    </div>
                    <p className="text-xs text-foreground/60 mt-1">
                        Daremos mayor puntaje a psicólogos ubicados en la ciudad o región que prefieras.
                    </p>
                </button>
            </div>

            {/* Cascading Department & City Selectors */}
            <AnimatePresence initial={false}>
                {!anyLocation && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.25 }}
                        className="overflow-hidden"
                    >
                        <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 grid sm:grid-cols-2 gap-4">
                            <div>
                                <label
                                    htmlFor="match-department"
                                    className="block text-sm font-semibold text-foreground mb-2"
                                >
                                    Departamento
                                </label>
                                <select
                                    id="match-department"
                                    value={departmentId ?? ""}
                                    onChange={(e) => {
                                        const val = e.target.value ? Number(e.target.value) : null;
                                        onChangeDepartment(val);
                                        onChangeCity(null);
                                    }}
                                    className="w-full h-12 px-4 rounded-xl bg-white border border-slate-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-foreground text-sm"
                                >
                                    <option value="">Selecciona un departamento</option>
                                    {departments.map((dept) => (
                                        <option key={dept.id} value={dept.id}>
                                            {dept.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label
                                    htmlFor="match-city"
                                    className="block text-sm font-semibold text-foreground mb-2 flex items-center gap-2"
                                >
                                    <span>Ciudad (opcional)</span>
                                    {isLoadingCities && <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />}
                                </label>
                                <select
                                    id="match-city"
                                    disabled={!departmentId || isLoadingCities}
                                    value={cityId ?? ""}
                                    onChange={(e) => {
                                        const val = e.target.value ? Number(e.target.value) : null;
                                        onChangeCity(val);
                                    }}
                                    className="w-full h-12 px-4 rounded-xl bg-white border border-slate-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-foreground text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <option value="">
                                        {!departmentId
                                            ? "Primero elige un departamento"
                                            : isLoadingCities
                                                ? "Cargando ciudades..."
                                                : "Todas las ciudades del departamento"}
                                    </option>
                                    {cities.map((city) => (
                                        <option key={city.id} value={city.id}>
                                            {city.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
