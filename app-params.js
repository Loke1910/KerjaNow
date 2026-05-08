const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { Outlet, Link, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";

import { Home, Search, Bookmark, Bell, User, Briefcase, LayoutDashboard, Shield, MessageCircle, Menu, Moon, Sun, Sparkles, ChevronRight, CalendarCheck, Trophy, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { motion, AnimatePresence } from "framer-motion";

export default function Layout() {
  const location = useLocation();
  const [user, setUser] = useState(null);
  const [unreadNotifs, setUnreadNotifs] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem("theme") === "dark");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const loadUser = async () => {
      const me = await db.auth.me();
      setUser(me);
      const notifs = await db.entities.Notification.filter({ user_email: me.email, read: false });
      setUnreadNotifs(notifs.length);
      const msgs = await db.entities.ChatMessage.filter({ receiver_email: me.email, read: false });
      setUnreadMessages(msgs.length);
    };
    loadUser();
  }, [location.pathname]);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [darkMode]);

  const isEmployer = user?.role === "employer";
  const isAdmin = user?.role === "admin";

  const navItems = [
    { path: "/", icon: Home, label: "Home" },
    { path: "/jobs", icon: Search, label: "Find Jobs" },
    { path: "/bookmarks", icon: Bookmark, label: "Saved" },
    { path: "/applications", icon: LayoutDashboard, label: "My Apps" },
    { path: "/coach", icon: Sparkles, label: "AI Coach" },

    { path: "/interviews", icon: CalendarCheck, label: "Interviews" },
    { path: "/messages", icon: MessageCircle, label: "Messages", badge: unreadMessages },
    { path: "/notifications", icon: Bell, label: "Alerts", badge: unreadNotifs },
  ];

  const employerItems = [
    { path: "/employer/dashboard", icon: LayoutDashboard, label: "Dashboard" },
    { path: "/employer/post-job", icon: Briefcase, label: "Post Job" },
    { path: "/employer/interview-slots", icon: CalendarCheck, label: "Slots" },
    { path: "/interviews", icon: CalendarCheck, label: "Interviews" },
    { path: "/messages", icon: MessageCircle, label: "Messages", badge: unreadMessages },
    { path: "/notifications", icon: Bell, label: "Alerts", badge: unreadNotifs },
  ];

  const items = isEmployer ? employerItems : navItems;
  const mobileItems = isEmployer ? employerItems.slice(0, 4) : navItems.slice(0, 5);

  return (
    <div className="min-h-screen bg-background">
      {/* Top Navbar */}
      <header className={`sticky top-0 z-50 transition-all duration-300 ${scrolled ? "glass shadow-lg shadow-black/5 border-b border-border/40" : "bg-background/60 backdrop-blur-sm"}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-xl gradient-primary flex items-center justify-center glow-primary">
              <Zap className="w-5 h-5 text-white fill-white" />
            </div>
            <span className="font-jakarta font-bold text-xl hidden sm:block tracking-tight">
              <span className="text-gradient">Kerja</span>
              <span className="text-foreground">Now</span>
            </span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-0.5">
            {items.map((item) => {
              const active = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`relative flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                    active
                      ? "gradient-primary text-white shadow-lg shadow-violet-500/30"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                  }`}
                >
                  <item.icon className="w-4 h-4" />
                  <span>{item.label}</span>
                  {item.badge > 0 && (
                    <span className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center rounded-full gradient-secondary text-[10px] text-white font-bold animate-pulse-glow">
                      {item.badge > 9 ? "9+" : item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-1.5">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setDarkMode(!darkMode)}
              className="rounded-xl w-9 h-9 text-muted-foreground hover:text-foreground"
            >
              <AnimatePresence mode="wait">
                <motion.div key={darkMode ? "sun" : "moon"} initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.15 }}>
                  {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </motion.div>
              </AnimatePresence>
            </Button>

            {isAdmin && (
              <Link to="/admin">
                <Button variant="ghost" size="icon" className="rounded-xl w-9 h-9 text-muted-foreground hover:text-violet-600">
                  <Shield className="w-4 h-4" />
                </Button>
              </Link>
            )}

            <Link to="/profile">
              <div className="w-9 h-9 rounded-xl gradient-primary flex items-center justify-center text-white font-bold text-sm font-jakarta cursor-pointer hover:opacity-90 transition-opacity">
                {user?.full_name?.[0] || <User className="w-4 h-4" />}
              </div>
            </Link>

            {/* Mobile menu trigger */}
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild className="lg:hidden">
                <Button variant="ghost" size="icon" className="rounded-xl w-9 h-9">
                  <Menu className="w-5 h-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-72 p-0 border-border/50">
                <div className="h-full flex flex-col">
                  <div className="p-6 border-b border-border/50">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center text-white font-bold font-jakarta glow-primary">
                        {user?.full_name?.[0] || "?"}
                      </div>
                      <div>
                        <p className="font-jakarta font-semibold text-sm">{user?.full_name || "User"}</p>
                        <p className="text-xs text-muted-foreground">{user?.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="text-xs text-muted-foreground capitalize">{user?.role || "Job Seeker"}</span>
                    </div>
                  </div>

                  <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
                    {items.map((item) => {
                      const active = location.pathname === item.path;
                      return (
                        <Link
                          key={item.path}
                          to={item.path}
                          onClick={() => setMobileOpen(false)}
                          className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                            active ? "gradient-primary text-white shadow-lg shadow-violet-500/20" : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                          }`}
                        >
                          <item.icon className="w-5 h-5" />
                          <span className="flex-1">{item.label}</span>
                          {item.badge > 0 && (
                            <Badge className="gradient-secondary text-white border-0 text-xs h-5">{item.badge}</Badge>
                          )}
                          {active && <ChevronRight className="w-4 h-4 opacity-60" />}
                        </Link>
                      );
                    })}
                    {isAdmin && (
                      <Link to="/admin" onClick={() => setMobileOpen(false)}
                        className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground">
                        <Shield className="w-5 h-5" />
                        <span>Admin Panel</span>
                      </Link>
                    )}
                  </nav>

                  <div className="p-4 border-t border-border/50">
                    <button onClick={() => setDarkMode(!darkMode)}
                      className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-muted-foreground hover:bg-secondary transition-all">
                      {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                      <span>{darkMode ? "Light Mode" : "Dark Mode"}</span>
                    </button>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 pb-28 lg:pb-8">
        <AnimatePresence mode="wait">
          <motion.div key={location.pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50 glass border-t border-border/40">
        <div className="flex items-center justify-around h-16 px-2 max-w-lg mx-auto">
          {mobileItems.map((item) => {
            const active = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`relative flex flex-col items-center gap-1 px-3 py-1 rounded-xl transition-all ${
                  active ? "text-violet-600 dark:text-violet-400" : "text-muted-foreground"
                }`}
              >
                <div className={`p-1.5 rounded-lg transition-all ${active ? "gradient-primary shadow-lg shadow-violet-500/30" : ""}`}>
                  <item.icon className={`w-5 h-5 ${active ? "text-white" : ""} transition-transform ${active ? "scale-110" : ""}`} />
                </div>
                <span className="text-[9px] font-medium">{item.label}</span>
                {item.badge > 0 && (
                  <span className="absolute top-0 right-1 h-4 w-4 flex items-center justify-center rounded-full gradient-secondary text-[9px] text-white font-bold">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}