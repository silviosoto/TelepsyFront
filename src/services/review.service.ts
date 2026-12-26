import { fetchClient } from "@/lib/api-client";

export interface CreateReviewRequest {
    appointmentId: number;
    rating: number;
    comment?: string | null;
    isAnonymous: boolean;
}

export interface PublicReview {
    id: number;
    appointmentId: number;
    psychologistId: number;
    rating: number;
    comment?: string | null;
    isAnonymous: boolean;
    authorDisplayName: string;
    authorInitials: string;
    therapyName?: string | null;
    createdAt: string;
}

export interface PsychologistReviewsResponse {
    psychologistId: number;
    averageRating: number;
    totalCount: number;
    pageNumber: number;
    pageSize: number;
    totalPages: number;
    ratingDistribution: Record<string, number>;
    items: PublicReview[];
}

export interface AppointmentReviewEligibility {
    appointmentId: number;
    psychologistId: number;
    psychologistName?: string | null;
    therapyName?: string | null;
    canReview: boolean;
    hasReview: boolean;
    reason?: string | null;
    existingReview?: PublicReview | null;
}

export const reviewService = {
    async createReview(payload: CreateReviewRequest): Promise<PublicReview> {
        const result = await fetchClient<PublicReview>("/reviews", {
            method: "POST",
            body: JSON.stringify(payload),
        });
        if (!result) {
            throw new Error("No se recibió confirmación del servidor al guardar la reseña.");
        }
        return result;
    },

    async getPsychologistReviews(
        psychologistId: number,
        pageNumber: number = 1,
        pageSize: number = 10
    ): Promise<PsychologistReviewsResponse> {
        const result = await fetchClient<PsychologistReviewsResponse>(
            `/reviews/psychologist/${psychologistId}?pageNumber=${pageNumber}&pageSize=${pageSize}`,
            { skipAuth: true }
        );

        return (
            result ?? {
                psychologistId,
                averageRating: 0,
                totalCount: 0,
                pageNumber,
                pageSize,
                totalPages: 0,
                ratingDistribution: { "5": 0, "4": 0, "3": 0, "2": 0, "1": 0 },
                items: [],
            }
        );
    },

    async getAppointmentEligibility(appointmentId: number): Promise<AppointmentReviewEligibility | null> {
        return fetchClient<AppointmentReviewEligibility>(
            `/reviews/appointment/${appointmentId}/eligibility`
        );
    },
};

