import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check, Zap, Crown, Sparkles, Loader2, Bitcoin } from "lucide-react";
import { motion } from "framer-motion";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface Product {
  id: string;
  name: string;
  description: string;
  prices: { id: string; unit_amount: number; currency: string; recurring: { interval: string } | null }[];
}

export default function Pricing() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [cryptoDialogOpen, setCryptoDialogOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<string>("");
  const [selectedCrypto, setSelectedCrypto] = useState<string>("btc");
  
  const { data: productsData, isLoading } = useQuery<{ products: Product[] }>({
    queryKey: ['/api/stripe/products'],
  });

  const { data: cryptoStatus } = useQuery<{ enabled: boolean }>({
    queryKey: ['/api/crypto/status'],
  });

  const { data: currenciesData } = useQuery<{ currencies: string[] }>({
    queryKey: ['/api/crypto/currencies'],
    enabled: cryptoStatus?.enabled,
  });

  const checkout = useMutation({
    mutationFn: async (priceId: string) => {
      const res = await apiRequest('/api/stripe/checkout', 'POST', { priceId });
      return res;
    },
    onSuccess: (data: { url: string }) => {
      if (data?.url) window.location.href = data.url;
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to start checkout. Please try again.", variant: "destructive" });
    }
  });

  const cryptoCheckout = useMutation({
    mutationFn: async ({ plan, currency }: { plan: string; currency: string }) => {
      const res = await apiRequest('/api/crypto/checkout', 'POST', { plan, currency });
      return res as unknown as { invoiceUrl: string };
    },
    onSuccess: (data) => {
      if (data?.invoiceUrl) window.location.href = data.invoiceUrl;
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create crypto payment. Please try again.", variant: "destructive" });
    }
  });

  const handleCryptoCheckout = (planKey: string) => {
    if (!user) {
      window.location.href = '/api/login';
      return;
    }
    setSelectedPlan(planKey);
    setCryptoDialogOpen(true);
  };

  const confirmCryptoPayment = () => {
    cryptoCheckout.mutate({ plan: selectedPlan, currency: selectedCrypto });
  };

  const popularCryptos = ['btc', 'eth', 'ltc', 'doge', 'usdt', 'usdc', 'sol', 'bnb', 'xrp'];

  const plans = [
    {
      name: "Free",
      price: "$0",
      period: "forever",
      description: "Get started with coding challenges",
      features: ["7 Free Challenges", "Basic Leaderboard", "Community Access"],
      featured: false,
      priceId: null
    },
    {
      name: "Pro",
      price: "$19",
      period: "/month",
      description: "Unlock your full potential",
      features: ["First Month FREE", "All 30 Challenges", "AI Code Reviews", "Priority Grading", "Pro Badge"],
      featured: true,
      stripeName: "Crucible Pro",
      trial: true
    },
    {
      name: "Elite",
      price: "$39",
      period: "/month",
      description: "For serious competitors",
      features: ["Everything in Pro", "1-on-1 Mentoring", "Custom Challenges", "Early Access", "Elite Badge"],
      featured: false,
      stripeName: "Crucible Elite"
    }
  ];

  const getStripePrice = (stripeName: string) => {
    const product = productsData?.products?.find(p => p.name === stripeName);
    return product?.prices?.[0];
  };

  const handleSubscribe = (plan: typeof plans[0]) => {
    if (!user) {
      window.location.href = '/api/login';
      return;
    }
    
    if (!plan.stripeName) return;
    
    const price = getStripePrice(plan.stripeName);
    if (price) {
      checkout.mutate(price.id);
    }
  };

  return (
    <Layout>
      <div className="container mx-auto px-4 py-16 max-w-6xl">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-16"
        >
          <Badge className="mb-4 bg-primary/10 text-primary border-primary/20">
            <Sparkles className="w-3 h-3 mr-1" /> Pricing
          </Badge>
          <h1 className="text-4xl md:text-5xl font-display font-bold mb-4">
            Choose Your <span className="text-primary">Battle Plan</span>
          </h1>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Invest in your skills. Unlock premium challenges, AI-powered code reviews, and climb the ranks faster.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {plans.map((plan, i) => (
            <motion.div
              key={plan.name}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
            >
              <Card 
                data-testid={`card-plan-${plan.name.toLowerCase()}`}
                className={`relative h-full flex flex-col p-8 bg-card border-white/10 ${
                  plan.featured ? 'border-primary ring-2 ring-primary/20 shadow-xl shadow-primary/10' : ''
                }`}
              >
                {plan.featured && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <Badge className="bg-green-500 text-white px-4">
                      <Sparkles className="w-3 h-3 mr-1" /> First Month FREE
                    </Badge>
                  </div>
                )}
                
                <div className="mb-6">
                  <h3 className="text-2xl font-display font-bold mb-2">{plan.name}</h3>
                  <p className="text-muted-foreground text-sm">{plan.description}</p>
                </div>

                <div className="mb-8">
                  <span className="text-5xl font-display font-bold">{plan.price}</span>
                  <span className="text-muted-foreground">{plan.period}</span>
                </div>

                <ul className="space-y-3 mb-8 flex-grow">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-center gap-3 text-sm">
                      <Check className="w-5 h-5 text-primary flex-shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                <div className="space-y-3">
                  <Button 
                    data-testid={`button-subscribe-${plan.name.toLowerCase()}`}
                    onClick={() => handleSubscribe(plan)}
                    disabled={checkout.isPending || !!(plan.stripeName && isLoading)}
                    className={`w-full py-6 text-lg font-semibold ${
                      plan.featured 
                        ? 'bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/25'
                        : 'bg-secondary hover:bg-secondary/80'
                    }`}
                  >
                    {checkout.isPending ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : plan.name === "Free" ? (
                      "Get Started"
                    ) : plan.name === "Pro" ? (
                      <>
                        <Sparkles className="w-5 h-5 mr-2" /> Start Free Trial
                      </>
                    ) : (
                      <>
                        <Zap className="w-5 h-5 mr-2" /> Subscribe Now
                      </>
                    )}
                  </Button>
                  
                  {plan.stripeName && cryptoStatus?.enabled && (
                    <Button 
                      data-testid={`button-crypto-${plan.name.toLowerCase()}`}
                      variant="outline"
                      onClick={() => handleCryptoCheckout(plan.name === "Pro" ? "pro_monthly" : "elite_monthly")}
                      disabled={cryptoCheckout.isPending}
                      className="w-full py-4 text-sm border-orange-500/50 text-orange-500 hover:bg-orange-500/10"
                    >
                      <Bitcoin className="w-4 h-4 mr-2" />
                      Pay with Crypto
                    </Button>
                  )}
                </div>
              </Card>
            </motion.div>
          ))}
        </div>

        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-16 text-center"
        >
          <p className="text-muted-foreground text-sm">
            All plans include a 7-day money-back guarantee. Cancel anytime.
          </p>
        </motion.div>
      </div>

      <Dialog open={cryptoDialogOpen} onOpenChange={setCryptoDialogOpen}>
        <DialogContent data-testid="dialog-crypto-payment" className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Bitcoin className="w-5 h-5 text-orange-500" />
              Pay with Cryptocurrency
            </DialogTitle>
            <DialogDescription>
              Choose your preferred cryptocurrency. You'll be redirected to complete payment.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Select Cryptocurrency</label>
              <Select value={selectedCrypto} onValueChange={setSelectedCrypto}>
                <SelectTrigger data-testid="select-crypto-currency">
                  <SelectValue placeholder="Select crypto" />
                </SelectTrigger>
                <SelectContent>
                  {(currenciesData?.currencies || popularCryptos).slice(0, 20).map((crypto) => (
                    <SelectItem key={crypto} value={crypto}>
                      {crypto.toUpperCase()}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="bg-muted/50 rounded-lg p-4 text-sm">
              <div className="flex justify-between mb-2">
                <span className="text-muted-foreground">Plan:</span>
                <span className="font-medium">{selectedPlan.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Payment:</span>
                <span className="font-medium text-orange-500">{selectedCrypto.toUpperCase()}</span>
              </div>
            </div>
          </div>
          
          <div className="flex gap-3">
            <Button 
              variant="outline" 
              onClick={() => setCryptoDialogOpen(false)}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button 
              data-testid="button-confirm-crypto"
              onClick={confirmCryptoPayment}
              disabled={cryptoCheckout.isPending}
              className="flex-1 bg-orange-500 hover:bg-orange-600 text-white"
            >
              {cryptoCheckout.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <Bitcoin className="w-4 h-4 mr-2" />
                  Continue
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
