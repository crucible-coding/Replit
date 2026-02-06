import { useState, useEffect, useCallback } from "react";
import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { motion, AnimatePresence } from "framer-motion";
import { Droplets, Wallet, History, Coins, Plus, Trash2, Dices, Clock, TrendingUp, Loader2 } from "lucide-react";
import { SiBitcoin, SiEthereum, SiSolana, SiDogecoin, SiPolygon } from "react-icons/si";

const COIN_ICONS: Record<string, any> = {
  BTC: SiBitcoin,
  ETH: SiEthereum,
  SOL: SiSolana,
  DOGE: SiDogecoin,
  MATIC: SiPolygon,
};

type CoinConfig = {
  id: string;
  name: string;
  color: string;
  minReward: string;
  maxReward: string;
};

type FaucetWallet = {
  id: number;
  userId: string;
  coin: string;
  walletAddress: string;
  enabled: boolean;
};

type FaucetRoll = {
  id: number;
  coin: string;
  amount: string;
  rollValue: number;
  walletAddress: string;
  status: string;
  createdAt: string;
};

type CooldownInfo = {
  canRoll: boolean;
  nextRollAt: string | null;
};

type FaucetStats = {
  totalRolls: number;
  coinStats: Record<string, { totalRolls: number; totalEarned: string }>;
};

function CardanoIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <circle cx="12" cy="12" r="3" />
      <circle cx="12" cy="4" r="1.5" />
      <circle cx="12" cy="20" r="1.5" />
      <circle cx="5" cy="8" r="1.5" />
      <circle cx="19" cy="8" r="1.5" />
      <circle cx="5" cy="16" r="1.5" />
      <circle cx="19" cy="16" r="1.5" />
    </svg>
  );
}

function CoinIcon({ coin, className }: { coin: string; className?: string }) {
  if (coin === "ADA") return <CardanoIcon className={className} />;
  const Icon = COIN_ICONS[coin];
  if (!Icon) return <Coins className={className} />;
  return <Icon className={className} />;
}

export default function Faucet() {
  const { toast } = useToast();
  const [selectedCoin, setSelectedCoin] = useState<string | null>(null);
  const [addingWallet, setAddingWallet] = useState<string | null>(null);
  const [walletInput, setWalletInput] = useState("");
  const [isRolling, setIsRolling] = useState(false);
  const [rollResult, setRollResult] = useState<{ rollValue: number; amount: string; coin: string } | null>(null);
  const [displayNumber, setDisplayNumber] = useState(0);
  const [countdown, setCountdown] = useState("");
  const [activeTab, setActiveTab] = useState<"roll" | "wallets" | "history" | "staking">("roll");
  const [stakeInput, setStakeInput] = useState("");

  const { data: coins = [] } = useQuery<CoinConfig[]>({ queryKey: ["/api/faucet/coins"] });
  const { data: wallets = [] } = useQuery<FaucetWallet[]>({ queryKey: ["/api/faucet/wallets"] });
  const { data: cooldown } = useQuery<CooldownInfo>({ queryKey: ["/api/faucet/cooldown"], refetchInterval: 5000 });
  const { data: history = [] } = useQuery<FaucetRoll[]>({ queryKey: ["/api/faucet/history"] });
  const { data: stats } = useQuery<FaucetStats>({ queryKey: ["/api/faucet/stats"] });
  const { data: stakingData } = useQuery<{
    stakes: any[];
    totalStakedETH: string;
    totalRewardsETH: string;
    apy: number;
  }>({ queryKey: ["/api/faucet/staking"] });

  const updateCountdown = useCallback(() => {
    if (!cooldown?.nextRollAt) {
      setCountdown("");
      return;
    }
    const diff = new Date(cooldown.nextRollAt).getTime() - Date.now();
    if (diff <= 0) {
      setCountdown("");
      queryClient.invalidateQueries({ queryKey: ["/api/faucet/cooldown"] });
      return;
    }
    const mins = Math.floor(diff / 60000);
    const secs = Math.floor((diff % 60000) / 1000);
    setCountdown(`${mins}m ${secs}s`);
  }, [cooldown?.nextRollAt]);

  useEffect(() => {
    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [updateCountdown]);

  const saveWalletMutation = useMutation({
    mutationFn: async ({ coin, walletAddress }: { coin: string; walletAddress: string }) => {
      const res = await apiRequest("POST", "/api/faucet/wallets", { coin, walletAddress });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/faucet/wallets"] });
      setAddingWallet(null);
      setWalletInput("");
      toast({ title: "Wallet saved", description: "Your wallet address has been saved." });
    },
    onError: (e: any) => {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    },
  });

  const removeWalletMutation = useMutation({
    mutationFn: async (coin: string) => {
      await apiRequest("DELETE", `/api/faucet/wallets/${coin}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/faucet/wallets"] });
      toast({ title: "Wallet removed" });
    },
  });

  const rollMutation = useMutation({
    mutationFn: async (coin: string) => {
      const res = await apiRequest("POST", "/api/faucet/roll", { coin });
      return res.json();
    },
    onSuccess: (data: any) => {
      const roll = data.roll;
      setRollResult({ rollValue: roll.rollValue, amount: roll.amount, coin: roll.coin });
      queryClient.invalidateQueries({ queryKey: ["/api/faucet/cooldown"] });
      queryClient.invalidateQueries({ queryKey: ["/api/faucet/history"] });
      queryClient.invalidateQueries({ queryKey: ["/api/faucet/stats"] });
    },
    onError: (e: any) => {
      setIsRolling(false);
      toast({ title: "Can't roll yet", description: e.message, variant: "destructive" });
    },
  });

  const stakeMutation = useMutation({
    mutationFn: async (amount: string) => {
      const res = await apiRequest("POST", "/api/faucet/stake", { amount });
      return res.json();
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/faucet/staking"] });
      queryClient.invalidateQueries({ queryKey: ["/api/faucet/stats"] });
      setStakeInput("");
      toast({ title: "Staked!", description: data.message });
    },
    onError: (e: any) => {
      toast({ title: "Can't stake", description: e.message, variant: "destructive" });
    },
  });

  const unstakeMutation = useMutation({
    mutationFn: async (stakeId: number) => {
      const res = await apiRequest("POST", `/api/faucet/unstake/${stakeId}`);
      return res.json();
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/faucet/staking"] });
      queryClient.invalidateQueries({ queryKey: ["/api/faucet/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/faucet/history"] });
      toast({ title: "Unstaked!", description: data.message });
    },
    onError: (e: any) => {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    },
  });

  const handleRoll = () => {
    if (!selectedCoin) {
      toast({ title: "Pick a coin", description: "Select which coin you want to roll for.", variant: "destructive" });
      return;
    }
    const hasWallet = wallets.find((w) => w.coin === selectedCoin);
    if (!hasWallet) {
      toast({ title: "No wallet", description: `Add your ${selectedCoin} wallet address first.`, variant: "destructive" });
      setActiveTab("wallets");
      return;
    }

    setIsRolling(true);
    setRollResult(null);
    let count = 0;
    const animInterval = setInterval(() => {
      setDisplayNumber(Math.floor(Math.random() * 1000) + 1);
      count++;
      if (count > 20) {
        clearInterval(animInterval);
        rollMutation.mutate(selectedCoin);
      }
    }, 80);
  };

  useEffect(() => {
    if (rollResult) {
      setDisplayNumber(rollResult.rollValue);
      setIsRolling(false);
    }
  }, [rollResult]);

  const configuredCoins = wallets.map((w) => w.coin);

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 max-w-5xl">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-3">
            <Droplets className="w-8 h-8 text-cyan-400" />
            <h1 className="text-4xl font-display font-bold">Crucible Faucet</h1>
          </div>
          <p className="text-muted-foreground max-w-xl mx-auto">
            Roll the dice and earn free crypto. Choose your coins, add your wallets, and claim rewards every hour.
          </p>
        </div>

        {stats && stats.totalRolls > 0 && (
          <div className="flex flex-wrap justify-center gap-4 mb-8">
            {Object.entries(stats.coinStats).map(([coin, s]) => {
              const coinConfig = coins.find((c) => c.id === coin);
              return (
                <div key={coin} className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-full px-4 py-2">
                  <CoinIcon coin={coin} className="w-4 h-4" />
                  <span className="font-bold" style={{ color: coinConfig?.color }}>{s.totalEarned}</span>
                  <span className="text-muted-foreground text-sm">{coin}</span>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex justify-center gap-2 mb-6 flex-wrap">
          {(["roll", "wallets", "history", "staking"] as const).map((tab) => (
            <Button
              key={tab}
              variant={activeTab === tab ? "default" : "outline"}
              onClick={() => setActiveTab(tab)}
              data-testid={`tab-${tab}`}
            >
              {tab === "roll" && <Dices className="w-4 h-4 mr-2" />}
              {tab === "wallets" && <Wallet className="w-4 h-4 mr-2" />}
              {tab === "history" && <History className="w-4 h-4 mr-2" />}
              {tab === "staking" && <TrendingUp className="w-4 h-4 mr-2" />}
              {tab === "staking" ? "Stake ETH" : tab.charAt(0).toUpperCase() + tab.slice(1)}
            </Button>
          ))}
        </div>

        {activeTab === "roll" && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <div className="mb-6">
              <p className="text-sm text-muted-foreground mb-3 text-center">Pick a coin to roll for:</p>
              <div className="flex flex-wrap justify-center gap-3">
                {coins.map((coin) => {
                  const hasWallet = configuredCoins.includes(coin.id);
                  const isSelected = selectedCoin === coin.id;
                  return (
                    <button
                      key={coin.id}
                      onClick={() => setSelectedCoin(coin.id)}
                      className={`flex items-center gap-2 px-4 py-3 rounded-md border-2 transition-all ${
                        isSelected
                          ? "border-primary bg-primary/10 scale-105"
                          : hasWallet
                            ? "border-white/20 hover-elevate"
                            : "border-white/10 opacity-50"
                      }`}
                      data-testid={`coin-select-${coin.id}`}
                    >
                      <CoinIcon coin={coin.id} className="w-5 h-5" />
                      <div className="text-left">
                        <div className="font-bold text-sm" style={{ color: coin.color }}>{coin.id}</div>
                        <div className="text-xs text-muted-foreground">{coin.name}</div>
                      </div>
                      {!hasWallet && (
                        <Badge variant="outline" className="text-xs ml-1">No wallet</Badge>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <Card className="max-w-md mx-auto p-8">
              <div className="text-center">
                <div className={`relative w-40 h-40 mx-auto mb-6 rounded-full flex items-center justify-center ${
                  isRolling ? "animate-pulse" : ""
                }`} style={{
                  background: `conic-gradient(from 0deg, ${selectedCoin ? coins.find(c => c.id === selectedCoin)?.color || '#6366f1' : '#6366f1'}22, transparent, ${selectedCoin ? coins.find(c => c.id === selectedCoin)?.color || '#6366f1' : '#6366f1'}22)`,
                  border: `3px solid ${selectedCoin ? coins.find(c => c.id === selectedCoin)?.color || '#6366f1' : '#6366f1'}44`,
                }}>
                  <div className="bg-background rounded-full w-32 h-32 flex items-center justify-center">
                    <span className={`font-display font-bold transition-all ${
                      rollResult ? "text-4xl" : isRolling ? "text-3xl text-muted-foreground" : "text-2xl text-muted-foreground"
                    }`} data-testid="roll-display">
                      {isRolling ? displayNumber : rollResult ? rollResult.rollValue : "???"}
                    </span>
                  </div>
                </div>

                <AnimatePresence>
                  {rollResult && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.8, y: 10 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      className="mb-6"
                    >
                      <div className="flex items-center justify-center gap-2 mb-2">
                        <CoinIcon coin={rollResult.coin} className="w-6 h-6" />
                        <span className="text-2xl font-bold" style={{ color: coins.find(c => c.id === rollResult.coin)?.color }}>
                          +{rollResult.amount} {rollResult.coin}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Rolled {rollResult.rollValue}/1000
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>

                {cooldown && !cooldown.canRoll && countdown ? (
                  <div className="flex flex-col items-center gap-2">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Clock className="w-4 h-4" />
                      <span className="text-sm">Next roll in</span>
                    </div>
                    <span className="text-2xl font-display font-bold text-primary" data-testid="cooldown-timer">{countdown}</span>
                  </div>
                ) : (
                  <Button
                    size="lg"
                    className="px-12 rounded-full"
                    onClick={handleRoll}
                    disabled={isRolling || !selectedCoin}
                    data-testid="button-roll"
                  >
                    <Dices className="w-5 h-5 mr-2" />
                    {isRolling ? "Rolling..." : "Roll"}
                  </Button>
                )}

                {selectedCoin && (
                  <p className="text-xs text-muted-foreground mt-4">
                    Reward range: {coins.find(c => c.id === selectedCoin)?.minReward} - {coins.find(c => c.id === selectedCoin)?.maxReward} {selectedCoin}
                  </p>
                )}
              </div>
            </Card>
          </motion.div>
        )}

        {activeTab === "wallets" && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <div className="max-w-2xl mx-auto space-y-4">
              <p className="text-sm text-muted-foreground text-center mb-4">
                Add wallet addresses for the coins you want to earn. You can add as many as you like.
              </p>

              {coins.map((coin) => {
                const wallet = wallets.find((w) => w.coin === coin.id);
                const isAdding = addingWallet === coin.id;

                return (
                  <Card key={coin.id} className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ backgroundColor: coin.color + "20" }}>
                        <CoinIcon coin={coin.id} className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-bold" style={{ color: coin.color }}>{coin.name} ({coin.id})</div>
                        {wallet ? (
                          <p className="text-sm text-muted-foreground truncate" data-testid={`wallet-address-${coin.id}`}>
                            {wallet.walletAddress}
                          </p>
                        ) : (
                          <p className="text-sm text-muted-foreground">No wallet configured</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {wallet ? (
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => removeWalletMutation.mutate(coin.id)}
                            data-testid={`button-remove-wallet-${coin.id}`}
                          >
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        ) : null}
                        <Button
                          size="sm"
                          variant={wallet ? "outline" : "default"}
                          onClick={() => {
                            setAddingWallet(isAdding ? null : coin.id);
                            setWalletInput(wallet?.walletAddress || "");
                          }}
                          data-testid={`button-add-wallet-${coin.id}`}
                        >
                          {wallet ? "Edit" : <><Plus className="w-4 h-4 mr-1" /> Add</>}
                        </Button>
                      </div>
                    </div>

                    <AnimatePresence>
                      {isAdding && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="overflow-hidden"
                        >
                          <div className="flex gap-2 mt-3 pt-3 border-t border-white/10">
                            <Input
                              placeholder={`Enter your ${coin.name} wallet address`}
                              value={walletInput}
                              onChange={(e) => setWalletInput(e.target.value)}
                              data-testid={`input-wallet-${coin.id}`}
                            />
                            <Button
                              onClick={() => {
                                if (walletInput.trim().length < 10) {
                                  toast({ title: "Invalid address", description: "Please enter a valid wallet address.", variant: "destructive" });
                                  return;
                                }
                                saveWalletMutation.mutate({ coin: coin.id, walletAddress: walletInput.trim() });
                              }}
                              disabled={saveWalletMutation.isPending}
                              data-testid={`button-save-wallet-${coin.id}`}
                            >
                              Save
                            </Button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </Card>
                );
              })}
            </div>
          </motion.div>
        )}

        {activeTab === "history" && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <div className="max-w-2xl mx-auto">
              {history.length === 0 ? (
                <Card className="p-8 text-center">
                  <History className="w-12 h-12 mx-auto mb-3 text-muted-foreground" />
                  <p className="text-muted-foreground">No rolls yet. Start rolling to see your history.</p>
                </Card>
              ) : (
                <div className="space-y-2">
                  {history.map((roll) => {
                    const coinConfig = coins.find((c) => c.id === roll.coin);
                    return (
                      <Card key={roll.id} className="p-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ backgroundColor: (coinConfig?.color || "#666") + "20" }}>
                            <CoinIcon coin={roll.coin} className="w-4 h-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-bold" style={{ color: coinConfig?.color }}>
                                +{roll.amount} {roll.coin}
                              </span>
                              <Badge variant="outline" className="text-xs">
                                Roll: {roll.rollValue}/1000
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground truncate">
                              {roll.walletAddress}
                            </p>
                          </div>
                          <div className="text-right">
                            <Badge variant={roll.status === "credited" ? "default" : "secondary"} className="text-xs">
                              {roll.status}
                            </Badge>
                            <p className="text-xs text-muted-foreground mt-1">
                              {new Date(roll.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              )}

              {stats && stats.totalRolls > 0 && (
                <Card className="mt-6 p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <TrendingUp className="w-5 h-5 text-primary" />
                    <h3 className="font-bold">Your Earnings Summary</h3>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {Object.entries(stats.coinStats).map(([coin, s]) => {
                      const coinConfig = coins.find((c) => c.id === coin);
                      return (
                        <div key={coin} className="text-center p-3 rounded-md bg-white/5">
                          <CoinIcon coin={coin} className="w-6 h-6 mx-auto mb-2" />
                          <div className="font-bold text-sm" style={{ color: coinConfig?.color }}>
                            {s.totalEarned}
                          </div>
                          <div className="text-xs text-muted-foreground">{coin} ({s.totalRolls} rolls)</div>
                        </div>
                      );
                    })}
                  </div>
                </Card>
              )}
            </div>
          </motion.div>
        )}

        {activeTab === "staking" && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <div className="max-w-2xl mx-auto space-y-6">
              <Card className="p-6 bg-gradient-to-br from-indigo-950/40 to-purple-950/40 border-indigo-500/20">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-full bg-indigo-500/20 flex items-center justify-center">
                    <SiEthereum className="w-5 h-5 text-indigo-400" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-lg">ETH Staking</h3>
                    <p className="text-sm text-muted-foreground">Earn 3% APY on your Ethereum balance</p>
                  </div>
                  <Badge className="ml-auto bg-indigo-500 text-white">3% APY</Badge>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-6">
                  <Card className="p-4 text-center">
                    <p className="text-xs text-muted-foreground mb-1">Total Staked</p>
                    <p className="font-bold text-indigo-300" data-testid="text-total-staked">
                      {stakingData?.totalStakedETH || "0"} ETH
                    </p>
                  </Card>
                  <Card className="p-4 text-center">
                    <p className="text-xs text-muted-foreground mb-1">Rewards Earned</p>
                    <p className="font-bold text-green-400" data-testid="text-staking-rewards">
                      {stakingData?.totalRewardsETH || "0"} ETH
                    </p>
                  </Card>
                </div>

                <div className="space-y-3">
                  <p className="text-sm font-medium">Stake your ETH earnings</p>
                  <div className="flex gap-2">
                    <Input
                      type="text"
                      placeholder="Amount of ETH to stake"
                      value={stakeInput}
                      onChange={(e) => setStakeInput(e.target.value)}
                      className="bg-card border-white/10"
                      data-testid="input-stake-amount"
                    />
                    <Button
                      onClick={() => stakeInput && stakeMutation.mutate(stakeInput)}
                      disabled={!stakeInput || stakeMutation.isPending}
                      data-testid="button-stake"
                    >
                      {stakeMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Stake"}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Stake ETH from your faucet balance. Earn 3% annually. Unstake anytime to collect rewards.
                    Premium subscribers earn 2x faucet rewards to build their stake faster!
                  </p>
                </div>
              </Card>

              {stakingData?.stakes && stakingData.stakes.length > 0 && (
                <Card className="p-6">
                  <h3 className="font-bold mb-4">Active Stakes</h3>
                  <div className="space-y-3">
                    {stakingData.stakes.map((stake: any) => (
                      <div key={stake.id} className="flex items-center justify-between gap-4 p-3 rounded-md bg-white/5 border border-white/10">
                        <div className="flex items-center gap-3">
                          <SiEthereum className="w-5 h-5 text-indigo-400" />
                          <div>
                            <p className="font-bold text-sm">{stake.amountStaked} ETH</p>
                            <p className="text-xs text-muted-foreground">
                              Staked {new Date(stake.stakedAt).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-green-400 font-medium">+{stake.totalEarned} ETH</p>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => unstakeMutation.mutate(stake.id)}
                            disabled={unstakeMutation.isPending}
                            className="mt-1"
                            data-testid={`button-unstake-${stake.id}`}
                          >
                            Unstake
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              )}
            </div>
          </motion.div>
        )}

        <div className="mt-12 text-center">
          <Card className="max-w-2xl mx-auto p-6 bg-gradient-to-br from-cyan-950/40 to-blue-950/40 border-cyan-500/20">
            <h3 className="font-display font-bold text-lg mb-2 text-cyan-400">How It Works</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
              <div>
                <div className="w-8 h-8 rounded-full bg-cyan-500/20 flex items-center justify-center mx-auto mb-2">
                  <span className="font-bold text-cyan-400">1</span>
                </div>
                <p className="text-muted-foreground">Add your crypto wallet addresses for your favorite coins</p>
              </div>
              <div>
                <div className="w-8 h-8 rounded-full bg-cyan-500/20 flex items-center justify-center mx-auto mb-2">
                  <span className="font-bold text-cyan-400">2</span>
                </div>
                <p className="text-muted-foreground">Pick a coin and hit Roll - higher numbers mean bigger rewards</p>
              </div>
              <div>
                <div className="w-8 h-8 rounded-full bg-cyan-500/20 flex items-center justify-center mx-auto mb-2">
                  <span className="font-bold text-cyan-400">3</span>
                </div>
                <p className="text-muted-foreground">Come back every hour to roll again and stack your earnings</p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
