"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Sparkles, AlertTriangle, RotateCcw } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/sections/Footer";
import { Button } from "@/components/Button";
import { usePsychologistMatch } from "@/hooks/usePsychologistMatch";
import { MatchProgressHeader } from "./MatchProgressHeader";
import { StepSpecialty } from "./steps/StepSpecialty";
import { StepAvailability } from "./steps/StepAvailability";
import { StepLocation } from "./steps/StepLocation";
import { MatchAnalyzingState } from "./MatchAnalyzingState";
import { MatchSummaryBar } from "./MatchSummaryBar";
import { MatchResultsGrid } from "./MatchResultsGrid";
import { trackMatchCompleted, trackMatchStep } from "@/lib/analytics";

interface MatchWizardProps {
    isDashboard?: boolean;
    isModal?: boolean;
    onStepChange?: (step: 1 | 2 | 3 | "analyzing" | "results") => void;
}

export function MatchWizard({
    isDashboard = false,
    isModal = false,
    onStepChange,
}: MatchWizardProps) {
    const {
        options,
        cities,
        isLoadingOptions,
        isLoadingCities,
        formState,
        step,
        setStep,
        results,
        isSearching,
        error,
        optionsError,
        reloadOptions,
        updateFormState,
        toggleSpecialty,
        toggleTimeBand,
        submitMatch,
        goToPage,
        resetWizard,
    } = usePsychologistMatch();

    const handleNext = () => {
        if (step === 1) setStep(2);
        else if (step === 2) setStep(3);
        else if (step === 3) submitMatch();
    };

    const handleBack = () => {
        if (step === 2) setStep(1);
        else if (step === 3) setStep(2);
    };

    const isWizardStep = step === 1 || step === 2 || step === 3;
    const canFinishStep3 = formState.anyLocation || Boolean(formState.departmentId);
    const surface = isDashboard ? "dashboard" : "public";
    const lastTrackedResultKeyRef = useRef<string | null>(null);

    useEffect(() => {
        onStepChange?.(step);
    }, [step, onStepChange]);

    useEffect(() => {
        if (step === 1 || step === 2 || step === 3) {
            trackMatchStep(step, surface);
        }
    }, [step, surface]);

    useEffect(() => {
        if (step !== "results" || !results || isSearching) return;
        const resultKey = `${results.totalCount}-${formState.specialtyIds.join(",")}-${formState.preferredTimeBands.join(",")}-${formState.dayPreference}-${formState.anyLocation}-${formState.departmentId ?? ""}-${formState.cityId ?? ""}`;
        if (lastTrackedResultKeyRef.current === resultKey) return;
        lastTrackedResultKeyRef.current = resultKey;

        trackMatchCompleted({
            specialtiesCount: formState.specialtyIds.length,
            timeBandsCount: formState.preferredTimeBands.length,
            dayPreference: formState.dayPreference,
            anyLocation: formState.anyLocation,
            resultsCount: results.totalCount,
            surface,
        });
    }, [step, results, isSearching, formState, surface]);

    const showChrome = !isDashboard && !isModal;

    return (
        <main className={showChrome ? "min-h-screen bg-background flex flex-col" : "min-h-0"}>
            {showChrome && <Navbar />}

            <section
                className={
                    isModal
                        ? "p-5 sm:p-7 md:p-8"
                        : isDashboard
                            ? "pb-12"
                            : "flex-1 pt-28 md:pt-32 pb-20 px-4 sm:px-6 relative overflow-hidden"
                }
            >
                {showChrome && (
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-96 pointer-events-none -z-10">
                        <div className="absolute top-10 left-1/4 w-72 h-72 bg-primary/8 rounded-full blur-3xl" />
                        <div className="absolute top-16 right-1/4 w-72 h-72 bg-teal-500/8 rounded-full blur-3xl" />
                    </div>
                )}

                <div className={step === "results" ? "max-w-7xl mx-auto" : "max-w-3xl mx-auto"}>
                    {/* Results Header */}
                    {step === "results" && (
                        <div className="text-center max-w-2xl mx-auto mb-8">
                            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-500/10 text-teal-700 text-xs font-bold mb-3">
                                <Sparkles className="w-3.5 h-3.5" />
                                Recomendación personalizada
                            </div>
                            <h1 className="text-2xl md:text-4xl font-bold text-foreground mb-2">
                                Psicólogos recomendados para ti
                            </h1>
                            <p className="text-foreground/65 text-sm md:text-base">
                                Ordenados según tu especialidad, disponibilidad horaria y preferencia de ubicación.
                            </p>
                        </div>
                    )}

                    {/* Wizard Card */}
                    {isWizardStep && (
                        <div
                            className={
                                isModal
                                    ? ""
                                    : "bg-white rounded-3xl p-6 sm:p-8 md:p-10 shadow-xl shadow-primary/5 border border-glass-border"
                            }
                        >
                            <MatchProgressHeader currentStep={step} isDashboard={isDashboard} />

                            {optionsError && (
                                <div className="mb-6 p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3">
                                    <div className="flex items-start gap-2.5 text-sm text-amber-900">
                                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                                        <span>{optionsError}</span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => void reloadOptions()}
                                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-900 hover:text-primary transition-colors cursor-pointer"
                                    >
                                        <RotateCcw className="w-3.5 h-3.5" />
                                        Reintentar
                                    </button>
                                </div>
                            )}

                            <AnimatePresence mode="wait">
                                <motion.div
                                    key={step}
                                    initial={{ opacity: 0, x: 18 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, x: -18 }}
                                    transition={{ duration: 0.22 }}
                                >
                                    {step === 1 && (
                                        <StepSpecialty
                                            specialties={options.specialties}
                                            selectedIds={formState.specialtyIds}
                                            isLoading={isLoadingOptions}
                                            onToggle={toggleSpecialty}
                                            onClearAndContinue={() => {
                                                updateFormState({ specialtyIds: [] });
                                                setStep(2);
                                            }}
                                        />
                                    )}

                                    {step === 2 && (
                                        <StepAvailability
                                            timeBands={options.timeBands}
                                            selectedBands={formState.preferredTimeBands}
                                            dayPreference={formState.dayPreference}
                                            onToggleBand={toggleTimeBand}
                                            onChangeDayPreference={(dayPreference) =>
                                                updateFormState({ dayPreference })
                                            }
                                        />
                                    )}

                                    {step === 3 && (
                                        <StepLocation
                                            departments={options.departments}
                                            cities={cities}
                                            isLoadingCities={isLoadingCities}
                                            anyLocation={formState.anyLocation}
                                            departmentId={formState.departmentId}
                                            cityId={formState.cityId}
                                            onChangeAnyLocation={(anyLocation) =>
                                                updateFormState({
                                                    anyLocation,
                                                    ...(anyLocation ? { departmentId: null, cityId: null } : {}),
                                                })
                                            }
                                            onChangeDepartment={(departmentId) =>
                                                updateFormState({ departmentId, cityId: null })
                                            }
                                            onChangeCity={(cityId) => updateFormState({ cityId })}
                                        />
                                    )}
                                </motion.div>
                            </AnimatePresence>

                            {/* Navigation Footer */}
                            <div className="mt-8 pt-6 border-t border-slate-100 flex items-center justify-between gap-4">
                                {step > 1 ? (
                                    <Button variant="ghost" type="button" onClick={handleBack}>
                                        <ArrowLeft className="w-4 h-4 mr-2" />
                                        Atrás
                                    </Button>
                                ) : (
                                    <div />
                                )}

                                {step < 3 ? (
                                    <Button type="button" onClick={handleNext} className="gap-2">
                                        Continuar
                                        <ArrowRight className="w-4 h-4" />
                                    </Button>
                                ) : (
                                    <Button
                                        type="button"
                                        disabled={!canFinishStep3}
                                        onClick={handleNext}
                                        className="gap-2 shadow-xl shadow-primary/20"
                                    >
                                        <Sparkles className="w-4 h-4" />
                                        Ver mis psicólogos recomendados
                                    </Button>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Analyzing State */}
                    {step === "analyzing" && (
                        <div
                            className={
                                isModal
                                    ? ""
                                    : "bg-white rounded-3xl shadow-xl shadow-primary/5 border border-glass-border"
                            }
                        >
                            <MatchAnalyzingState />
                        </div>
                    )}

                    {/* Results View */}
                    {step === "results" && (
                        <>
                            <MatchSummaryBar
                                formState={formState}
                                options={options}
                                cities={cities}
                                onEditStep={(target) => setStep(target)}
                                onReset={resetWizard}
                            />
                            <MatchResultsGrid
                                results={results}
                                isSearching={isSearching}
                                error={error}
                                isDashboard={isDashboard}
                                onPageChange={goToPage}
                                onReset={resetWizard}
                            />
                        </>
                    )}
                </div>
            </section>

            {showChrome && <Footer />}
        </main>
    );
}
