import { fetchClient } from "@/lib/api-client";

export interface WompiCheckoutData {
    publicKey: string;
    currency: string;
    amountInCents: number;
    reference: string;
    integritySignature: string;
    redirectUrl: string;
}

export interface PaymentStatus {
    reference: string;
    status: string;
    amount: number;
    currency: string;
    transactionId?: string | null;
}

export const paymentService = {
    async getPaymentHistory() {
        return fetchClient('/payments/history');
    },

    async getPaymentDetails(id: string) {
        return fetchClient(`/payments/${id}`);
    },

    async getCheckoutData(invoiceId: number) {
        return fetchClient<WompiCheckoutData>(`/payment/checkout/${invoiceId}`);
    },

    async getPaymentStatus(reference: string) {
        return fetchClient<PaymentStatus>(`/payment/status?reference=${encodeURIComponent(reference)}`);
    }
};
