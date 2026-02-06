import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { 
  Flame, 
  LayoutDashboard, 
  Trophy, 
  User, 
  LogOut, 
  Menu,
  X,
  Crown,
  Users,
  MessageCircle,
  MessageSquare,
  Code,
  Droplets
} from "lucide-react";
import { SiChessdotcom } from "react-icons/si";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useState } from "react";
import { cn } from "@/lib/utils";

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const [location] = useLocation();
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const NavLink = ({ href, icon: Icon, children }: { href: string; icon: any; children: React.ReactNode }) => {
    const isActive = location === href;
    return (
      <Link href={href}>
        <div className={cn(
          "flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 cursor-pointer group",
          isActive 
            ? "bg-primary/10 text-primary border border-primary/20" 
            : "text-muted-foreground hover:text-foreground hover:bg-white/5"
        )}>
          <Icon className={cn("w-5 h-5", isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground")} />
          <span className="font-medium">{children}</span>
        </div>
      </Link>
    );
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Navbar */}
      <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-background/80 backdrop-blur-xl">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/">
            <div className="flex items-center gap-2 cursor-pointer group">
              <img 
                src="/crucible-logo.png" 
                alt="Crucible" 
                className="w-10 h-10 object-contain group-hover:scale-105 transition-transform"
              />
              <span className="text-2xl font-display font-bold bg-gradient-to-r from-white to-white/60 bg-clip-text text-transparent">
                CRUCIBLE
              </span>
            </div>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-6">
            {user ? (
              <>
                <Link href="/dashboard" className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors">Dashboard</Link>
                <Link href="/apps" className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors">Apps</Link>
                <Link href="/leaderboard" className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors">Leaderboard</Link>
                <Link href="/chess" className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors">Chess</Link>
                <Link href="/chat" className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors">Chat</Link>
                <Link href="/messages" className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors">DMs</Link>
                <a href="https://crux-faucet.replit.app" target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors flex items-center gap-1">
                  <Droplets className="w-4 h-4" />Faucet
                </a>
                <Link href="/profile" className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors">Profile</Link>
                
                <Link href="/pricing">
                  <Button size="sm" className="bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-black font-bold">
                    <Crown className="w-4 h-4 mr-1" /> Upgrade
                  </Button>
                </Link>
                
                <div className="h-6 w-px bg-white/10 mx-2" />
                
                <div className="flex items-center gap-3">
                  <div className="text-right hidden lg:block">
                    <p className="text-sm font-medium text-foreground">{user.firstName || 'User'}</p>
                    <p className="text-xs text-muted-foreground">Challenger</p>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    onClick={() => logout()}
                    className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                  >
                    <LogOut className="w-5 h-5" />
                  </Button>
                </div>
              </>
            ) : (
              <Button asChild className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold">
                <a href="/api/login">Login to Start</a>
              </Button>
            )}
          </div>

          {/* Mobile Nav Trigger */}
          <Sheet open={isMobileOpen} onOpenChange={setIsMobileOpen}>
            <SheetTrigger asChild className="md:hidden">
              <Button variant="ghost" size="icon">
                <Menu className="w-6 h-6" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="bg-card border-l border-white/10 w-[300px] sm:w-[400px]">
              <div className="flex flex-col gap-8 mt-8">
                {user && (
                  <div className="flex items-center gap-4 px-2">
                    <div className="h-12 w-12 rounded-full bg-primary/20 flex items-center justify-center">
                      <span className="font-display font-bold text-lg text-primary">
                        {(user.firstName?.[0] || 'U').toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium text-lg">{user.firstName || 'User'}</p>
                      <p className="text-sm text-muted-foreground">Rank: Unranked</p>
                    </div>
                  </div>
                )}
                
                <nav className="flex flex-col gap-2">
                  <NavLink href="/dashboard" icon={LayoutDashboard}>Dashboard</NavLink>
                  <NavLink href="/apps" icon={Code}>App Library</NavLink>
                  <NavLink href="/leaderboard" icon={Trophy}>Leaderboard</NavLink>
                  <NavLink href="/chess" icon={Crown}>Chess vs AI</NavLink>
                  <NavLink href="/chat" icon={MessageCircle}>Chat</NavLink>
                  <NavLink href="/messages" icon={MessageSquare}>DMs</NavLink>
                  <a 
                    href="https://crux-faucet.replit.app" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 px-4 py-3 rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/5 transition-all duration-200"
                  >
                    <Droplets className="w-5 h-5" />
                    <span className="font-medium">Faucet</span>
                  </a>
                  <NavLink href="/referral" icon={Users}>Invite Friends</NavLink>
                  <NavLink href="/profile" icon={User}>Profile</NavLink>
                  <NavLink href="/pricing" icon={Crown}>Upgrade to Pro</NavLink>
                </nav>

                {user ? (
                  <Button 
                    variant="destructive" 
                    className="w-full mt-auto" 
                    onClick={() => logout()}
                  >
                    <LogOut className="w-4 h-4 mr-2" /> Logout
                  </Button>
                ) : (
                  <Button className="w-full bg-primary text-primary-foreground" asChild>
                    <a href="/api/login">Login / Sign Up</a>
                  </Button>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </header>

      <main className="flex-1">
        {children}
      </main>

      <footer className="border-t border-white/5 py-12 bg-background/50">
        <div className="container mx-auto px-4 text-center">
          <div className="flex items-center justify-center gap-2 mb-4 opacity-50">
            <Flame className="w-5 h-5" />
            <span className="font-display font-bold tracking-widest">CRUCIBLE</span>
          </div>
          <p className="text-muted-foreground text-sm">
            Forged in code. Master your craft.
          </p>
          <p className="text-xs text-muted-foreground/50 mt-8">
            © {new Date().getFullYear()} Crucible Platform. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
