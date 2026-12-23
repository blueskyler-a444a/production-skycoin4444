import { z } from 'zod';
import { publicProcedure, protectedProcedure, router } from './_core/trpc';

const DISABLED = "Payments are disabled in this preview.";

// Payment helpers stay fail-closed. No session, receipt, invoice, or refund is invented.
export const paymentIntegration = {
  async createPaymentSession(_userId: string, _amount: number, _currency: string = 'USD') {
    return { success: false, sessionId: "", status: "disabled", message: DISABLED };
  },

  async processStripePayment(_sessionId: string, _token: string) {
    return { success: false, status: "disabled", message: DISABLED };
  },

  async processCryptoPayment(_sessionId: string, _walletAddress: string, _cryptoType: string) {
    return { success: false, status: "disabled", message: DISABLED };
  },

  async verifyPayment(transactionId: string) {
    return {
      transactionId,
      status: "disabled",
      verified: false,
      amount: 0,
      currency: "USD",
      method: null,
      message: DISABLED,
    };
  },

  async getPaymentHistory(_userId: string, _limit: number = 20) {
    return [];
  },

  async generateInvoice(transactionId: string, userId: string) {
    return {
      invoiceId: "",
      transactionId,
      userId,
      amount: 0,
      currency: "USD",
      status: "disabled",
      items: [],
      subtotal: 0,
      tax: 0,
      total: 0,
      pdfUrl: null,
      message: DISABLED,
    };
  },

  async refundPayment(transactionId: string, reason: string) {
    return {
      success: false,
      refundId: "",
      transactionId,
      reason,
      amount: 0,
      status: "disabled",
      message: DISABLED,
    };
  },

  calculateFees(amount: number, method: string) {
    return {
      method,
      amount,
      fee: 0,
      total: amount,
      feePercentage: 0,
      enabled: false,
      message: "Payment fees are unpublished while checkout is disabled.",
    };
  },
};

export const paymentRouter = router({
  createSession: protectedProcedure
    .input(z.object({
      amount: z.number().positive(),
      currency: z.enum(['USD', 'USDT', 'BTC']).default('USD'),
      description: z.string().optional(),
    }))
    .mutation(async () => {
      return { success: false, sessionId: "", status: "disabled", message: DISABLED };
    }),

  processStripe: protectedProcedure
    .input(z.object({
      sessionId: z.string(),
      token: z.string(),
    }))
    .mutation(async () => {
      return { success: false, status: "disabled", message: DISABLED };
    }),

  processCrypto: protectedProcedure
    .input(z.object({
      sessionId: z.string(),
      walletAddress: z.string(),
      cryptoType: z.enum(['USDT', 'BTC']),
    }))
    .mutation(async () => {
      return { success: false, status: "disabled", message: DISABLED };
    }),

  verifyPayment: protectedProcedure
    .input(z.object({ transactionId: z.string() }))
    .query(async ({ input }) => {
      return paymentIntegration.verifyPayment(input.transactionId);
    }),

  getHistory: protectedProcedure
    .input(z.object({ limit: z.number().default(20) }).optional())
    .query(async ({ ctx, input }) => {
      return paymentIntegration.getPaymentHistory(String(ctx.user.id), input?.limit || 20);
    }),

  generateInvoice: protectedProcedure
    .input(z.object({ transactionId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      return paymentIntegration.generateInvoice(input.transactionId, String(ctx.user.id));
    }),

  refundPayment: protectedProcedure
    .input(z.object({
      transactionId: z.string(),
      reason: z.string(),
    }))
    .mutation(async ({ input }) => {
      return paymentIntegration.refundPayment(input.transactionId, input.reason);
    }),

  calculateFees: publicProcedure
    .input(z.object({
      amount: z.number().positive(),
      method: z.enum(['stripe', 'usdt', 'btc']),
    }))
    .query(({ input }) => {
      return paymentIntegration.calculateFees(input.amount, input.method);
    }),

  getPaymentMethods: publicProcedure
    .query(() => {
      return {
        methods: [
          {
            id: 'stripe',
            name: 'Stripe (Credit/Debit)',
            icon: '💳',
            fee: 'Unpublished',
            speed: 'Disabled',
            supported: false,
          },
          {
            id: 'usdt',
            name: 'USDT (Ethereum)',
            icon: '₮',
            fee: 'Unpublished',
            speed: 'Disabled',
            supported: false,
          },
          {
            id: 'btc',
            name: 'Bitcoin',
            icon: '₿',
            fee: 'Unpublished',
            speed: 'Disabled',
            supported: false,
          },
        ],
      };
    }),

  getStats: publicProcedure
    .query(() => {
      return {
        totalTransactions: 0,
        totalVolume: 0,
        averageTransaction: 0,
        successRate: 0,
        topPaymentMethod: null,
        currencies: ['USD', 'USDT', 'BTC'],
        enabled: false,
        message: "Payment processing is disabled. No live volume or success-rate metrics are published.",
      };
    }),
});
