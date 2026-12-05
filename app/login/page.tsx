"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Eye, EyeOff, Film, Loader2, Lock, Mail } from "lucide-react";
import AmbientGlow from "@/components/AmbientGlow";
import Toast from "@/components/Toast";
import { safeNextPath } from "@/lib/auth";
import { getSupabase } from "@/lib/supabase";

type Mode = "signin" | "signup";

interface ToastState {
  message: string;
  variant: "success" | "error";
}

const TABS: { value: Mode; label: string; pill: string }[] = [
  {
    value: "signin",
    label: "Sign In",
    pill: "bg-neon-cyan/15 ring-neon-cyan/60 shadow-[0_0_18px_rgba(0,240,255,0.25)]",
  },
  {
    value: "signup",
    label: "Create Account",
    pill: "bg-neon-magenta/15 ring-neon-magenta/60 shadow-[0_0_18px_rgba(255,0,127,0.25)]",
  },
];

const fieldClass =
  "w-full rounded-xl border border-white/10 bg-void-raised/70 py-3 pl-11 pr-4 text-sm text-ink placeholder:text-ink-faint transition focus:border-neon-cyan/60 focus:outline-none focus:ring-1 focus:ring-neon-cyan/40 disabled:cursor-not-allowed disabled:opacity-50";

function friendlyError(message: string): string {
  const text = message.toLowerCase();

  if (text.includes("invalid login credentials")) {
    return "Incorrect email or password.";
  }
  if (text.includes("email not confirmed")) {
    return "Your email is not confirmed yet. Check your inbox for the confirmation link.";
  }
  if (text.includes("already registered")) {
    return "An account with this email already exists. Sign in instead.";
  }
  if (text.includes("rate limit") || text.includes("too many")) {
    return "Too many attempts. Wait a minute and try again.";
  }
  if (text.includes("failed to fetch") || text.includes("network")) {
    return "Could not reach the server. Check your connection and try again.";
  }
  return message;
}

function LoginScreen() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNextPath(params.get("next"));

  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const notify = useCallback((message: string, variant: ToastState["variant"]) => {
    setToast({ message, variant });
  }, []);

  useEffect(() => {
    if (!toast) {
      return;
    }
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (params.get("error") === "confirm") {
      notify(
        "We could not sign you in from that link. If you confirmed your email, sign in below.",
        "error",
      );
    }
  }, [params, notify]);

  const switchMode = (value: Mode) => {
    setMode(value);
    setConfirm("");
    setToast(null);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (busy) {
      return;
    }

    const trimmed = email.trim();

    if (mode === "signup") {
      if (password.length < 8) {
        notify("Password must be at least 8 characters.", "error");
        return;
      }
      if (password !== confirm) {
        notify("Passwords do not match.", "error");
        return;
      }
    }

    setBusy(true);

    try {
      const supabase = getSupabase();

      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email: trimmed, password });
        if (error) {
          throw error;
        }
        notify("Signed in. Opening your vault.", "success");
        await new Promise((resolve) => setTimeout(resolve, 700));
        router.replace(next);
        router.refresh();
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        email: trimmed,
        password,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
      });

      if (error) {
        throw error;
      }

      if (data.user && data.user.identities && data.user.identities.length === 0) {
        throw new Error("An account with this email already exists. Sign in instead.");
      }

      if (data.session) {
        notify("Account created. Welcome to CineVault.", "success");
        await new Promise((resolve) => setTimeout(resolve, 700));
        router.replace(next);
        router.refresh();
        return;
      }

      notify("Account created. Check your inbox to confirm your email, then sign in.", "success");
      setMode("signin");
      setPassword("");
      setConfirm("");
      setBusy(false);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong. Try again.";
      notify(friendlyError(message), "error");
      setBusy(false);
    }
  };

  const signingIn = mode === "signin";

  return (
    <div className="relative grid min-h-screen place-items-center px-4 py-10 pt-[calc(2.5rem_+_env(safe-area-inset-top))]">
      <div className="relative w-full max-w-md">
        <AmbientGlow color="184 100% 50%" />

        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="glass-strong relative z-10 overflow-hidden rounded-3xl p-6 sm:p-8"
        >
          <div className="neon-divider absolute inset-x-0 top-0" />

          <div className="mb-7 flex flex-col items-center gap-3 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-void-raised neon-border-cyan">
              <Film className="h-7 w-7 text-neon-cyan" strokeWidth={2} />
            </span>
            <h1 className="text-6xl leading-none tracking-[0.08em] text-white text-glow-cyan">
              CineVault
            </h1>
            <AnimatePresence mode="wait" initial={false}>
              <motion.p
                key={mode}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.15 }}
                className="text-sm text-ink-muted"
              >
                {signingIn
                  ? "Sign in to open your vault."
                  : "Create an account to start your vault."}
              </motion.p>
            </AnimatePresence>
          </div>

          <div
            role="tablist"
            aria-label="Authentication mode"
            className="mb-6 grid grid-cols-2 gap-1 rounded-2xl border border-white/10 bg-void-raised/80 p-1"
          >
            {TABS.map((tab) => {
              const active = mode === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  id={`tab-${tab.value}`}
                  aria-selected={active}
                  aria-controls="auth-panel"
                  disabled={busy}
                  onClick={() => switchMode(tab.value)}
                  className={`relative rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                    active ? "text-white" : "text-ink-muted hover:text-white"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="auth-tab"
                      className={`absolute inset-0 rounded-xl ring-1 ${tab.pill}`}
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    />
                  )}
                  <span className="relative">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <form
            id="auth-panel"
            role="tabpanel"
            aria-labelledby={`tab-${mode}`}
            onSubmit={handleSubmit}
            className="space-y-4"
          >
            <div className="space-y-2">
              <label htmlFor="auth-email" className="text-sm font-medium text-white">
                Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  inputMode="email"
                  value={email}
                  disabled={busy}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  className={fieldClass}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="auth-password" className="text-sm font-medium text-white">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={signingIn ? undefined : 8}
                  autoComplete={signingIn ? "current-password" : "new-password"}
                  value={password}
                  disabled={busy}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder={signingIn ? "Your password" : "At least 8 characters"}
                  className={`${fieldClass} pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-ink-muted transition-colors hover:bg-white/10 hover:text-white"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <AnimatePresence initial={false}>
              {!signingIn && (
                <motion.div
                  key="confirm"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.22, ease: "easeOut" }}
                  className="-mx-1 overflow-hidden px-1"
                >
                  <div className="space-y-2 py-1">
                    <label htmlFor="auth-confirm" className="text-sm font-medium text-white">
                      Confirm password
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
                      <input
                        id="auth-confirm"
                        type={showPassword ? "text" : "password"}
                        required
                        autoComplete="new-password"
                        value={confirm}
                        disabled={busy}
                        onChange={(event) => setConfirm(event.target.value)}
                        placeholder="Repeat your password"
                        className={fieldClass}
                      />
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <button
              type="submit"
              disabled={busy}
              className="btn-neon w-full py-3 text-base disabled:pointer-events-none disabled:animate-none disabled:opacity-60"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              {busy
                ? signingIn
                  ? "Signing in"
                  : "Creating account"
                : signingIn
                  ? "Sign In"
                  : "Create Account"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-ink-muted">
            {signingIn ? "New to CineVault?" : "Already have an account?"}{" "}
            <button
              type="button"
              onClick={() => switchMode(signingIn ? "signup" : "signin")}
              disabled={busy}
              className="font-medium text-neon-cyan underline-offset-4 hover:underline disabled:opacity-50"
            >
              {signingIn ? "Create an account" : "Sign in"}
            </button>
          </p>

          <p className="mt-4 text-center text-xs text-ink-faint">
            Your vault is private. Only you can see your entries and photos.
          </p>
        </motion.div>
      </div>

      <Toast message={toast?.message ?? null} variant={toast?.variant} />
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginScreen />
    </Suspense>
  );
}
