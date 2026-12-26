import { fetchClient } from "@/lib/api-client";

export enum TimeSlotBand {
    Morning = 1,
    Afternoon = 2,
    Evening = 3,
}

export type DayPreference = "Any" | "Weekdays" | "Weekends";

export interface ErrorDetail {
    code: string;
    message: string;
}

export interface ApiResult<T> {
    isSuccess: boolean;
    data: T | null;
    errors: ErrorDetail[];
}

export interface PagedResult<T> {
    items: T[];
    pageNumber: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
    isFallbackMatch: boolean;
    fallbackMessage?: string | null;
}

export interface MatchingSpecialtyOption {
    id: number;
    name: string;
    description?: string | null;
}

export interface MatchingDepartmentOption {
    id: number;
    name: string;
}

export interface MatchingTimeBandOption {
    band: TimeSlotBand;
    label: string;
    rangeLabel: string;
}

export interface MatchingOptions {
    specialties: MatchingSpecialtyOption[];
    departments: MatchingDepartmentOption[];
    timeBands: MatchingTimeBandOption[];
}

export interface MatchPsychologistsRequest {
    specialtyIds: number[];
    preferredTimeBands: TimeSlotBand[];
    dayPreference: DayPreference;
    departmentId?: number | null;
    cityId?: number | null;
    anyLocation: boolean;
    pageNumber: number;
    pageSize: number;
}

export interface PsychologistMatchResult {
    id: number;
    firstName: string;
    lastName: string;
    specialization: string;
    bio: string;
    city: string;
    state: string;
    experienceYears: number;
    sessionRate: number;
    averageRating: number;
    reviewsCount: number;
    profilePicturePath?: string | null;
    isVerified: boolean;
    specialties: string[];
    services: string[];
    availableTimeBands: TimeSlotBand[];
    matchScore: number;
    matchTier: "Excellent" | "Great" | "Good";
    isFallbackMatch: boolean;
    matchedCriteria: string[];
    unmatchedCriteria: string[];
    nextAvailableSlot?: string | null;
}

export const matchingService = {
    async getOptions(): Promise<MatchingOptions> {
        const response = await fetchClient<ApiResult<MatchingOptions>>("/matching/options", {
            skipAuth: true,
        });
        if (!response || !response.isSuccess || !response.data) {
            throw new Error(response?.errors?.[0]?.message || "No se pudieron cargar las opciones de búsqueda.");
        }
        return response.data;
    },

    async findMatches(request: MatchPsychologistsRequest): Promise<PagedResult<PsychologistMatchResult>> {
        const response = await fetchClient<ApiResult<PagedResult<PsychologistMatchResult>>>("/psychologists/match", {
            method: "POST",
            body: JSON.stringify(request),
            skipAuth: true,
        });

        if (!response || !response.isSuccess || !response.data) {
            throw new Error(response?.errors?.[0]?.message || "No se pudieron calcular las recomendaciones.");
        }

        return response.data;
    },
};
