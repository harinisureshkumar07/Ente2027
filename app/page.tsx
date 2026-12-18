"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getSupabaseClient } from "@/lib/supabase";

type AuthMode = "login" | "signup" | "forgot";

const SPIRAL_RINGS = Array.from({ length: 12 }, (_, i) => i);

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        router.replace("/home");
      }
    });
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);

    const supabase = getSupabaseClient();
    if (!supabase) {
      setError(
        "Supabase environment variables are not configured. You can still use 'Open Diary Without Login'."
      );
      return;
    }

    if (mode === "signup") {
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
      if (!agreeTerms) {
        setError("Please agree to the Terms & Conditions and Privacy Policy.");
        return;
      }
      setLoading(true);
      const { error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
          emailRedirectTo: `${window.location.origin}/home`,
        },
      });
      setLoading(false);
      if (signUpError) {
        setError(signUpError.message);
      } else {
        setMessage(
          "Account created! Check your email for confirmation or sign in."
        );
        setMode("login");
      }
      return;
    }

    if (mode === "forgot") {
      setLoading(true);
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        email,
        {
          redirectTo: `${window.location.origin}/home`,
        }
      );
      setLoading(false);
      if (resetError) {
        setError(resetError.message);
      } else {
        setMessage("Password reset link sent to your email.");
      }
      return;
    }

    setLoading(true);
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    setLoading(false);
    if (signInError) {
      setError(signInError.message);
    } else {
      router.push("/home");
    }
  }

  async function handleGoogleLogin() {
    setError(null);
    const supabase = getSupabaseClient();
    if (!supabase) {
      setError("Supabase is not configured yet.");
      return;
    }
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/home`,
      },
    });
    if (oauthError) {
      setError(oauthError.message);
    }
  }

  return (
    <div className="min-h-screen w-full bg-[#FDF5E2] px-4 py-8 sm:px-8 lg:px-14">
      <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-12">
        {/* Left illustration column */}
        <div className="flex flex-col items-center lg:col-span-6 lg:items-start">
          <div className="w-full max-w-lg">
            {mode === "signup" ? (
              <div className="mb-2">
                <span
                  className="text-2xl font-bold tracking-wide text-[#682412]"
                  style={{ fontFamily: "var(--font-shrikhand)" }}
                >
                  ENTE &apos;27
                </span>
                <h1
                  className="mt-4 text-3xl leading-tight text-[#84472D] sm:text-4xl"
                  style={{ fontFamily: "var(--font-shrikhand)" }}
                >
                  Every year deserves its Own little UNIVERSE
                </h1>
              </div>
            ) : null}

            <div className="relative w-full">
              <Image
                src="/images/login-illustration.png"
                alt="Ente '27 — Your story, your little universe"
                width={698}
                height={847}
                priority
                className="h-auto w-full object-contain"
              />
            </div>
          </div>
        </div>

        {/* Right spiral notebook auth card */}
        <div className="flex justify-center lg:col-span-6">
          <div className="relative w-full max-w-[460px] rounded-r-3xl rounded-l-xl border border-[#E6DAC2] bg-[#FFFDF7] px-7 py-8 shadow-[10px_14px_30px_rgba(104,36,18,0.12)] sm:px-11 sm:py-10">
            {/* Spiral binding rings */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-3.5 top-7 bottom-7 flex flex-col justify-between"
            >
              {SPIRAL_RINGS.map((ring) => (
                <div key={ring} className="flex items-center">
                  <span className="h-2.5 w-7 rounded-full border-2 border-[#4A3222] bg-gradient-to-r from-[#C8A46B] via-[#FDF5E2] to-[#7A5934] shadow-sm" />
                </div>
              ))}
            </div>

            {/* Skip link */}
            <div className="flex justify-end">
              <Link
                href="/home"
                className="text-xs font-semibold text-[#682412] hover:underline"
              >
                Skip
              </Link>
            </div>

            {/* Header */}
            <div className="mt-2 text-center">
              <h2
                className="text-2xl tracking-wide text-[#682412] sm:text-3xl"
                style={{ fontFamily: "var(--font-shrikhand)" }}
              >
                {mode === "login"
                  ? "WELCOME BACK"
                  : mode === "signup"
                    ? "Create Your Little World"
                    : "Reset Password"}
              </h2>
              <p className="mt-1.5 text-xs text-[#6B665C] sm:text-sm">
                {mode === "login"
                  ? "Sign in to continue your 2027 journey"
                  : mode === "signup"
                    ? "Let's make space for all the moments you'll never want to forget"
                    : "Enter your email to receive a password reset link"}
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-[#682412]/30 bg-[#682412]/10 px-3.5 py-2.5 text-xs text-[#682412]"
              >
                {error}
              </div>
            )}

            {message && (
              <div
                role="status"
                className="mt-4 rounded-xl border border-[#3B462E]/30 bg-[#3B462E]/10 px-3.5 py-2.5 text-xs text-[#3B462E]"
              >
                {message}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-3.5">
              {mode === "signup" && (
                <div>
                  <label htmlFor="fullName" className="sr-only">
                    Full Name
                  </label>
                  <input
                    id="fullName"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Full Name"
                    className="w-full rounded-full border border-[#682412]/60 bg-white px-4 py-2.5 text-sm text-[#682412] placeholder-[#7A7A7A] focus:border-[#B95023] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label htmlFor="email" className="sr-only">
                  Email Address
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address"
                  className="w-full rounded-full border border-[#682412]/60 bg-white px-4 py-2.5 text-sm text-[#682412] placeholder-[#7A7A7A] focus:border-[#B95023] focus:outline-none"
                />
              </div>

              {mode !== "forgot" && (
                <div className="relative">
                  <label htmlFor="password" className="sr-only">
                    Password
                  </label>
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      mode === "signup" ? "Create Password" : "Password"
                    }
                    className="w-full rounded-full border border-[#682412]/60 bg-white px-4 py-2.5 pr-16 text-sm text-[#682412] placeholder-[#7A7A7A] focus:border-[#B95023] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-medium text-[#682412]/70 hover:text-[#682412]"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              )}

              {mode === "signup" && (
                <div>
                  <label htmlFor="confirmPassword" className="sr-only">
                    Confirm Password
                  </label>
                  <input
                    id="confirmPassword"
                    type={showPassword ? "text" : "password"}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm Password"
                    className="w-full rounded-full border border-[#682412]/60 bg-white px-4 py-2.5 text-sm text-[#682412] placeholder-[#7A7A7A] focus:border-[#B95023] focus:outline-none"
                  />
                </div>
              )}

              {mode === "login" && (
                <div className="flex items-center justify-between pt-1 text-xs">
                  <label className="flex items-center gap-2 text-[#6B665C]">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 rounded border-[#682412] accent-[#682412]"
                    />
                    Remember me
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setMessage(null);
                      setMode("forgot");
                    }}
                    className="font-medium text-[#682412] underline hover:text-[#B95023]"
                  >
                    Forgot Password?
                  </button>
                </div>
              )}

              {mode === "signup" && (
                <label className="flex items-center gap-2 pt-1 text-xs text-[#6B665C]">
                  <input
                    type="checkbox"
                    checked={agreeTerms}
                    onChange={(e) => setAgreeTerms(e.target.checked)}
                    className="h-4 w-4 rounded border-[#682412] accent-[#682412]"
                  />
                  <span>
                    I agree to the{" "}
                    <span className="underline">Terms &amp; Conditions</span> and{" "}
                    <span className="underline">Privacy Policy</span>
                  </span>
                </label>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-full bg-[#682412] py-3 text-sm font-semibold text-white transition hover:bg-[#521C0E] disabled:opacity-60"
              >
                {loading
                  ? "Please wait..."
                  : mode === "login"
                    ? "Login"
                    : mode === "signup"
                      ? "Create my Diary"
                      : "Send Reset Link"}
              </button>
            </form>

            {mode === "login" && (
              <>
                <Link
                  href="/home"
                  className="mt-3 block w-full rounded-full border border-[#682412]/70 bg-[#FCEAE4] py-2.5 text-center text-sm font-medium text-[#682412] transition hover:bg-[#F9DCD2]"
                >
                  Open Diary Without Login
                </Link>

                <div className="my-3 text-center text-xs text-[#6B665C]">or</div>

                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  className="flex w-full items-center justify-center gap-2 rounded-full border border-[#682412]/70 bg-white py-2.5 text-sm font-medium text-[#682412] transition hover:bg-[#FDF5E2]"
                >
                  <span className="font-bold text-[#4285F4]">G</span>
                  Continue with Google
                </button>
              </>
            )}

            <div className="mt-5 text-center text-xs text-[#6B665C]">
              {mode === "login" ? (
                <>
                  Don&apos;t have an account?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setMessage(null);
                      setMode("signup");
                    }}
                    className="font-semibold text-[#682412] underline"
                  >
                    Sign up
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setMessage(null);
                      setMode("login");
                    }}
                    className="font-semibold text-[#682412] underline"
                  >
                    Login
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
