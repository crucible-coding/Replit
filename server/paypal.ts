// PayPal Integration - using REST API directly
import { Request, Response } from "express";

const { PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET } = process.env;

const PAYPAL_API_URL = process.env.NODE_ENV === 'production' 
  ? 'https://api-m.paypal.com' 
  : 'https://api-m.sandbox.paypal.com';

export function isPayPalEnabled(): boolean {
  return !!(PAYPAL_CLIENT_ID && PAYPAL_CLIENT_SECRET);
}

async function getAccessToken(): Promise<string> {
  if (!PAYPAL_CLIENT_ID || !PAYPAL_CLIENT_SECRET) {
    throw new Error("PayPal not configured");
  }
  
  const auth = Buffer.from(`${PAYPAL_CLIENT_ID}:${PAYPAL_CLIENT_SECRET}`).toString('base64');
  
  const response = await fetch(`${PAYPAL_API_URL}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      'Authorization': `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });
  
  if (!response.ok) {
    throw new Error('Failed to get PayPal access token');
  }
  
  const data = await response.json() as { access_token: string };
  return data.access_token;
}

export async function loadPaypalDefault(req: Request, res: Response) {
  try {
    if (!isPayPalEnabled()) {
      return res.status(503).json({ error: "PayPal not configured" });
    }
    
    const accessToken = await getAccessToken();
    
    const response = await fetch(`${PAYPAL_API_URL}/v1/identity/generate-token`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });
    
    if (!response.ok) {
      throw new Error('Failed to generate client token');
    }
    
    const data = await response.json() as { client_token: string };
    res.json({ clientToken: data.client_token });
  } catch (error) {
    console.error("PayPal setup error:", error);
    res.status(503).json({ error: "PayPal not configured" });
  }
}

export async function createPaypalOrder(req: Request, res: Response) {
  try {
    if (!isPayPalEnabled()) {
      return res.status(503).json({ error: "PayPal not configured" });
    }
    
    const { amount, currency, intent } = req.body;
    
    if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
      return res.status(400).json({ error: "Invalid amount" });
    }
    
    const accessToken = await getAccessToken();
    
    const response = await fetch(`${PAYPAL_API_URL}/v2/checkout/orders`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        intent: intent?.toUpperCase() || 'CAPTURE',
        purchase_units: [{
          amount: {
            currency_code: currency || 'USD',
            value: amount,
          },
        }],
      }),
    });
    
    if (!response.ok) {
      const error = await response.text();
      console.error("PayPal order error:", error);
      throw new Error('Failed to create order');
    }
    
    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error("Failed to create PayPal order:", error);
    res.status(500).json({ error: "Failed to create order" });
  }
}

export async function capturePaypalOrder(req: Request, res: Response) {
  try {
    if (!isPayPalEnabled()) {
      return res.status(503).json({ error: "PayPal not configured" });
    }
    
    const orderID = req.params.orderID as string;
    const accessToken = await getAccessToken();
    
    const response = await fetch(`${PAYPAL_API_URL}/v2/checkout/orders/${orderID}/capture`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });
    
    if (!response.ok) {
      const error = await response.text();
      console.error("PayPal capture error:", error);
      throw new Error('Failed to capture order');
    }
    
    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error("Failed to capture PayPal order:", error);
    res.status(500).json({ error: "Failed to capture order" });
  }
}
