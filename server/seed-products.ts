import { getUncachableStripeClient } from './stripeClient';

async function createProducts() {
  const stripe = await getUncachableStripeClient();

  console.log('Creating Crucible subscription products...');

  // Check if products already exist
  const existingProducts = await stripe.products.list({ limit: 100 });
  const productNames = existingProducts.data.map(p => p.name);

  // Pro Plan - $19/month
  if (!productNames.includes('Crucible Pro')) {
    const proProduct = await stripe.products.create({
      name: 'Crucible Pro',
      description: 'Unlock all premium challenges, priority code review, and exclusive content',
      metadata: {
        tier: 'pro',
        features: 'premium_challenges,priority_review,discord_access'
      }
    });

    await stripe.prices.create({
      product: proProduct.id,
      unit_amount: 1900, // $19.00
      currency: 'usd',
      recurring: { interval: 'month' },
      metadata: { tier: 'pro', billing: 'monthly' }
    });

    await stripe.prices.create({
      product: proProduct.id,
      unit_amount: 15900, // $159.00/year (save ~30%)
      currency: 'usd',
      recurring: { interval: 'year' },
      metadata: { tier: 'pro', billing: 'yearly' }
    });

    console.log('Created Crucible Pro:', proProduct.id);
  } else {
    console.log('Crucible Pro already exists');
  }

  // Elite Plan - $39/month
  if (!productNames.includes('Crucible Elite')) {
    const eliteProduct = await stripe.products.create({
      name: 'Crucible Elite',
      description: 'Everything in Pro + 1-on-1 mentorship, mock interviews, and career coaching',
      metadata: {
        tier: 'elite',
        features: 'all_pro,mentorship,mock_interviews,career_coaching,certificates'
      }
    });

    await stripe.prices.create({
      product: eliteProduct.id,
      unit_amount: 3900, // $39.00
      currency: 'usd',
      recurring: { interval: 'month' },
      metadata: { tier: 'elite', billing: 'monthly' }
    });

    await stripe.prices.create({
      product: eliteProduct.id,
      unit_amount: 34900, // $349.00/year (save ~25%)
      currency: 'usd',
      recurring: { interval: 'year' },
      metadata: { tier: 'elite', billing: 'yearly' }
    });

    console.log('Created Crucible Elite:', eliteProduct.id);
  } else {
    console.log('Crucible Elite already exists');
  }

  // One-time purchase: Challenge Pack
  if (!productNames.includes('Premium Challenge Pack')) {
    const packProduct = await stripe.products.create({
      name: 'Premium Challenge Pack',
      description: 'Lifetime access to 50 premium algorithm challenges',
      metadata: {
        type: 'one_time',
        challenges: '50'
      }
    });

    await stripe.prices.create({
      product: packProduct.id,
      unit_amount: 4900, // $49.00 one-time
      currency: 'usd',
      metadata: { type: 'one_time' }
    });

    console.log('Created Premium Challenge Pack:', packProduct.id);
  } else {
    console.log('Premium Challenge Pack already exists');
  }

  console.log('Done! Products are syncing to database via webhooks.');
}

createProducts().catch(console.error);
