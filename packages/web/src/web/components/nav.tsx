import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import { AnimatePresence, motion } from "motion/react";
import { useQuery } from "@tanstack/react-query";
import {
  Search, Bell, Plus, Moon, Sun, UtensilsCrossed, Sparkles,
  LayoutDashboard, User, Settings, LogOut, BarChart3, TrendingUp, Compass, ChevronDown,
} from "lucide-react";
import { client, orpc } from "../lib/api";
import { useSession, signOut, authModal } from "../lib/session";
import { useTheme } from "./theme";
import { CATEGORIES } from "../lib/format";
import { Avatar } from "./ui/avatar";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";

function useDebounced<T>(value: T, ms: number) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

function SearchBar() {
  const [, navigate] = useLocation();
  const [q, setQ] = useState("");
  const [focused, setFocused] = useState(false);
  const debounced = useDebounced(q, 220);
  const ref = useRef<HTMLDivElement>(null);

  const { data } = useQuery({
    ...orpc.recommendations.suggestions.queryOptions({ input: { q: debounced } }),
    enabled: focused,
  });

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setFocused(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  function go(term: string) {
    if (!term.trim()) return;
    setFocused(false);
    setQ(term);
    navigate(`/search?q=${encodeURIComponent(term.trim())}`);
  }

  return (
    <div ref={ref} className="relative w-full max-w-xl">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          go(q);
        }}
        className="relative"
      >
        <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => setFocused(true)}
          placeholder="Search dishes, restaurants, hotels…"
          className="h-11 w-full rounded-full border bg-secondary/60 pl-11 pr-4 text-sm outline-none transition-all focus:border-ring focus:bg-background focus:ring-2 focus:ring-ring/30"
        />
      </form>
      <AnimatePresence>
        {focused && data?.suggestions?.length ? (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            className="absolute z-50 mt-2 w-full overflow-hidden rounded-2xl border bg-popover p-1.5 shadow-xl"
          >
            <div className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-muted-foreground">
              <Sparkles className="size-3 text-primary" /> AI suggestions
            </div>
            {data.suggestions.map((sug) => (
              <button
                key={sug}
                onClick={() => go(sug)}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm hover:bg-accent"
              >
                <Search className="size-3.5 text-muted-foreground" />
                {sug}
              </button>
            ))}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function UserMenu() {
  const { user, isAuthed } = useSession();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  if (!isAuthed) {
    return (
      <Button onClick={() => authModal.open()} className="rounded-full">
        Sign in
      </Button>
    );
  }

  const handle = user!.username ?? user!.id;
  const items = [
    { icon: User, label: "My profile", href: `/u/${handle}` },
    { icon: BarChart3, label: "Creator analytics", href: `/analytics` },
    { icon: Settings, label: "Settings", href: `/settings` },
  ];
  if (user!.role === "admin") items.push({ icon: LayoutDashboard, label: "Admin dashboard", href: "/admin" });

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((o) => !o)} className="flex items-center gap-1 rounded-full p-0.5 hover:bg-accent">
        <Avatar name={user!.name} image={user!.image} seed={user!.id} size={34} />
        <ChevronDown className="size-3.5 text-muted-foreground" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.97 }}
            className="absolute right-0 z-50 mt-2 w-60 overflow-hidden rounded-2xl border bg-popover p-1.5 shadow-xl"
          >
            <div className="flex items-center gap-2.5 px-3 py-2.5">
              <Avatar name={user!.name} image={user!.image} seed={user!.id} size={40} />
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold">{user!.name}</div>
                <div className="truncate text-xs text-muted-foreground">@{user!.username ?? "you"}</div>
              </div>
            </div>
            <div className="my-1 h-px bg-border" />
            {items.map((it) => (
              <Link
                key={it.label}
                href={it.href}
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm hover:bg-accent"
              >
                <it.icon className="size-4 text-muted-foreground" /> {it.label}
              </Link>
            ))}
            <div className="my-1 h-px bg-border" />
            <button
              onClick={() => signOut()}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-destructive hover:bg-destructive/10"
            >
              <LogOut className="size-4" /> Sign out
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function NotificationBell() {
  const { isAuthed } = useSession();
  const { data } = useQuery({
    ...orpc.notifications.unreadCount.queryOptions(),
    enabled: isAuthed,
    refetchInterval: 30_000,
  });
  if (!isAuthed) return null;
  const count = data?.count ?? 0;
  return (
    <Link href="/notifications" className="relative flex size-10 items-center justify-center rounded-full hover:bg-accent">
      <Bell className="size-5" />
      {count > 0 && (
        <span className="absolute right-1.5 top-1.5 flex min-w-[16px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
          {count > 9 ? "9+" : count}
        </span>
      )}
    </Link>
  );
}

const NAV_LINKS = [
  { label: "Explore", href: "/", icon: Compass },
  { label: "For You", href: "/for-you", icon: Sparkles },
  { label: "Trending", href: "/trending", icon: TrendingUp },
];

export function Nav({ showCategories = false }: { showCategories?: boolean }) {
  const [location, navigate] = useLocation();
  const { theme, toggle } = useTheme();
  const { isAuthed } = useSession();

  const activeCat = new URLSearchParams(location.includes("?") ? location.split("?")[1] : "").get("category");

  return (
    <header className="sticky top-0 z-40">
      <div className="glass border-b">
        <div className="mx-auto flex h-16 max-w-[1600px] items-center gap-3 px-4 sm:gap-4 sm:px-6">
          <Link href="/" className="flex shrink-0 items-center gap-2">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <UtensilsCrossed className="size-5" />
            </div>
            <span className="hidden font-display text-xl font-semibold sm:block">FeastFind</span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {NAV_LINKS.map((l) => {
              const active = location === l.href || location.startsWith(l.href + "?");
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium transition-colors",
                    active ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground",
                  )}
                >
                  <l.icon className="size-4" /> {l.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex flex-1 justify-center">
            <SearchBar />
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button onClick={toggle} className="flex size-10 items-center justify-center rounded-full hover:bg-accent" aria-label="Toggle theme">
              {theme === "dark" ? <Sun className="size-5" /> : <Moon className="size-5" />}
            </button>
            <NotificationBell />
            <Button
              onClick={() => (isAuthed ? navigate("/create") : authModal.open())}
              className="hidden rounded-full sm:inline-flex"
            >
              <Plus className="size-4" /> Create
            </Button>
            <UserMenu />
          </div>
        </div>

        {showCategories && (
          <div className="mx-auto max-w-[1600px] px-4 sm:px-6">
            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-3">
              <button
                onClick={() => navigate("/")}
                className={cn(
                  "shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
                  !activeCat ? "border-primary bg-primary text-primary-foreground" : "hover:bg-accent",
                )}
              >
                All
              </button>
              {CATEGORIES.map((c) => (
                <button
                  key={c}
                  onClick={() => navigate(`/?category=${encodeURIComponent(c)}`)}
                  className={cn(
                    "shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
                    activeCat === c ? "border-primary bg-primary text-primary-foreground" : "hover:bg-accent",
                  )}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
