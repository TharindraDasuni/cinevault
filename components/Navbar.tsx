"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  Bookmark,
  BookmarkPlus,
  CalendarDays,
  Clapperboard,
  Film,
  LogOut,
  Menu,
  Plus,
  X,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { useEntryDialogs } from "@/components/EntryDialogsProvider";
import UserAvatar from "@/components/UserAvatar";

const links = [
  { href: "/", label: "Home (Showcase)", icon: Clapperboard },
  { href: "/calendar", label: "Calendar & Timeline", icon: CalendarDays },
  { href: "/watchlist", label: "Watchlist", icon: Bookmark },
];

function subscribeToScroll(callback: () => void) {
  window.addEventListener("scroll", callback, { passive: true });
  return () => window.removeEventListener("scroll", callback);
}

function readScrolled() {
  return window.scrollY > 12;
}

export default function Navbar() {
  const pathname = usePathname();
  const { user, signOut } = useAuth();
  const { openAddMemory, openPlanToWatch } = useEntryDialogs();
  const [openedAt, setOpenedAt] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const scrolled = useSyncExternalStore(subscribeToScroll, readScrolled, () => false);
  const open = openedAt === pathname;

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
    } catch {
      setSigningOut(false);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <header className="fixed inset-x-0 top-0 z-50 px-3 pt-[calc(0.75rem_+_env(safe-area-inset-top))] sm:px-6">
        <nav
          aria-label="Primary"
          className={`mx-auto max-w-7xl rounded-2xl transition-all duration-300 ${
            scrolled ? "glass-strong" : "glass"
          }`}
        >
          <div className="flex items-center justify-between gap-4 px-4 py-2.5 sm:px-5">
            <Link
              href="/"
              className="group flex items-center gap-2.5"
              aria-label="CineVault home"
            >
              <span className="relative grid h-9 w-9 place-items-center rounded-xl bg-void-raised neon-border-cyan transition-shadow duration-300 group-hover:shadow-neon-cyan">
                <Film className="h-[18px] w-[18px] text-neon-cyan" strokeWidth={2} />
              </span>
              <span className="font-display text-2xl leading-none tracking-[0.08em] text-white text-glow-cyan sm:text-[28px]">
                CineVault
              </span>
            </Link>

            <ul className="hidden items-center gap-1 xl:flex">
              {links.map(({ href, label, icon: Icon }) => {
                const active = isActive(href);
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      aria-current={active ? "page" : undefined}
                      className={`relative flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors duration-200 ${
                        active ? "text-white" : "text-ink-muted hover:text-white"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="nav-active"
                          className="absolute inset-0 rounded-full bg-white/[0.06] ring-1 ring-neon-cyan/40"
                          style={{ boxShadow: "0 0 20px rgba(0,240,255,0.18)" }}
                          transition={{ type: "spring", stiffness: 420, damping: 34 }}
                        />
                      )}
                      <Icon
                        className={`relative h-4 w-4 ${active ? "text-neon-cyan" : ""}`}
                      />
                      <span className="relative">{label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div className="flex items-center gap-2">
              <motion.div whileTap={{ scale: 0.96 }}>
                <button
                  type="button"
                  onClick={() => openAddMemory()}
                  aria-label="Add Memory"
                  className="btn-neon max-sm:h-10 max-sm:w-10 max-sm:p-0"
                >
                  <Plus className="h-4 w-4" strokeWidth={2.5} />
                  <span className="hidden sm:inline">Add Memory</span>
                </button>
              </motion.div>

              <motion.div whileTap={{ scale: 0.96 }}>
                <button
                  type="button"
                  onClick={() => openPlanToWatch()}
                  aria-label="Plan to Watch"
                  className="btn-violet max-sm:h-10 max-sm:w-10 max-sm:p-0"
                >
                  <BookmarkPlus className="h-4 w-4" strokeWidth={2.25} />
                  <span className="hidden sm:inline">Plan to Watch</span>
                </button>
              </motion.div>

              {user && (
                <div className="hidden items-center gap-1.5 xl:flex">
                  <div
                    className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] py-1 pl-1 pr-1 2xl:pr-3"
                    title={user.email ?? undefined}
                  >
                    <UserAvatar user={user} className="h-8 w-8 text-sm" />
                    <span className="hidden max-w-[140px] truncate text-sm text-ink-muted 2xl:inline">
                      {user.email}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    disabled={signingOut}
                    aria-label="Log out"
                    title="Log out"
                    className="grid h-9 w-9 place-items-center rounded-full text-ink-muted transition-colors hover:bg-white/10 hover:text-neon-magenta disabled:opacity-40"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => setOpenedAt(open ? null : pathname)}
                aria-expanded={open}
                aria-controls="mobile-menu"
                aria-label={open ? "Close menu" : "Open menu"}
                className="grid h-10 w-10 place-items-center rounded-xl text-ink-muted transition-colors hover:bg-white/5 hover:text-white xl:hidden"
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={open ? "close" : "menu"}
                    initial={{ rotate: -90, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: 90, opacity: 0 }}
                    transition={{ duration: 0.15 }}
                    className="grid place-items-center"
                  >
                    {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                  </motion.span>
                </AnimatePresence>
              </button>
            </div>
          </div>

          <AnimatePresence initial={false}>
            {open && (
              <motion.div
                id="mobile-menu"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="overflow-hidden xl:hidden"
              >
                <div className="neon-divider" />
                <ul className="flex flex-col gap-1 p-3">
                  {links.map(({ href, label, icon: Icon }, i) => {
                    const active = isActive(href);
                    return (
                      <motion.li
                        key={href}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.05 * i, duration: 0.22 }}
                      >
                        <Link
                          href={href}
                          aria-current={active ? "page" : undefined}
                          className={`flex items-center gap-3 rounded-xl px-4 py-3 text-[15px] font-medium transition-colors ${
                            active
                              ? "bg-white/[0.06] text-white ring-1 ring-neon-cyan/40"
                              : "text-ink-muted hover:bg-white/5 hover:text-white"
                          }`}
                        >
                          <Icon
                            className={`h-[18px] w-[18px] ${active ? "text-neon-cyan" : ""}`}
                          />
                          {label}
                        </Link>
                      </motion.li>
                    );
                  })}
                </ul>

                {user && (
                  <div className="flex items-center gap-3 border-t border-white/10 px-4 py-3">
                    <UserAvatar user={user} className="h-9 w-9 text-sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-white">{user.email}</p>
                      <p className="text-xs text-ink-faint">Signed in</p>
                    </div>
                    <button
                      type="button"
                      onClick={handleSignOut}
                      disabled={signingOut}
                      className="btn-ghost disabled:opacity-40"
                    >
                      <LogOut className="h-4 w-4" />
                      Log out
                    </button>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </nav>
      </header>
    </MotionConfig>
  );
}
