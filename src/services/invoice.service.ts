import { fetchClient } from "@/lib/api-client";

export interface InvoiceDetail {
    id: number;
    appointmentId?: number;
    description: string;
    unitPrice: number;
    commissionAmount: number;
    total: number;
}

export interface Invoice {
    id: number;
    invoiceNumber: string;
    issueDate: string;
    totalAmount: number;
    type: number; // 0: ClientPurchase, 1: PsychologistPayout
    status: number; // 0: Issued, 1: Paid, 2: Cancelled, 3: Refunded
    patientId?: number;
    psychologistId?: number;
    paymentId?: number;
    details: InvoiceDetail[];
    payment?: {
        id: number;
        status: string;
        transactionId: string;
        paymentMethod: string;
    };
}

export interface PayoutCharge {
    code: string;
    name: string;
    category: string;
    percentage?: number | null;
    amount: number;
}

export interface PsychologistPayoutSummary {
    id: number;
    invoiceNumber: string;
    issueDate: string;
    status: string;
    sessionCount: number;
    packageSessionCount: number;
    individualSessionCount: number;
    grossAmount: number;
    totalCommission: number;
    totalCharges: number;
    netAmount: number;
    processedByName: string;
    processedByEmail?: string | null;
    paymentAccount?: string | null;
}

export interface PsychologistPayoutListResponse {
    items: PsychologistPayoutSummary[];
    totalCount: number;
    page: number;
    pageSize: number;
    totalPages: number;
    summaryGrossAmount: number;
    summaryTotalCharges: number;
    summaryNetAmount: number;
    summaryTotalSessions: number;
}

export interface PsychologistPayoutItem {
    detailId: number;
    appointmentId?: number | null;
    description: string;
    sessionDateTime?: string | null;
    durationMinutes: number;
    patientId?: number | null;
    patientName: string;
    patientDocument?: string | null;
    therapyName: string;
    isPackage: boolean;
    sessionPackageId?: number | null;
    packageTotalSessions?: number | null;
    packageDiscountPercentage?: number | null;
    packageTotalPaid?: number | null;
    baseSessionPrice: number;
    packageDiscountAmount: number;
    sessionPrice: number;
    commissionPercentage: number;
    commissionAmount: number;
    totalCharges: number;
    netAmount: number;
    charges: PayoutCharge[];
}

export interface PsychologistPayoutDetail {
    id: number;
    invoiceNumber: string;
    issueDate: string;
    status: string;
    psychologistId: number;
    psychologistName: string;
    paymentAccount?: string | null;
    processedByUserId?: string | null;
    processedByName: string;
    processedByEmail?: string | null;
    sessionCount: number;
    packageSessionCount: number;
    individualSessionCount: number;
    baseGrossAmount: number;
    totalPackageDiscount: number;
    grossAmount: number;
    totalCommission: number;
    totalCharges: number;
    netAmount: number;
    chargesSummary: PayoutCharge[];
    items: PsychologistPayoutItem[];
}

export interface PsychologistPayoutQueryParams {
    page?: number;
    pageSize?: number;
    startDate?: string;
    endDate?: string;
    search?: string;
}

export const invoiceService = {
    async getMyInvoices(): Promise<Invoice[]> {
        const response = await fetchClient<Invoice[]>('/invoice/my-invoices');
        return response || [];
    },

    async getInvoiceById(id: number): Promise<Invoice | null> {
        return fetchClient<Invoice>(`/invoice/${id}`);
    },

    async getMyPayouts(params: PsychologistPayoutQueryParams = {}): Promise<PsychologistPayoutListResponse> {
        const query = new URLSearchParams();
        if (params.page) query.append('page', params.page.toString());
        if (params.pageSize) query.append('pageSize', params.pageSize.toString());
        if (params.startDate) query.append('startDate', params.startDate);
        if (params.endDate) query.append('endDate', params.endDate);
        if (params.search?.trim()) query.append('search', params.search.trim());

        const queryString = query.toString();
        const response = await fetchClient<PsychologistPayoutListResponse>(
            `/invoice/my-payouts${queryString ? `?${queryString}` : ''}`
        );

        return response || {
            items: [],
            totalCount: 0,
            page: params.page || 1,
            pageSize: params.pageSize || 10,
            totalPages: 0,
            summaryGrossAmount: 0,
            summaryTotalCharges: 0,
            summaryNetAmount: 0,
            summaryTotalSessions: 0,
        };
    },

    async getMyPayoutDetail(id: number): Promise<PsychologistPayoutDetail | null> {
        return fetchClient<PsychologistPayoutDetail>(`/invoice/my-payouts/${id}`);
    }
};
