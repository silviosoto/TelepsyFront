"use client";

import { useState, useEffect, useCallback } from "react";
import {
    matchingService,
    MatchingOptions,
    MatchPsychologistsRequest,
    PagedResult,
    PsychologistMatchResult,
    TimeSlotBand,
    DayPreference,
} from "@/services/matching.service";
import { locationService, CityUI } from "@/services/location.service";

const STORAGE_KEY = "telepsy_match_preferences_v1";

export interface MatchFormState {
    specialtyIds: number[];
    preferredTimeBands: TimeSlotBand[];
    dayPreference: DayPreference;
    departmentId: number | null;
    cityId: number | null;
    anyLocation: boolean;
}

const DEFAULT_FORM_STATE: MatchFormState = {
    specialtyIds: [],
    preferredTimeBands: [],
    dayPreference: "Any",
    departmentId: null,
    cityId: null,
    anyLocation: true,
};

export function usePsychologistMatch() {
    const [options, setOptions] = useState<MatchingOptions>({
        specialties: [],
        departments: [],
        timeBands: [
            { band: TimeSlotBand.Morning, label: "Mañana", rangeLabel: "06:00 – 12:00" },
            { band: TimeSlotBand.Afternoon, label: "Tarde", rangeLabel: "12:00 – 18:00" },
            { band: TimeSlotBand.Evening, label: "Noche", rangeLabel: "18:00 – 22:00" },
        ],
    });
    const [cities, setCities] = useState<CityUI[]>([]);
    const [isLoadingOptions, setIsLoadingOptions] = useState(true);
    const [isLoadingCities, setIsLoadingCities] = useState(false);

    const [formState, setFormState] = useState<MatchFormState>(DEFAULT_FORM_STATE);
    const [step, setStep] = useState<1 | 2 | 3 | "analyzing" | "results">(1);
    const [pageNumber, setPageNumber] = useState(1);
    const pageSize = 9;

    const [results, setResults] = useState<PagedResult<PsychologistMatchResult> | null>(null);
    const [isSearching, setIsSearching] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Load matching options on mount
    useEffect(() => {
        let isMounted = true;
        const load = async () => {
            setIsLoadingOptions(true);
            try {
                const data = await matchingService.getOptions();
                if (isMounted) {
                    setOptions(data);
                }
            } catch (err) {
                console.error("Failed to load matching options:", err);
                if (isMounted) {
                    setError("No pudimos cargar las opciones. Intenta recargar la página.");
                }
            } finally {
                if (isMounted) setIsLoadingOptions(false);
            }
        };
        load();
        return () => {
            isMounted = false;
        };
    }, []);

    // Rehydrate saved session state if user comes back from a psychologist profile
    useEffect(() => {
        if (typeof window === "undefined") return;
        try {
            const raw = sessionStorage.getItem(STORAGE_KEY);
            if (!raw) return;
            const parsed = JSON.parse(raw) as { formState?: MatchFormState; hasCompleted?: boolean };
            if (parsed.formState) {
                setFormState({ ...DEFAULT_FORM_STATE, ...parsed.formState });
                if (parsed.hasCompleted) {
                    // Auto-fetch results cleanly so returning from a profile keeps recommendations
                    executeSearch({ ...DEFAULT_FORM_STATE, ...parsed.formState }, 1, false);
                }
            }
        } catch {
            // Ignore malformed storage
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Load cities whenever departmentId changes
    useEffect(() => {
        if (!formState.departmentId) {
            setCities([]);
            return;
        }
        let isMounted = true;
        const loadCities = async () => {
            setIsLoadingCities(true);
            try {
                const data = await locationService.getCities(formState.departmentId!);
                if (isMounted) setCities(data);
            } catch (err) {
                console.error("Failed to load cities:", err);
                if (isMounted) setCities([]);
            } finally {
                if (isMounted) setIsLoadingCities(false);
            }
        };
        loadCities();
        return () => {
            isMounted = false;
        };
    }, [formState.departmentId]);

    const persistSession = (state: MatchFormState, hasCompleted: boolean) => {
        if (typeof window === "undefined") return;
        try {
            sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ formState: state, hasCompleted }));
        } catch {
            // Ignore storage quota errors
        }
    };

    const executeSearch = useCallback(
        async (targetState: MatchFormState, targetPage = 1, showAnalyzingAnimation = true) => {
            setError(null);
            setIsSearching(true);
            setPageNumber(targetPage);

            if (showAnalyzingAnimation) {
                setStep("analyzing");
            }

            const payload: MatchPsychologistsRequest = {
                specialtyIds: targetState.specialtyIds,
                preferredTimeBands: targetState.preferredTimeBands,
                dayPreference: targetState.dayPreference,
                departmentId: targetState.anyLocation ? null : targetState.departmentId,
                cityId: targetState.anyLocation ? null : targetState.cityId,
                anyLocation: targetState.anyLocation,
                pageNumber: targetPage,
                pageSize,
            };

            try {
                const [data] = await Promise.all([
                    matchingService.findMatches(payload),
                    showAnalyzingAnimation
                        ? new Promise((resolve) => setTimeout(resolve, 650))
                        : Promise.resolve(),
                ]);

                setResults(data);
                persistSession(targetState, true);
                setStep("results");
            } catch (err: unknown) {
                const message = err instanceof Error ? err.message : "Ocurrió un error al buscar psicólogos.";
                setError(message);
                setStep("results");
            } finally {
                setIsSearching(false);
            }
        },
        []
    );

    const updateFormState = useCallback((patch: Partial<MatchFormState>) => {
        setFormState((prev) => {
            const next = { ...prev, ...patch };
            persistSession(next, false);
            return next;
        });
    }, []);

    const toggleSpecialty = useCallback((id: number) => {
        setFormState((prev) => {
            const exists = prev.specialtyIds.includes(id);
            let nextIds: number[];
            if (exists) {
                nextIds = prev.specialtyIds.filter((item) => item !== id);
            } else {
                if (prev.specialtyIds.length >= 3) return prev;
                nextIds = [...prev.specialtyIds, id];
            }
            const next = { ...prev, specialtyIds: nextIds };
            persistSession(next, false);
            return next;
        });
    }, []);

    const toggleTimeBand = useCallback((band: TimeSlotBand) => {
        setFormState((prev) => {
            const exists = prev.preferredTimeBands.includes(band);
            const nextBands = exists
                ? prev.preferredTimeBands.filter((b) => b !== band)
                : [...prev.preferredTimeBands, band];
            const next = { ...prev, preferredTimeBands: nextBands };
            persistSession(next, false);
            return next;
        });
    }, []);

    const submitMatch = useCallback(() => {
        return executeSearch(formState, 1, true);
    }, [executeSearch, formState]);

    const goToPage = useCallback(
        (page: number) => {
            return executeSearch(formState, page, false);
        },
        [executeSearch, formState]
    );

    const resetWizard = useCallback(() => {
        setFormState(DEFAULT_FORM_STATE);
        setResults(null);
        setError(null);
        setPageNumber(1);
        setStep(1);
        if (typeof window !== "undefined") {
            sessionStorage.removeItem(STORAGE_KEY);
        }
    }, []);

    return {
        options,
        cities,
        isLoadingOptions,
        isLoadingCities,
        formState,
        step,
        setStep,
        pageNumber,
        results,
        isSearching,
        error,
        updateFormState,
        toggleSpecialty,
        toggleTimeBand,
        submitMatch,
        goToPage,
        resetWizard,
        executeSearch,
    };
}
