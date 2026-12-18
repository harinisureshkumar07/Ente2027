"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDiary } from "@/src/lib/diary-store";
import { EnteButton } from "@/src/components/ui/EnteButton";
import { EnteInput } from "@/src/components/ui/EnteInput";
import { SingleSpiralNotebook } from "@/src/components/ui/SpiralNotebook";
import {
  CheckIcon,
  GoogleIcon,
  LockIcon,
  MailIcon,
  UserIcon,
} from "@/src/components/ui/Icons";

export type AuthMode =
  | "login"
  | "signup"
  | "forgot"
  | "check-email"
  | "reset"
  | "reset-success";

interface AuthScreenProps {
  initialMode?: AuthMode;
  nextPath?: string;
  initialError?: string;
}

function getSafeNextPath(nextPath?: string): string {
  if (!nextPath || !nextPath.startsWith("/") || nextPath.startsWith("//")) {
    return "/";
  }
  return nextPath;
}

export function AuthScreen({
  initialMode = "login",
  nextPath,
  initialError,
}: AuthScreenProps) {
  const router = useRouter();
  const {
    login,
    loginWithGoogle,
    signup,
    sendPasswordResetEmail,
    continueAsGuest,
    resetPassword,
  } = useDiary();

  const safeNext = getSafeNextPath(nextPath);

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Reset-link resend cooldown
  const [countdown, setCountdown] = useState(30);

  // Feedback
  const [errorMsg, setErrorMsg] = useState<string | null>(initialError ?? null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (mode !== "check-email" || countdown <= 0) return;
    const timer = window.setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [mode, countdown]);

  const switchMode = (next: AuthMode) => {
    if (isSubmitting) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setMode(next);
    if (next === "check-email") {
      setCountdown(30);
    }
    if (next === "reset") {
      setPassword("");
      setConfirmPassword("");
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsSubmitting(true);
    try {
      const res = await login(email, password);
      if (!res.ok) {
        setErrorMsg(res.error ?? "Unable to sign in.");
        return;
      }
      router.push(safeNext);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleAuth = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsSubmitting(true);
    try {
      const res = await loginWithGoogle(safeNext);
      if (!res.ok) {
        setErrorMsg(res.error ?? "Unable to start Google sign-in.");
        setIsSubmitting(false);
      }
    } catch {
      setIsSubmitting(false);
    }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    if (!agreedTerms) {
      setErrorMsg("Please agree to the Terms & Conditions and Privacy Policy.");
      return;
    }
    if (password.length < 12) {
      setErrorMsg("Use at least 12 characters for your password.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await signup(fullName, email, password);
      if (!res.ok) {
        setErrorMsg(res.error ?? "Unable to create diary.");
        return;
      }
      if (res.needsEmailConfirmation) {
        setSuccessMsg(
          "Account created! Please check your email inbox to confirm your address before signing in."
        );
        setPassword("");
        setConfirmPassword("");
        setMode("login");
        return;
      }
      router.push(safeNext);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsSubmitting(true);
    try {
      const res = await sendPasswordResetEmail(email);
      if (!res.ok) {
        setErrorMsg(res.error ?? "Unable to send password reset link.");
        return;
      }
      setCountdown(30);
      setMode("check-email");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendResetLink = async () => {
    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      const res = await sendPasswordResetEmail(email);
      if (!res.ok) {
        setErrorMsg(res.error ?? "Unable to resend reset link.");
        return;
      }
      setCountdown(30);
      setSuccessMsg(
        `A new reset link has been sent to ${email.trim() || "your email"}.`
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (password.length < 12) {
      setErrorMsg("Use at least 12 characters for your new password.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await resetPassword(password);
      if (!res.ok) {
        setErrorMsg(res.error ?? "Unable to update password.");
        return;
      }
      setPassword("");
      setConfirmPassword("");
      setMode("reset-success");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSkipToDiary = () => {
    continueAsGuest();
    router.push(safeNext);
  };

  const formattedCountdown = `00:${String(countdown).padStart(2, "0")}`;

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden w-full bg-[#FDF5E2] flex items-center justify-center px-5 sm:px-10 py-6 lg:py-8">
      {/* Main Split Content */}
      <main className="w-full max-w-[1200px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* Left Illustration Column — original size, stays static with no vertical scroll */}
        <section className="lg:col-span-6 flex justify-center lg:justify-start">
          <Link
            href="/"
            aria-label="Ente '27 Home"
            className="block w-full max-w-[500px] lg:max-w-[560px]"
          >
            <Image
              src="/assets/ente/login-illustration-reference.png"
              alt="Ente '27 — Your story, your little universe"
              width={670}
              height={826}
              priority
              unoptimized
              className="w-full h-auto object-contain select-none"
            />
          </Link>
        </section>

        {/* Right Spiral Notebook Card — matches earlier notebook proportions; only input section area scrolls if needed */}
        <section className="lg:col-span-6 flex justify-center lg:justify-end">
          <div className="w-full max-w-[490px] pl-4 sm:pl-6">
            <SingleSpiralNotebook className="lg:h-[600px] lg:max-h-[calc(100vh-3rem)]">
              {(mode === "login" || mode === "signup") && (
                <div className="flex justify-end mb-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleSkipToDiary}
                    className="text-[14px] font-semibold text-[#682412] hover:underline cursor-pointer"
                  >
                    Skip
                  </button>
                </div>
              )}

              {/* LOGIN */}
              {mode === "login" && (
                <form
                  onSubmit={handleLoginSubmit}
                  className="flex flex-col flex-1 min-h-0 justify-center"
                >
                  <div className="text-center mb-6 shrink-0">
                    <h2 className="font-aladin text-[36px] sm:text-[40px] leading-tight text-[#682412] uppercase tracking-[0.03em]">
                      WELCOME BACK
                    </h2>
                    <p className="text-[14px] text-[#3B462E] mt-1">
                      Sign in to continue your 2027 journey
                    </p>
                  </div>

                  <div className="flex-1 min-h-0 overflow-y-auto pr-1 flex flex-col [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    <div className="my-auto py-1">
                    {successMsg && (
                      <div className="mb-4 rounded-2xl bg-[#3B462E]/10 border border-[#3B462E]/30 px-4 py-2.5 text-[13px] font-medium text-[#3B462E]">
                        {successMsg}
                      </div>
                    )}
                    {errorMsg && (
                      <div className="mb-4 rounded-2xl bg-[#B95023]/10 border border-[#682412] px-4 py-2.5 text-[13px] font-medium text-[#682412]">
                        {errorMsg}
                      </div>
                    )}

                    <div className="flex flex-col gap-4">
                      <EnteInput
                        type="email"
                        placeholder="Email Address"
                        aria-label="Email Address"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        leftIcon={<MailIcon className="w-5 h-5" />}
                      />
                      <EnteInput
                        type="password"
                        placeholder="Password"
                        aria-label="Password"
                        enablePasswordToggle
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        leftIcon={<LockIcon className="w-5 h-5" />}
                      />
                    </div>

                    <div className="flex items-center justify-between mt-3 mb-5 text-[13px]">
                      <label className="inline-flex items-center gap-2 cursor-pointer text-[#682412]">
                        <input
                          type="checkbox"
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                          className="w-4 h-4 rounded border-[#682412] accent-[#682412]"
                        />
                        <span>Remember me</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => switchMode("forgot")}
                        className="font-semibold text-[#682412] underline underline-offset-2 hover:text-[#B95023] cursor-pointer"
                      >
                        Forgot Password?
                      </button>
                    </div>

                    <div className="flex flex-col gap-3">
                      <EnteButton
                        type="submit"
                        variant="primary"
                        fullWidth
                        disabled={isSubmitting}
                      >
                        {isSubmitting ? "Signing in..." : "Login"}
                      </EnteButton>
                      <EnteButton
                        type="button"
                        variant="blush"
                        fullWidth
                        disabled={isSubmitting}
                        onClick={handleSkipToDiary}
                      >
                        Open Diary Without Login
                      </EnteButton>
                    </div>

                    <div className="my-3 text-center text-[13px] text-[#6B665C]">
                      or
                    </div>

                    <EnteButton
                      type="button"
                      variant="outline"
                      fullWidth
                      disabled={isSubmitting}
                      className="bg-white"
                      onClick={handleGoogleAuth}
                    >
                      <GoogleIcon className="w-5 h-5" />
                      <span>Continue with Google</span>
                    </EnteButton>

                    <p className="text-center text-[14px] text-[#682412] mt-5">
                      Don&rsquo;t have an account?{" "}
                      <button
                        type="button"
                        onClick={() => switchMode("signup")}
                        className="font-semibold underline underline-offset-2 hover:text-[#B95023] cursor-pointer"
                      >
                        Sign up
                      </button>
                    </p>
                    </div>
                  </div>
                </form>
              )}

              {/* SIGN UP */}
              {mode === "signup" && (
                <form
                  onSubmit={handleSignupSubmit}
                  className="flex flex-col flex-1 min-h-0 justify-center"
                >
                  <div className="text-center mb-5 shrink-0">
                    <h2 className="font-aladin text-[34px] sm:text-[36px] leading-tight text-[#682412]">
                      Create Your Little World
                    </h2>
                    <p className="text-[13px] text-[#3B462E] mt-1">
                      Let&rsquo;s make space for all the moments you&rsquo;ll never
                      want to forget
                    </p>
                  </div>

                  <div className="flex-1 min-h-0 overflow-y-auto pr-1 flex flex-col [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    <div className="my-auto py-1">
                    {errorMsg && (
                      <div className="mb-4 rounded-2xl bg-[#B95023]/10 border border-[#682412] px-4 py-2.5 text-[13px] font-medium text-[#682412]">
                        {errorMsg}
                      </div>
                    )}

                    <div className="flex flex-col gap-3.5">
                      <EnteInput
                        type="text"
                        placeholder="Full Name"
                        aria-label="Full Name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        leftIcon={<UserIcon className="w-5 h-5" />}
                      />
                      <EnteInput
                        type="email"
                        placeholder="Email Address"
                        aria-label="Email Address"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        leftIcon={<MailIcon className="w-5 h-5" />}
                      />
                      <EnteInput
                        type="password"
                        placeholder="Create Password"
                        aria-label="Create Password"
                        enablePasswordToggle
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        leftIcon={<LockIcon className="w-5 h-5" />}
                      />
                      <EnteInput
                        type="password"
                        placeholder="Confirm Password"
                        aria-label="Confirm Password"
                        enablePasswordToggle
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        leftIcon={<LockIcon className="w-5 h-5" />}
                      />
                    </div>

                    <label className="inline-flex items-center gap-2.5 mt-4 mb-5 text-[13px] text-[#682412] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={agreedTerms}
                        onChange={(e) => setAgreedTerms(e.target.checked)}
                        className="w-4 h-4 rounded border-[#682412] accent-[#682412]"
                      />
                      <span>
                        I agree the{" "}
                        <Link
                          href="/terms"
                          target="_blank"
                          onClick={(e) => e.stopPropagation()}
                          className="underline font-semibold hover:text-[#B95023]"
                        >
                          Terms &amp; Conditions
                        </Link>{" "}
                        and{" "}
                        <Link
                          href="/privacy"
                          target="_blank"
                          onClick={(e) => e.stopPropagation()}
                          className="underline font-semibold hover:text-[#B95023]"
                        >
                          Privacy Policy
                        </Link>
                      </span>
                    </label>

                    <EnteButton
                      type="submit"
                      variant="primary"
                      fullWidth
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? "Creating Diary..." : "Create my Diary"}
                    </EnteButton>

                    <p className="text-center text-[14px] text-[#682412] mt-5">
                      Already have an account?{" "}
                      <button
                        type="button"
                        onClick={() => switchMode("login")}
                        className="font-semibold underline underline-offset-2 hover:text-[#B95023] cursor-pointer"
                      >
                        Login
                      </button>
                    </p>
                    </div>
                  </div>
                </form>
              )}

              {/* FORGOT PASSWORD */}
              {mode === "forgot" && (
                <form
                  onSubmit={handleForgotSubmit}
                  className="flex flex-col flex-1 min-h-0 justify-center py-6"
                >
                  <div className="text-center mb-6 shrink-0">
                    <h2 className="font-aladin text-[34px] sm:text-[38px] leading-tight text-[#682412]">
                      Forgot your password?
                    </h2>
                    <p className="text-[13px] text-[#3B462E] mt-1.5 max-w-[340px] mx-auto leading-5">
                      No worries! Enter your registered email address and
                      we&rsquo;ll send you a password reset link to return to
                      your little universe
                    </p>
                  </div>

                  <div className="flex-1 min-h-0 overflow-y-auto pr-1 flex flex-col [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    <div className="my-auto py-1">
                    {errorMsg && (
                      <div className="mb-4 rounded-2xl bg-[#B95023]/10 border border-[#682412] px-4 py-2.5 text-[13px] font-medium text-[#682412]">
                        {errorMsg}
                      </div>
                    )}

                    <EnteInput
                      type="email"
                      placeholder="Enter your Registered Email Address"
                      aria-label="Registered Email Address"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      leftIcon={<MailIcon className="w-5 h-5" />}
                    />

                    <div className="mt-5">
                      <EnteButton
                        type="submit"
                        variant="primary"
                        fullWidth
                        disabled={isSubmitting}
                      >
                        {isSubmitting ? "Sending Link..." : "Send Reset Link"}
                      </EnteButton>
                    </div>

                    <p className="text-center text-[14px] text-[#682412] mt-5">
                      Remember your Password?{" "}
                      <button
                        type="button"
                        onClick={() => switchMode("login")}
                        className="font-semibold underline underline-offset-2 hover:text-[#B95023] cursor-pointer"
                      >
                        Login here
                      </button>
                    </p>
                    </div>
                  </div>
                </form>
              )}

              {/* CHECK YOUR EMAIL */}
              {mode === "check-email" && (
                <div className="flex flex-col flex-1 min-h-0 justify-center py-6">
                  <div className="flex-1 min-h-0 overflow-y-auto pr-1 flex flex-col [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    <div className="my-auto py-1 text-center">
                      <div className="mx-auto mb-4 w-14 h-14 rounded-full bg-[#E1A336]/25 border border-[#682412]/30 flex items-center justify-center text-[#682412]">
                        <MailIcon className="w-7 h-7" />
                      </div>

                      <h2 className="font-aladin text-[34px] sm:text-[38px] leading-tight text-[#682412]">
                        Check Your Email
                      </h2>
                      <p className="text-[13px] text-[#3B462E] mt-2 max-w-[340px] mx-auto leading-5">
                        We&rsquo;ve sent a password reset link to{" "}
                        <span className="font-semibold text-[#682412] break-all">
                          {email.trim() || "your email address"}
                        </span>
                        . Open the link in your inbox to create a new password.
                      </p>

                      {successMsg && (
                        <div className="mt-4 rounded-2xl bg-[#3B462E]/10 border border-[#3B462E]/30 px-4 py-2 text-[12px] text-center font-medium text-[#3B462E]">
                          {successMsg}
                        </div>
                      )}

                      <div className="mt-6 flex flex-col gap-3">
                        <EnteButton
                          type="button"
                          variant="primary"
                          fullWidth
                          onClick={() => switchMode("login")}
                        >
                          Back to Login
                        </EnteButton>
                      </div>

                      <p className="text-center text-[13px] text-[#682412] mt-5">
                        Didn&rsquo;t receive the email?{" "}
                        <button
                          type="button"
                          disabled={countdown > 0 || isSubmitting}
                          onClick={handleResendResetLink}
                          className="font-semibold underline underline-offset-2 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed hover:text-[#B95023]"
                        >
                          {countdown > 0
                            ? `Resend in ${formattedCountdown}`
                            : "Resend link"}
                        </button>
                      </p>

                      <p className="text-center text-[14px] text-[#682412] mt-4">
                        <button
                          type="button"
                          onClick={() => switchMode("forgot")}
                          className="font-semibold underline underline-offset-2 hover:text-[#B95023] cursor-pointer"
                        >
                          Try another email
                        </button>
                        {" · "}
                        <button
                          type="button"
                          onClick={() => switchMode("login")}
                          className="font-semibold underline underline-offset-2 hover:text-[#B95023] cursor-pointer"
                        >
                          Back to Login
                        </button>
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* RESET PASSWORD (CREATE NEW PASSWORD) */}
              {mode === "reset" && (
                <form
                  onSubmit={handleResetSubmit}
                  className="flex flex-col flex-1 min-h-0 justify-center py-6"
                >
                  <div className="text-center mb-6 shrink-0">
                    <h2 className="font-aladin text-[36px] leading-tight text-[#682412]">
                      Create New Password
                    </h2>
                    <p className="text-[13px] text-[#3B462E] mt-1">
                      Create and confirm your new password (minimum 12 characters)
                    </p>
                  </div>

                  <div className="flex-1 min-h-0 overflow-y-auto pr-1 flex flex-col [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    <div className="my-auto py-1">
                    {errorMsg && (
                      <div className="mb-4 rounded-2xl bg-[#B95023]/10 border border-[#682412] px-4 py-2.5 text-[13px] font-medium text-[#682412]">
                        {errorMsg}
                      </div>
                    )}

                    <div className="flex flex-col gap-4">
                      <EnteInput
                        type="password"
                        placeholder="New Password"
                        aria-label="New Password"
                        enablePasswordToggle
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        leftIcon={<LockIcon className="w-5 h-5" />}
                      />
                      <EnteInput
                        type="password"
                        placeholder="Confirm New Password"
                        aria-label="Confirm New Password"
                        enablePasswordToggle
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        leftIcon={<LockIcon className="w-5 h-5" />}
                      />
                    </div>

                    <p className="mt-2.5 text-[12px] text-[#6B665C]">
                      Minimum 12 characters required.
                    </p>

                    <div className="mt-5">
                      <EnteButton
                        type="submit"
                        variant="primary"
                        fullWidth
                        disabled={isSubmitting}
                      >
                        {isSubmitting ? "Updating Password..." : "Update Password"}
                      </EnteButton>
                    </div>

                    <p className="text-center text-[14px] text-[#682412] mt-5">
                      Remember your Password?{" "}
                      <button
                        type="button"
                        onClick={() => switchMode("login")}
                        className="font-semibold underline underline-offset-2 hover:text-[#B95023] cursor-pointer"
                      >
                        Login here
                      </button>
                    </p>
                    </div>
                  </div>
                </form>
              )}

              {/* PASSWORD UPDATED SUCCESS */}
              {mode === "reset-success" && (
                <div className="flex flex-col flex-1 min-h-0 justify-center py-6">
                  <div className="flex-1 min-h-0 overflow-y-auto pr-1 flex flex-col [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    <div className="my-auto py-1 text-center">
                      <div className="mx-auto mb-4 w-14 h-14 rounded-full bg-[#3B462E]/15 border border-[#3B462E]/30 flex items-center justify-center text-[#3B462E]">
                        <CheckIcon className="w-7 h-7" />
                      </div>

                      <h2 className="font-aladin text-[34px] sm:text-[38px] leading-tight text-[#682412]">
                        Password Updated
                      </h2>
                      <p className="text-[13px] text-[#3B462E] mt-2 max-w-[330px] mx-auto leading-5">
                        Your password has been updated. You can now sign in to
                        your Ente &rsquo;27 diary with your new credentials.
                      </p>

                      <div className="mt-6">
                        <EnteButton
                          type="button"
                          variant="primary"
                          fullWidth
                          onClick={() => switchMode("login")}
                        >
                          Back to Login
                        </EnteButton>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </SingleSpiralNotebook>
          </div>
        </section>
      </main>
    </div>
  );
}
