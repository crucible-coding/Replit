const COINGATE_API_URL = 'https://api.coingate.com/v2';

interface CreateOrderParams {
  orderId: string;
  priceAmount: number;
  priceCurrency: string;
  receiveCurrency: string;
  title: string;
  description: string;
  callbackUrl: string;
  cancelUrl: string;
  successUrl: string;
}

interface CoinGateOrder {
  id: number;
  status: string;
  price_amount: string;
  price_currency: string;
  receive_currency: string;
  payment_url: string;
  order_id: string;
  title: string;
  created_at: string;
}

export async function createOrder(params: CreateOrderParams): Promise<CoinGateOrder> {
  const apiKey = process.env.COINGATE_API_KEY;
  
  if (!apiKey) {
    throw new Error('COINGATE_API_KEY not configured');
  }

  const response = await fetch(`${COINGATE_API_URL}/orders`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      order_id: params.orderId,
      price_amount: params.priceAmount,
      price_currency: params.priceCurrency,
      receive_currency: params.receiveCurrency,
      title: params.title,
      description: params.description,
      callback_url: params.callbackUrl,
      cancel_url: params.cancelUrl,
      success_url: params.successUrl,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`CoinGate API error: ${error}`);
  }

  return response.json();
}

export async function getOrder(orderId: number): Promise<CoinGateOrder> {
  const apiKey = process.env.COINGATE_API_KEY;
  
  if (!apiKey) {
    throw new Error('COINGATE_API_KEY not configured');
  }

  const response = await fetch(`${COINGATE_API_URL}/orders/${orderId}`, {
    headers: {
      'Authorization': `Bearer ${apiKey}`,
    },
  });

  if (!response.ok) {
    throw new Error('Failed to get order');
  }

  return response.json();
}

export function isCoinGateEnabled(): boolean {
  return !!process.env.COINGATE_API_KEY;
}
