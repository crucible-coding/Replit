import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/use-auth";
import { Loader2 } from "lucide-react";

import Landing from "@/pages/landing";
import Dashboard from "@/pages/dashboard";
import ChallengeDetail from "@/pages/challenge-detail";
import Leaderboard from "@/pages/leaderboard";
import Profile from "@/pages/profile";
import Review from "@/pages/review";
import Pricing from "@/pages/pricing";
import Referral from "@/pages/referral";
import ReferralLeaderboard from "@/pages/referral-leaderboard";
import Chess from "@/pages/chess";
import GlobalChat from "@/pages/chat";
import Downloads from "@/pages/downloads";
import Messages from "@/pages/messages";
import Investors from "@/pages/investors";
import VideoPage from "@/pages/video";
import Apps from "@/pages/apps";
import AppDetail from "@/pages/app-detail";
import PublishApp from "@/pages/publish-app";
import Faucet from "@/pages/faucet";
import NotFound from "@/pages/not-found";

// Protected Route Wrapper
function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Redirect to="/" />;
  }

  return <Component />;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Landing} />
      
      {/* Protected Routes */}
      <Route path="/dashboard">
        <ProtectedRoute component={Dashboard} />
      </Route>
      <Route path="/challenge/:id">
        <ProtectedRoute component={ChallengeDetail} />
      </Route>
      <Route path="/leaderboard">
        <ProtectedRoute component={Leaderboard} />
      </Route>
      <Route path="/profile">
        <ProtectedRoute component={Profile} />
      </Route>
      <Route path="/review">
        <ProtectedRoute component={Review} />
      </Route>
      <Route path="/pricing" component={Pricing} />
      <Route path="/investors" component={Investors} />
      <Route path="/video" component={VideoPage} />
      <Route path="/referral">
        <ProtectedRoute component={Referral} />
      </Route>
      <Route path="/referral/leaderboard">
        <ProtectedRoute component={ReferralLeaderboard} />
      </Route>
      <Route path="/chess">
        <ProtectedRoute component={Chess} />
      </Route>
      <Route path="/chat">
        <ProtectedRoute component={GlobalChat} />
      </Route>
      <Route path="/downloads">
        <ProtectedRoute component={Downloads} />
      </Route>
      <Route path="/messages">
        <ProtectedRoute component={Messages} />
      </Route>
      
      <Route path="/faucet">
        <ProtectedRoute component={Faucet} />
      </Route>

      {/* App Library */}
      <Route path="/apps" component={Apps} />
      <Route path="/app/:id" component={AppDetail} />
      <Route path="/publish-app">
        <ProtectedRoute component={PublishApp} />
      </Route>

      {/* Fallback */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
