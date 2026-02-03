const BITPAY_API_URL = 'https://bitpay.com';
const BITPAY_TEST_URL = 'https://test.bitpay.com';

interface CreateInvoiceParams {
  price: number;
  currency: string;
  orderId: string;
  itemDesc: string;
  notificationURL: string;
  redirectURL: string;
  buyerEmail?: string;
}

interface BitPayInvoice {
  id: string;
  url: string;
  status: string;
  price: number;
  currency: string;
}

function getApiUrl(): string {
  return process.env.BITPAY_TEST_MODE === 'true' ? BITPAY_TEST_URL : BITPAY_API_URL;
}

export async function createInvoice(params: CreateInvoiceParams): Promise<BitPayInvoice> {
  const apiToken = process.env.BITPAY_API_TOKEN;
  
  if (!apiToken) {
    throw new Error('BITPAY_API_TOKEN not configured');
  }

  const response = await fetch(`${getApiUrl()}/invoices`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-accept-version': '2.0.0',
      'Authorization': apiToken,
    },
    body: JSON.stringify({
      price: params.price,
      currency: params.currency,
      orderId: params.orderId,
      itemDesc: params.itemDesc,
      notificationURL: params.notificationURL,
      redirectURL: params.redirectURL,
      transactionSpeed: 'medium',
      buyer: params.buyerEmail ? { email: params.buyerEmail } : undefined,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`BitPay API error: ${error}`);
  }

  const result = await response.json();
  return result.data;
}

export async function getInvoice(invoiceId: string): Promise<BitPayInvoice> {
  const apiToken = process.env.BITPAY_API_TOKEN;
  
  if (!apiToken) {
    throw new Error('BITPAY_API_TOKEN not configured');
  }

  const response = await fetch(`${getApiUrl()}/invoices/${invoiceId}`, {
    headers: {
      'Authorization': apiToken,
      'x-accept-version': '2.0.0',
    },
  });

  if (!response.ok) {
    throw new Error('Failed to get invoice');
  }

  const result = await response.json();
  return result.data;
}

export function isBitPayEnabled(): boolean {
  return !!process.env.BITPAY_API_TOKEN;
}
