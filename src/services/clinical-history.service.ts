import { fetchClient } from "@/lib/api-client";

export interface ServiceAttentionRecord {
    id: number;
    patientId: number;
    psychologistId: number;
    psychologistName: string;
    therapyId: number;
    therapyName: string;
    initialAppointmentId?: number;
    createdAt: string;
    lastUpdatedAt?: string;
    status: string;
    physicalExam: {
        lacerations: string;
        hematomas: string;
        burns: string;
        scars: string;
        fractures: string;
        physicalObservations: string;
    };
    relatedFactors: {
        familyEnvironmentRelated: string;
        socialEnvironmentRelated: string;
        academicEnvironmentRelated: string;
        individualCharacteristicsRelated: string;
    };
    mentalStateExam: {
        consciousnessLevel: string;
        attention: string;
        sensoryPerception: string;
        affect: string;
        language: string;
        orientation: string;
        sleep: string;
        thought: string;
        motorConduct: string;
        memory: string;
        feedingPattern: string;
        intelligence: string;
        reasoningLevel: string;
        postureAndAttitude: string;
    };
    initialConcept: {
        analysis: string;
        mainDiagnosis: string;
        treatmentPlan: string;
        objectives: string;
        recommendations: string;
        commitments: string;
    };
    evolutionNotesCount?: number;
}

export interface EvolutionNote {
    id?: number;
    patientId: number;
    psychologistId?: number;
    psychologistName?: string;
    appointmentId?: number;
    serviceAttentionRecordId?: number;
    therapyId?: number;
    therapyName?: string;
    date?: string;
    sessionNumber: number;
    reasonForSession: string; // Observaciones de sesión / Subjetivo
    interventions: string; // Técnicas aplicadas
    focusedMentalExam: string; // Examen mental focalizado
    evolution: string; // Apreciación diagnóstica
    therapeuticPlan: string; // Compromisos / Plan en casa
    nextAppointmentDate?: string;
    professionalSignature: string;
}

export const clinicalHistoryService = {
    // ==========================================
    // NIVEL 1: HISTORIA CLÍNICA (EXPEDIENTE MADRE)
    // ==========================================
    async checkHistoryExists(patientId: number): Promise<{ exists: boolean }> {
        const res = await fetchClient<{ exists: boolean }>(`/ClinicalHistory/exists/${patientId}`);
        return res || { exists: false };
    },

    async getClinicalHistory(patientId: number) {
        return fetchClient(`/ClinicalHistory/${patientId}`);
    },

    async updateClinicalHistory(patientId: number, data: any) {
        return fetchClient(`/ClinicalHistory/${patientId}`, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
    },

    async saveClinicalHistory(patientId: number, data: any) {
        return this.updateClinicalHistory(patientId, data);
    },

    // ========================================================
    // NIVEL 2: REGISTRO DE ATENCIÓN (VALORACIÓN INICIAL SERVICIO)
    // ========================================================
    async getServiceAttentionRecords(patientId: number): Promise<ServiceAttentionRecord[]> {
        const res = await fetchClient<ServiceAttentionRecord[]>(`/ServiceAttentionRecords/patient/${patientId}`);
        return res || [];
    },

    async getActiveServiceRecord(patientId: number, therapyId: number): Promise<{ exists: boolean; record?: ServiceAttentionRecord }> {
        const res = await fetchClient<{ exists: boolean; record?: ServiceAttentionRecord }>(`/ServiceAttentionRecords/active/${patientId}/${therapyId}`);
        return res || { exists: false };
    },

    async getServiceAttentionRecordById(id: number): Promise<ServiceAttentionRecord | null> {
        return fetchClient<ServiceAttentionRecord>(`/ServiceAttentionRecords/${id}`);
    },

    async createServiceAttentionRecord(data: Partial<ServiceAttentionRecord>): Promise<ServiceAttentionRecord> {
        const res = await fetchClient<ServiceAttentionRecord>(`/ServiceAttentionRecords`, {
            method: 'POST',
            body: JSON.stringify(data)
        });
        if (!res) throw new Error("No response from server");
        return res;
    },

    async updateServiceAttentionRecord(id: number, data: Partial<ServiceAttentionRecord>): Promise<ServiceAttentionRecord> {
        const res = await fetchClient<ServiceAttentionRecord>(`/ServiceAttentionRecords/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
        if (!res) throw new Error("No response from server");
        return res;
    },

    // ========================================================
    // NIVEL 3: NOTAS DE EVOLUCIÓN (SEGUIMIENTO POR SESIÓN)
    // ========================================================
    async getEvolutionNotesForRecord(serviceAttentionRecordId: number): Promise<EvolutionNote[]> {
        const res = await fetchClient<EvolutionNote[]>(`/PsychologyNotes/record/${serviceAttentionRecordId}`);
        return res || [];
    },

    async getEvolutionNoteByAppointment(appointmentId: number): Promise<{ exists: boolean; note?: EvolutionNote }> {
        const res = await fetchClient<{ exists: boolean; note?: EvolutionNote }>(`/PsychologyNotes/appointment/${appointmentId}`);
        return res || { exists: false };
    },

    async getEvolutionNotesForPatient(patientId: number): Promise<EvolutionNote[]> {
        const res = await fetchClient<EvolutionNote[]>(`/PsychologyNotes/${patientId}`);
        return res || [];
    },

    async createEvolutionNote(data: Partial<EvolutionNote>): Promise<{ message: string; noteId: number; note: EvolutionNote }> {
        const res = await fetchClient<{ message: string; noteId: number; note: EvolutionNote }>(`/PsychologyNotes`, {
            method: 'POST',
            body: JSON.stringify(data)
        });
        if (!res) throw new Error("No response from server");
        return res;
    },

    async updateEvolutionNote(id: number, data: Partial<EvolutionNote>): Promise<{ message: string; note: EvolutionNote }> {
        const res = await fetchClient<{ message: string; note: EvolutionNote }>(`/PsychologyNotes/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
        if (!res) throw new Error("No response from server");
        return res;
    }
};
