import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Check, Zap, Sparkles, Loader2, Bitcoin, Copy, Mail } from "lucide-react";
import { motion } from "framer-motion";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";

interface Product {
  id: string;
  name: string;
  description: string;
  prices: { id: string; unit_amount: number; currency: string; recurring: { interval: string } | null }[];
}

interface CryptoWallets {
  wallets: Record<string, string>;
  contactEmail: string;
  instructions: string;
}

export default function Pricing() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [cryptoDialogOpen, setCryptoDialogOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<{ name: string; price: number } | null>(null);
  
  const { data: productsData, isLoading } = useQuery<{ products: Product[] }>({
    queryKey: ['/api/stripe/products'],
  });

  const { data: cryptoStatus } = useQuery<{ enabled: boolean }>({
    queryKey: ['/api/crypto/status'],
  });

  const { data: cryptoWallets } = useQuery<CryptoWallets>({
    queryKey: ['/api/crypto/wallets'],
    enabled: cryptoStatus?.enabled,
  });

  const checkout = useMutation({
    mutationFn: async (priceId: string) => {
      const res = await apiRequest('POST', '/api/stripe/checkout', { priceId });
      return res.json();
    },
    onSuccess: (data: { url: string }) => {
      if (data?.url) window.location.href = data.url;
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to start checkout. Please try again.", variant: "destructive" });
    }
  });

  const handleCryptoCheckout = (planName: string, price: number) => {
    if (!user) {
      window.location.href = '/api/login';
      return;
    }
    setSelectedPlan({ name: planName, price });
    setCryptoDialogOpen(true);
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "Copied!", description: `${label} address copied to clipboard.` });
  };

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
                      onClick={() => handleCryptoCheckout(plan.name, plan.name === "Pro" ? 19 : 39)}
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

        <Dialog open={cryptoDialogOpen} onOpenChange={setCryptoDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Bitcoin className="w-5 h-5 text-orange-500" />
                Pay with Crypto
              </DialogTitle>
              <DialogDescription>
                Send ${selectedPlan?.price} USD worth of crypto to one of the addresses below
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-4 mt-4">
              {cryptoWallets?.wallets && Object.entries(cryptoWallets.wallets).map(([coin, address]) => (
                <div key={coin} className="p-4 bg-muted rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-sm">{coin}</span>
                    <Button 
                      size="sm" 
                      variant="ghost"
                      onClick={() => copyToClipboard(address, coin)}
                      data-testid={`button-copy-${coin.toLowerCase()}`}
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                  </div>
                  <code className="text-xs break-all text-muted-foreground">{address}</code>
                </div>
              ))}
              
              <div className="p-4 bg-primary/10 rounded-lg border border-primary/20">
                <p className="text-sm font-medium mb-2">After sending payment:</p>
                <ol className="text-xs text-muted-foreground space-y-1 list-decimal list-inside">
                  <li>Copy your transaction ID</li>
                  <li>Email us at <span className="text-primary">{cryptoWallets?.contactEmail}</span></li>
                  <li>Include: Transaction ID, your account email, plan ({selectedPlan?.name})</li>
                </ol>
              </div>

              <Button 
                className="w-full"
                variant="outline"
                onClick={() => window.location.href = `mailto:${cryptoWallets?.contactEmail}?subject=Crypto Payment - ${selectedPlan?.name}&body=Transaction ID: %0AAccount Email: %0APlan: ${selectedPlan?.name} ($${selectedPlan?.price})`}
                data-testid="button-email-payment"
              >
                <Mail className="w-4 h-4 mr-2" />
                Email Payment Confirmation
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
}
