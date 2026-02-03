import NOWPaymentsApi from '@nowpaymentsio/nowpayments-api-js';

const apiKey = process.env.NOWPAYMENTS_API_KEY;

if (!apiKey) {
  console.warn('NOWPAYMENTS_API_KEY not set - crypto payments will be disabled');
}

const api = apiKey ? new NOWPaymentsApi({ apiKey }) : null;

export interface CryptoPaymentRequest {
  priceAmount: number;
  priceCurrency: string;
  payCurrency: string;
  orderId: string;
  orderDescription: string;
  ipnCallbackUrl?: string;
}

export interface CryptoPayment {
  payment_id: string;
  payment_status: string;
  pay_address: string;
  pay_amount: number;
  pay_currency: string;
  price_amount: number;
  price_currency: string;
  order_id: string;
  order_description: string;
  created_at: string;
  expiration_estimate_date: string;
}

export const nowPaymentsService = {
  isEnabled(): boolean {
    return !!api;
  },

  async getStatus(): Promise<{ message: string }> {
    if (!api) throw new Error('NOWPayments not configured');
    const result = await api.status();
    if (result instanceof Error) throw result;
    return { message: result.message || 'OK' };
  },

  async getCurrencies(): Promise<string[]> {
    if (!api) throw new Error('NOWPayments not configured');
    const result = await api.getCurrencies();
    if (result instanceof Error) throw result;
    return (result as any).currencies || [];
  },

  async getMinimumPaymentAmount(currency: string): Promise<number> {
    if (!api) throw new Error('NOWPayments not configured');
    const result = await api.getMinimumPaymentAmount({ currency_from: currency, currency_to: 'usd' });
    if (result instanceof Error) throw result;
    return (result as any).min_amount || 0;
  },

  async getEstimatedPrice(amount: number, currencyFrom: string, currencyTo: string): Promise<number> {
    if (!api) throw new Error('NOWPayments not configured');
    const result = await api.getEstimatePrice({
      amount,
      currency_from: currencyFrom,
      currency_to: currencyTo
    });
    if (result instanceof Error) throw result;
    return (result as any).estimated_amount || 0;
  },

  async createPayment(request: CryptoPaymentRequest): Promise<CryptoPayment> {
    if (!api) throw new Error('NOWPayments not configured');
    
    const payment = await api.createPayment({
      price_amount: request.priceAmount,
      price_currency: request.priceCurrency,
      pay_currency: request.payCurrency,
      order_id: request.orderId,
      order_description: request.orderDescription,
      ipn_callback_url: request.ipnCallbackUrl
    });

    if (payment instanceof Error) throw payment;
    return payment as unknown as CryptoPayment;
  },

  async createInvoice(request: CryptoPaymentRequest): Promise<{ id: string; invoice_url: string }> {
    if (!api) throw new Error('NOWPayments not configured');
    
    const invoice = await api.createInvoice({
      price_amount: request.priceAmount,
      price_currency: request.priceCurrency,
      order_id: request.orderId,
      order_description: request.orderDescription
    });

    if (invoice instanceof Error) throw invoice;
    return invoice as unknown as { id: string; invoice_url: string };
  },

  async getPaymentStatus(paymentId: string): Promise<CryptoPayment> {
    if (!api) throw new Error('NOWPayments not configured');
    const result = await api.getPaymentStatus({ payment_id: paymentId });
    if (result instanceof Error) throw result;
    return result as unknown as CryptoPayment;
  }
};
