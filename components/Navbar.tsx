"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { Bookmark, CalendarDays, Clapperboard, Film, Menu, Plus, X } from "lucide-react";

const links = [
  { href: "/", label: "Home (Showcase)", icon: Clapperboard },
  { href: "/calendar", label: "Calendar & Timeline", icon: CalendarDays },
  { href: "/watchlist", label: "Watchlist", icon: Bookmark },
];

export default function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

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
              <span className="font-display text-[28px] leading-none tracking-[0.08em] text-white text-glow-cyan">
                CineVault
              </span>
            </Link>

            <ul className="hidden items-center gap-1 lg:flex">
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
                <Link href="/add" className="btn-neon">
                  <Plus className="h-4 w-4" strokeWidth={2.5} />
                  <span className="hidden sm:inline">Add Memory</span>
                  <span className="sm:hidden">Add</span>
                </Link>
              </motion.div>

              <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                aria-expanded={open}
                aria-controls="mobile-menu"
                aria-label={open ? "Close menu" : "Open menu"}
                className="grid h-10 w-10 place-items-center rounded-xl text-ink-muted transition-colors hover:bg-white/5 hover:text-white lg:hidden"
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
                className="overflow-hidden lg:hidden"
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
              </motion.div>
            )}
          </AnimatePresence>
        </nav>
      </header>
    </MotionConfig>
  );
}
