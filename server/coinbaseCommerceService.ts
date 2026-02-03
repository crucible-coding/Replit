const apiKey = process.env.COINBASE_COMMERCE_API_KEY;

if (!apiKey) {
  console.warn('COINBASE_COMMERCE_API_KEY not set - crypto payments will be disabled');
}

const API_BASE = 'https://api.commerce.coinbase.com';

export interface CreateChargeRequest {
  name: string;
  description: string;
  pricingType: 'fixed_price' | 'no_price';
  localPrice: {
    amount: string;
    currency: string;
  };
  metadata?: Record<string, string>;
  redirectUrl?: string;
  cancelUrl?: string;
}

export interface CoinbaseCharge {
  id: string;
  code: string;
  name: string;
  description: string;
  hosted_url: string;
  created_at: string;
  expires_at: string;
  pricing: {
    local: { amount: string; currency: string };
    bitcoin?: { amount: string; currency: string };
    ethereum?: { amount: string; currency: string };
    usdc?: { amount: string; currency: string };
  };
  payments: Array<{
    network: string;
    transaction_id: string;
    status: string;
    value: { amount: string; currency: string };
  }>;
  timeline: Array<{ status: string; time: string }>;
}

async function makeRequest(endpoint: string, options: RequestInit = {}): Promise<any> {
  if (!apiKey) throw new Error('Coinbase Commerce not configured');
  
  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'X-CC-Api-Key': apiKey,
      'X-CC-Version': '2018-03-22',
      ...options.headers,
    },
  });

  const data = await response.json();
  
  if (!response.ok) {
    throw new Error(data.error?.message || 'Coinbase Commerce API error');
  }
  
  return data;
}

export const coinbaseCommerceService = {
  isEnabled(): boolean {
    return !!apiKey;
  },

  async createCharge(request: CreateChargeRequest): Promise<CoinbaseCharge> {
    const result = await makeRequest('/charges', {
      method: 'POST',
      body: JSON.stringify({
        name: request.name,
        description: request.description,
        pricing_type: request.pricingType,
        local_price: request.localPrice,
        metadata: request.metadata,
        redirect_url: request.redirectUrl,
        cancel_url: request.cancelUrl,
      }),
    });
    
    return result.data;
  },

  async getCharge(chargeId: string): Promise<CoinbaseCharge> {
    const result = await makeRequest(`/charges/${chargeId}`);
    return result.data;
  },

  async listCharges(): Promise<CoinbaseCharge[]> {
    const result = await makeRequest('/charges');
    return result.data;
  },

  getSupportedCurrencies(): string[] {
    return ['BTC', 'ETH', 'USDC', 'DAI', 'LTC', 'BCH', 'DOGE', 'SHIB'];
  },

  verifyWebhookSignature(payload: string, signature: string, webhookSecret: string): boolean {
    const crypto = require('crypto');
    const expectedSignature = crypto
      .createHmac('sha256', webhookSecret)
      .update(payload)
      .digest('hex');
    return signature === expectedSignature;
  }
};
