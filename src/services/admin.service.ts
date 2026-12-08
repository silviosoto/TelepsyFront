import { API_CONFIG } from "@/config";
import { fetchClient } from "@/lib/api-client";
import { normalizeSocialLinks, notifySocialLinksUpdated, SocialLinks } from "@/services/settings.service";

export const adminService = {
    async getPatients(page: number, pageSize: number, search?: string, date?: string) {
        const queryParams = new URLSearchParams({
            page: page.toString(),
            pageSize: pageSize.toString(),
        });

        if (search) queryParams.append('search', search);
        if (date) queryParams.append('date', date);

        return fetchClient(`/Admin/patients?${queryParams.toString()}`);
    },

    async getPsychologists(page: number, pageSize: number, search?: string, isVerified?: string, date?: string) {
        const queryParams = new URLSearchParams({
            page: page.toString(),
            pageSize: pageSize.toString(),
        });

        if (search) queryParams.append('search', search);
        if (isVerified && isVerified !== 'all') queryParams.append('isVerified', isVerified);
        if (date) queryParams.append('date', date);

        return fetchClient(`/Admin/psychologists?${queryParams.toString()}`);
    },

    async getPsychologistDetails(id: number) {
        return fetchClient(`/Admin/psychologists/${id}`);
    },

    async getPsychologistAppointments(id: number, page: number = 1, pageSize: number = 10, searchTerm?: string, startDate?: string, endDate?: string) {
        const queryParams = new URLSearchParams();
        queryParams.append('page', page.toString());
        queryParams.append('pageSize', pageSize.toString());
        if (searchTerm) queryParams.append('searchTerm', searchTerm);
        if (startDate) queryParams.append('startDate', startDate);
        if (endDate) queryParams.append('endDate', endDate);

        return fetchClient(`/Admin/psychologists/${id}/appointments?${queryParams.toString()}`);
    },

    async getPsychologistPayments(id: number, page: number = 1, pageSize: number = 10, searchTerm?: string, status?: string, startDate?: string, endDate?: string) {
        const queryParams = new URLSearchParams();
        queryParams.append('page', page.toString());
        queryParams.append('pageSize', pageSize.toString());
        if (searchTerm) queryParams.append('searchTerm', searchTerm);
        if (status && status !== 'all') queryParams.append('status', status);
        if (startDate) queryParams.append('startDate', startDate);
        if (endDate) queryParams.append('endDate', endDate);

        return fetchClient(`/Admin/psychologists/${id}/payments?${queryParams.toString()}`);
    },

    async approvePsychologist(id: number) {
        return fetchClient(`/Admin/psychologists/${id}/approve`, {
            method: 'POST'
        });
    },

    async rejectPsychologist(id: number, reason: string) {
        return fetchClient(`/Admin/psychologists/${id}/reject`, {
            method: 'POST',
            body: JSON.stringify({ reason })
        });
    },

    async getPaymentManagement(psychologistId?: number, patientId?: number, startDate?: string, endDate?: string, search?: string, status?: string, page: number = 1, pageSize: number = 10) {
        const queryParams = new URLSearchParams();
        queryParams.append('page', page.toString());
        queryParams.append('pageSize', pageSize.toString());
        if (psychologistId) queryParams.append('psychologistId', psychologistId.toString());
        if (patientId) queryParams.append('patientId', patientId.toString());
        if (search) queryParams.append('search', search);
        if (status && status !== 'all') queryParams.append('status', status);
        if (startDate) queryParams.append('startDate', startDate);
        if (endDate) queryParams.append('endDate', endDate);

        return fetchClient(`/Admin/payments?${queryParams.toString()}`);
    },

    async exportPaymentReport(psychologistId?: number, patientId?: number, startDate?: string, endDate?: string, search?: string, status?: string) {
        const queryParams = new URLSearchParams();
        if (psychologistId) queryParams.append('psychologistId', psychologistId.toString());
        if (patientId) queryParams.append('patientId', patientId.toString());
        if (search) queryParams.append('search', search);
        if (status && status !== 'all') queryParams.append('status', status);
        if (startDate) queryParams.append('startDate', startDate);
        if (endDate) queryParams.append('endDate', endDate);

        const token = localStorage.getItem('token');
        const response = await fetch(`${API_CONFIG.BASE_URL}/Admin/payments/export?${queryParams.toString()}`, {
            method: 'GET',
            headers: {
                'Accept': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                ...(token ? { Authorization: `Bearer ${token}` } : {})
            }
        });

        if (!response.ok) {
            const errorBody = await response.json().catch(() => ({}));
            throw new Error(errorBody.message || errorBody.error || 'No se pudo generar el reporte Excel.');
        }

        const blob = await response.blob();
        const currentDate = new Date();
        const fileName = `reporte-pagos-${currentDate.toISOString().slice(0, 10)}.xlsx`;
        const downloadUrl = window.URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = downloadUrl;
        anchor.download = fileName;
        anchor.click();
        window.URL.revokeObjectURL(downloadUrl);
    },

    async getAllPayments(page: number = 1, pageSize: number = 10, search?: string, identification?: string, status?: string, startDate?: string, endDate?: string) {
        const queryParams = new URLSearchParams();
        queryParams.append('page', page.toString());
        queryParams.append('pageSize', pageSize.toString());
        if (search) queryParams.append('search', search);
        if (identification) queryParams.append('identification', identification);
        if (status && status !== 'all') queryParams.append('status', status);
        if (startDate) queryParams.append('startDate', startDate);
        if (endDate) queryParams.append('endDate', endDate);

        return fetchClient(`/Admin/payments/all?${queryParams.toString()}`);
    },

    async processPayout(payoutRequest: { psychologistId: number, appointmentIds: number[] }) {
        return fetchClient(`/Admin/payments/payout`, {
            method: 'POST',
            body: JSON.stringify(payoutRequest)
        });
    },

    async markPaymentAsPaid(paymentId: number) {
        return fetchClient(`/Admin/payments/${paymentId}/mark-paid`, {
            method: 'POST'
        });
    },

    async getCommissionRate() {
        return fetchClient(`/Admin/commission`);
    },

    async updateCommissionRate(data: { rate: number }) {
        return fetchClient(`/Admin/commission`, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
    },

    async getPackageDiscounts() {
        return fetchClient(`/Admin/packages/discounts`);
    },

    async updatePackageDiscounts(data: { discount4Sessions: number, discount8Sessions: number, discount12Sessions: number }) {
        return fetchClient(`/Admin/packages/discounts`, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
    },

    async getSocialLinks(): Promise<SocialLinks> {
        const data = await fetchClient<SocialLinks>(`/Admin/social-links`);
        return normalizeSocialLinks(data);
    },

    async updateSocialLinks(data: SocialLinks): Promise<SocialLinks> {
        const updated = await fetchClient<SocialLinks>(`/Admin/social-links`, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
        const normalized = normalizeSocialLinks(updated ?? data);
        notifySocialLinksUpdated(normalized);
        return normalized;
    }
};
