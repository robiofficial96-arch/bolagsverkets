"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, Lock } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface LoginFormProps {
  configured: boolean;
  brandName: string;
  redirectTo?: string;
}

export function LoginForm({
  configured,
  brandName,
  redirectTo = "/admin",
}: LoginFormProps) {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError("Supabase environment variables are not configured yet.");
      return;
    }

    setLoading(true);
    if (mode === "login") {
      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInErr) {
        setError(signInErr.message);
        setLoading(false);
        return;
      }
      router.push(redirectTo);
      router.refresh();
      return;
    }

    const { error: signUpErr } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });
    if (signUpErr) {
      setError(signUpErr.message);
      setLoading(false);
      return;
    }
    setNotice(
      "Account created. Note: Admin access requires adding this user to public.admin_users or ADMIN_EMAILS."
    );
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background px-4 py-12">
      <div className="bg-card rounded-sm border border-border shadow-md w-full max-w-sm overflow-hidden">
        <div className="h-1.5 bg-primary" />
        <div className="p-8">
          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <Lock className="w-5 h-5 text-primary" />
          </div>

          <h1 className="text-xl font-bold text-center text-primary mb-1">
            {mode === "login" ? "Log In" : "Sign Up"}
          </h1>
          <p className="text-xs text-muted-foreground text-center mb-6">
            {brandName}
          </p>

          {!configured && (
            <div className="mb-5 p-3 rounded bg-accent/20 border border-accent text-xs text-foreground flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <span>
                Configure <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
                <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> in{" "}
                <code>.env.local</code> to enable authentication.
              </span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mb-4 p-3 rounded bg-destructive/10 border border-destructive/30 text-xs text-destructive"
            >
              {error}
            </div>
          )}

          {notice && (
            <div className="mb-4 p-3 rounded bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
              {notice}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.com"
                className="reg-input"
                autoComplete="email"
                required
                disabled={!configured || loading}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="reg-input"
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                required
                disabled={!configured || loading}
              />
            </div>

            <button
              type="submit"
              disabled={!configured || loading}
              className="reg-btn-navy w-full"
            >
              {loading
                ? "Please wait..."
                : mode === "login"
                ? "Log In"
                : "Sign Up"}
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-border text-center">
            <button
              type="button"
              onClick={() => {
                setMode((m) => (m === "login" ? "signup" : "login"));
                setError(null);
                setNotice(null);
              }}
              className="text-xs text-primary hover:underline cursor-pointer"
            >
              {mode === "login"
                ? "Don't have an account? Sign Up"
                : "Already have an account? Log In"}
            </button>
          </div>
        </div>
      </div>

      <Link
        href="/"
        className="mt-6 text-xs text-muted-foreground hover:text-primary transition-colors"
      >
        &larr; Return to Home
      </Link>
    </div>
  );
}
