"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useDiary } from "@/src/lib/diary-store";
import { EnteButton } from "@/src/components/ui/EnteButton";
import { EnteInput, EnteTextarea } from "@/src/components/ui/EnteInput";
import {
  AlertTriangleIcon,
  BioCardIcon,
  CheckIcon,
  GoogleIcon,
  LockIcon,
  MailIcon,
  UserIcon,
} from "@/src/components/ui/Icons";
import { SingleSpiralNotebook } from "@/src/components/ui/SpiralNotebook";

export type ProfileModalType =
  | null
  | "personal-info"
  | "change-password"
  | "forgot-password"
  | "check-email"
  | "reset-password"
  | "reset-success"
  | "delete-verify"
  | "delete-confirm"
  | "delete-success"
  | "logout";

export type DeletionActionResult = {
  ok: boolean;
  error?: string;
};

interface ProfileModalsProps {
  activeModal: ProfileModalType;
  onClose: () => void;
  onOpenModal: (modal: ProfileModalType) => void;
  onToast: (message: string) => void;
  onVerifyPasswordForDelete?: (
    password: string
  ) => Promise<DeletionActionResult>;
  onVerifyGoogleForDelete?: () => Promise<DeletionActionResult>;
  onConfirmAccountDelete?: () => Promise<DeletionActionResult>;
}

export function ProfileModals({
  activeModal,
  onClose,
  onOpenModal,
  onToast,
  onVerifyPasswordForDelete,
  onVerifyGoogleForDelete,
  onConfirmAccountDelete,
}: ProfileModalsProps) {
  const { user } = useDiary();
  const [recoveryEmail, setRecoveryEmail] = useState(user.email);
  const [isPending, setIsPending] = useState(false);

  const safeClose = () => {
    if (!isPending) onClose();
  };

  useEffect(() => {
    if (!activeModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isPending) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeModal, isPending, onClose]);

  if (!activeModal) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-4 sm:p-6 overflow-y-auto no-print"
      onClick={safeClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="relative w-full max-w-[440px] pl-5 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <ProfileModalBody
          key={activeModal}
          activeModal={activeModal}
          recoveryEmail={recoveryEmail}
          onChangeRecoveryEmail={setRecoveryEmail}
          onClose={safeClose}
          onOpenModal={onOpenModal}
          onToast={onToast}
          isPending={isPending}
          setIsPending={setIsPending}
          onVerifyPasswordForDelete={onVerifyPasswordForDelete}
          onVerifyGoogleForDelete={onVerifyGoogleForDelete}
          onConfirmAccountDelete={onConfirmAccountDelete}
        />
      </div>
    </div>
  );
}

function ProfileModalBody({
  activeModal,
  recoveryEmail,
  onChangeRecoveryEmail,
  onClose,
  onOpenModal,
  onToast,
  isPending,
  setIsPending,
  onVerifyPasswordForDelete,
  onVerifyGoogleForDelete,
  onConfirmAccountDelete,
}: {
  activeModal: Exclude<ProfileModalType, null>;
  recoveryEmail: string;
  onChangeRecoveryEmail: (email: string) => void;
  onClose: () => void;
  onOpenModal: (modal: ProfileModalType) => void;
  onToast: (message: string) => void;
  isPending: boolean;
  setIsPending: (pending: boolean) => void;
  onVerifyPasswordForDelete?: (
    password: string
  ) => Promise<DeletionActionResult>;
  onVerifyGoogleForDelete?: () => Promise<DeletionActionResult>;
  onConfirmAccountDelete?: () => Promise<DeletionActionResult>;
}) {
  const router = useRouter();
  const {
    user,
    updateUserProfile,
    changePassword,
    sendPasswordResetEmail,
    resetPassword,
    logout,
  } = useDiary();

  // Personal info state
  const [fullName, setFullName] = useState(user.fullName);
  const [bio, setBio] = useState(user.bio);

  // Password & reset state
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");

  // Fresh identity verification state for account deletion (never pre-filled)
  const [verifyPw, setVerifyPw] = useState("");

  // Resend cooldown for reset link
  const [countdown, setCountdown] = useState(30);
  const [resendMsg, setResendMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isGoogleUser = user.authProvider === "google";

  useEffect(() => {
    if (activeModal !== "check-email" || countdown <= 0) return;
    const t = window.setInterval(() => {
      setCountdown((c) => (c > 0 ? c - 1 : 0));
    }, 1000);
    return () => window.clearInterval(t);
  }, [activeModal, countdown]);

  const handlePersonalSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (fullName.trim().length < 2) {
      setErrorMsg("Enter your full name.");
      return;
    }
    setIsPending(true);
    try {
      const res = await updateUserProfile({
        fullName: fullName.trim(),
        bio: bio.trim(),
      });
      if (!res.ok) {
        setErrorMsg(res.error ?? "Unable to update profile.");
        return;
      }
      onClose();
      onToast("Personal information updated!");
    } finally {
      setIsPending(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (newPw.length < 12) {
      setErrorMsg("Use at least 12 characters for your new password.");
      return;
    }
    if (newPw !== confirmPw) {
      setErrorMsg("New passwords do not match.");
      return;
    }
    setIsPending(true);
    try {
      const res = await changePassword(currentPw, newPw);
      if (!res.ok) {
        setErrorMsg(res.error ?? "Unable to update password.");
        return;
      }
      onClose();
      onToast("Password updated cleanly!");
    } finally {
      setIsPending(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!recoveryEmail.trim() || !recoveryEmail.includes("@")) {
      setErrorMsg("Enter your registered email address.");
      return;
    }
    setIsPending(true);
    try {
      const res = await sendPasswordResetEmail(recoveryEmail);
      if (!res.ok) {
        setErrorMsg(res.error ?? "Unable to send reset link.");
        return;
      }
      onOpenModal("check-email");
    } finally {
      setIsPending(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (newPw.length < 12) {
      setErrorMsg("Use at least 12 characters for your new password.");
      return;
    }
    if (newPw !== confirmPw) {
      setErrorMsg("Passwords do not match.");
      return;
    }
    setIsPending(true);
    try {
      const res = await resetPassword(newPw);
      if (!res.ok) {
        setErrorMsg(res.error ?? "Unable to update password.");
        return;
      }
      onOpenModal("reset-success");
    } finally {
      setIsPending(false);
    }
  };

  const handleVerifyPasswordDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!verifyPw) {
      setErrorMsg("Please enter your password to verify your identity.");
      return;
    }
    if (onVerifyPasswordForDelete) {
      setIsPending(true);
      try {
        const res = await onVerifyPasswordForDelete(verifyPw);
        if (!res.ok) {
          setErrorMsg(res.error ?? "Unable to verify your identity.");
          return;
        }
      } finally {
        setIsPending(false);
      }
    }
    setVerifyPw("");
    onOpenModal("delete-confirm");
  };

  const handleVerifyGoogleDelete = async () => {
    setErrorMsg(null);
    if (onVerifyGoogleForDelete) {
      setIsPending(true);
      try {
        const res = await onVerifyGoogleForDelete();
        if (!res.ok) {
          setErrorMsg(res.error ?? "Unable to verify with Google.");
          return;
        }
      } finally {
        setIsPending(false);
      }
    }
    onOpenModal("delete-confirm");
  };

  const handleConfirmDeleteAccount = async () => {
    setErrorMsg(null);
    if (onConfirmAccountDelete) {
      setIsPending(true);
      try {
        const res = await onConfirmAccountDelete();
        if (!res.ok) {
          setErrorMsg(res.error ?? "Unable to delete your account.");
          return;
        }
      } finally {
        setIsPending(false);
      }
    }
    onOpenModal("delete-success");
  };

  return (
    <SingleSpiralNotebook compact ringsCount={11}>
      <button
        type="button"
        disabled={isPending}
        onClick={onClose}
        aria-label="Close dialog"
        className="absolute right-5 top-4 w-8 h-8 rounded-full text-[#682412] hover:bg-[#682412]/10 flex items-center justify-center text-[20px] font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
      >
        ×
      </button>

      {/* 1. PERSONAL INFORMATION */}
      {activeModal === "personal-info" && (
        <form onSubmit={handlePersonalSave} className="flex flex-col">
          <div className="text-center mb-5">
            <h2 className="font-aladin text-[32px] leading-tight text-[#682412]">
              Personal Information
            </h2>
            <p className="text-[13px] text-[#3B462E] mt-1">
              Get to know the person behind this diary
            </p>
          </div>

          {errorMsg && (
            <p className="mb-3 text-[13px] font-medium text-[#682412] bg-[#B95023]/10 border border-[#682412] rounded-xl px-3 py-2">
              {errorMsg}
            </p>
          )}

          <div className="flex flex-col gap-4">
            <EnteInput
              label="Full Name"
              placeholder="Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              leftIcon={<UserIcon className="w-5 h-5" />}
            />
            <EnteInput
              label="Email Address"
              type="email"
              placeholder="Email Address"
              value={user.email}
              disabled
              leftIcon={<MailIcon className="w-5 h-5" />}
            />
            <EnteTextarea
              label="Short Bio"
              placeholder="Short Bio"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              leftIcon={<BioCardIcon className="w-5 h-5" />}
            />
          </div>

          <div className="mt-6">
            <EnteButton
              type="submit"
              variant="primary"
              fullWidth
              disabled={isPending}
            >
              {isPending ? "Saving..." : "Seriii...CONFIRM!"}
            </EnteButton>
          </div>
        </form>
      )}

      {/* 2. CHANGE PASSWORD */}
      {activeModal === "change-password" && (
        <form onSubmit={handleChangePassword} className="flex flex-col">
          <div className="text-center mb-5">
            <h2 className="font-aladin text-[32px] leading-tight text-[#682412]">
              Change Password
            </h2>
            <p className="text-[13px] text-[#3B462E] mt-1">
              Un memories-ku oru extra protection!
            </p>
          </div>

          {errorMsg && (
            <p className="mb-3 text-[13px] font-medium text-[#682412] bg-[#B95023]/10 border border-[#682412] rounded-xl px-3 py-2">
              {errorMsg}
            </p>
          )}

          <div className="flex flex-col gap-3.5">
            <EnteInput
              label="Current Password"
              type="password"
              placeholder="Current Password"
              enablePasswordToggle
              value={currentPw}
              onChange={(e) => setCurrentPw(e.target.value)}
              leftIcon={<LockIcon className="w-5 h-5" />}
            />

            <div className="flex justify-end -mt-1">
              <button
                type="button"
                onClick={() => onOpenModal("forgot-password")}
                className="text-[12px] font-semibold text-[#682412] underline underline-offset-2 hover:text-[#B95023] cursor-pointer"
              >
                Forgot Password?
              </button>
            </div>

            <EnteInput
              label="New Password"
              type="password"
              placeholder="New Password"
              enablePasswordToggle
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              leftIcon={<LockIcon className="w-5 h-5" />}
            />
            <EnteInput
              label="Confirm Password"
              type="password"
              placeholder="Confirm Password"
              enablePasswordToggle
              value={confirmPw}
              onChange={(e) => setConfirmPw(e.target.value)}
              leftIcon={<LockIcon className="w-5 h-5" />}
            />
          </div>

          <div className="mt-6">
            <EnteButton
              type="submit"
              variant="primary"
              fullWidth
              disabled={isPending}
            >
              {isPending ? "Saving..." : "Seri, Save Pannidu"}
            </EnteButton>
          </div>
        </form>
      )}

      {/* 3. FORGOT PASSWORD */}
      {activeModal === "forgot-password" && (
        <form onSubmit={handleForgotSubmit} className="flex flex-col py-4">
          <div className="text-center mb-5">
            <h2 className="font-aladin text-[32px] leading-tight text-[#682412]">
              Forgot your password?
            </h2>
            <p className="text-[13px] text-[#3B462E] mt-1">
              No worries! Enter your registered email address and we&rsquo;ll
              send you a password reset link to return to your little universe
            </p>
          </div>

          {errorMsg && (
            <p className="mb-3 text-[13px] font-medium text-[#682412] bg-[#B95023]/10 border border-[#682412] rounded-xl px-3 py-2">
              {errorMsg}
            </p>
          )}

          <EnteInput
            type="email"
            placeholder="Enter your Registered Email Address"
            value={recoveryEmail}
            onChange={(e) => onChangeRecoveryEmail(e.target.value)}
            leftIcon={<MailIcon className="w-5 h-5" />}
          />

          <div className="mt-5">
            <EnteButton
              type="submit"
              variant="primary"
              fullWidth
              disabled={isPending}
            >
              {isPending ? "Sending Link..." : "Send Reset Link"}
            </EnteButton>
          </div>

          <p className="text-center text-[13px] text-[#682412] mt-4">
            Remember your Password?{" "}
            <button
              type="button"
              onClick={() => onOpenModal("change-password")}
              className="font-semibold underline cursor-pointer"
            >
              Back
            </button>
          </p>
        </form>
      )}

      {/* 4. CHECK YOUR EMAIL */}
      {activeModal === "check-email" && (
        <div className="flex flex-col items-center text-center py-4">
          <div className="mb-3 w-12 h-12 rounded-full bg-[#E1A336]/25 border border-[#682412]/30 flex items-center justify-center text-[#682412]">
            <MailIcon className="w-6 h-6" />
          </div>

          <h2 className="font-aladin text-[32px] leading-tight text-[#682412]">
            Check Your Email
          </h2>
          <p className="text-[13px] text-[#3B462E] mt-1.5 leading-5">
            We&rsquo;ve sent a password reset link to{" "}
            <span className="font-semibold text-[#682412] break-all">
              {recoveryEmail.trim() || user.email}
            </span>
            . Open the link in your inbox to create a new password.
          </p>

          {resendMsg && (
            <p className="mt-3 w-full text-[12px] font-medium text-[#3B462E] bg-[#3B462E]/10 border border-[#3B462E]/30 rounded-xl px-3 py-2">
              {resendMsg}
            </p>
          )}

          <div className="mt-5 w-full">
            <EnteButton
              type="button"
              variant="primary"
              fullWidth
              onClick={onClose}
            >
              Done
            </EnteButton>
          </div>

          <p className="text-center text-[13px] text-[#682412] mt-4">
            Didn&rsquo;t receive the email?{" "}
            <button
              type="button"
              disabled={countdown > 0 || isPending}
              onClick={async () => {
                setIsPending(true);
                try {
                  const res = await sendPasswordResetEmail(
                    recoveryEmail.trim() || user.email
                  );
                  if (!res.ok) {
                    setResendMsg(res.error ?? "Unable to resend reset link.");
                    return;
                  }
                  setCountdown(30);
                  setResendMsg("A new password reset link has been sent.");
                } finally {
                  setIsPending(false);
                }
              }}
              className="font-semibold underline disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
            >
              {countdown > 0
                ? `Resend in 00:${String(countdown).padStart(2, "0")}`
                : "Resend link"}
            </button>
          </p>
        </div>
      )}

      {/* 5. CREATE NEW PASSWORD */}
      {activeModal === "reset-password" && (
        <form onSubmit={handleResetPassword} className="flex flex-col py-4">
          <div className="text-center mb-5">
            <h2 className="font-aladin text-[32px] leading-tight text-[#682412]">
              Create New Password
            </h2>
            <p className="text-[13px] text-[#3B462E] mt-1">
              Create and confirm your new password (minimum 12 characters)
            </p>
          </div>

          {errorMsg && (
            <p className="mb-3 text-[13px] font-medium text-[#682412] bg-[#B95023]/10 border border-[#682412] rounded-xl px-3 py-2">
              {errorMsg}
            </p>
          )}

          <div className="flex flex-col gap-3.5">
            <EnteInput
              type="password"
              placeholder="New Password"
              aria-label="New Password"
              enablePasswordToggle
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              leftIcon={<LockIcon className="w-5 h-5" />}
            />
            <EnteInput
              type="password"
              placeholder="Confirm New Password"
              aria-label="Confirm New Password"
              enablePasswordToggle
              value={confirmPw}
              onChange={(e) => setConfirmPw(e.target.value)}
              leftIcon={<LockIcon className="w-5 h-5" />}
            />
          </div>

          <div className="mt-5">
            <EnteButton type="submit" variant="primary" fullWidth>
              Update Password
            </EnteButton>
          </div>
        </form>
      )}

      {/* 6. PASSWORD UPDATED */}
      {activeModal === "reset-success" && (
        <div className="flex flex-col items-center text-center py-4">
          <div className="mb-3 w-12 h-12 rounded-full bg-[#3B462E]/15 border border-[#3B462E]/30 flex items-center justify-center text-[#3B462E]">
            <CheckIcon className="w-6 h-6" />
          </div>
          <h2 className="font-aladin text-[32px] leading-tight text-[#682412]">
            Password Updated
          </h2>
          <p className="text-[13px] text-[#3B462E] mt-1.5 max-w-[300px] leading-5">
            Your password has been updated cleanly and your diary stays protected.
          </p>
          <div className="mt-5 w-full">
            <EnteButton
              type="button"
              variant="primary"
              fullWidth
              onClick={() => {
                onClose();
                onToast("Password updated!");
              }}
            >
              Done
            </EnteButton>
          </div>
        </div>
      )}

      {/* 7. ACCOUNT DELETION — STEP 2: IDENTITY VERIFICATION */}
      {activeModal === "delete-verify" && (
        <div className="flex flex-col py-4">
          <div className="text-center mb-5">
            <div className="mx-auto mb-3 w-12 h-12 rounded-full bg-[#FBE9E7] border border-[#682412]/25 flex items-center justify-center text-[#682412]">
              <LockIcon className="w-6 h-6" />
            </div>
            <h2 className="font-aladin text-[32px] leading-tight text-[#682412]">
              Confirm it&rsquo;s you
            </h2>
            <p className="text-[13px] text-[#3B462E] mt-1.5 leading-5">
              For your security, please verify your identity before permanently
              deleting your account.
            </p>
          </div>

          <div className="mb-4 rounded-[16px] border border-[#682412]/25 bg-[#FDF5E2] px-3.5 py-2.5 flex items-center gap-2.5">
            <MailIcon className="w-5 h-5 text-[#682412] shrink-0" />
            <span className="text-[14px] font-medium text-[#682412] truncate">
              {user.email}
            </span>
          </div>

          {errorMsg && (
            <p
              role="alert"
              className="mb-3 text-[13px] font-medium text-[#B42318] bg-[#FBE9E7] border border-[#B42318]/40 rounded-xl px-3 py-2"
            >
              {errorMsg}
            </p>
          )}

          {isGoogleUser ? (
            <div className="flex flex-col gap-3 mt-1">
              <EnteButton
                type="button"
                variant="outline"
                fullWidth
                disabled={isPending}
                className="bg-white"
                onClick={handleVerifyGoogleDelete}
              >
                <GoogleIcon className="w-5 h-5" />
                <span>
                  {isPending ? "Verifying..." : "Continue with Google"}
                </span>
              </EnteButton>

              <EnteButton
                type="button"
                variant="outline"
                fullWidth
                disabled={isPending}
                onClick={onClose}
              >
                Cancel
              </EnteButton>
            </div>
          ) : (
            <form onSubmit={handleVerifyPasswordDelete} className="flex flex-col">
              <EnteInput
                label="Password"
                type="password"
                placeholder="Enter your password"
                aria-label="Password"
                enablePasswordToggle
                disabled={isPending}
                value={verifyPw}
                onChange={(e) => {
                  setVerifyPw(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                leftIcon={<LockIcon className="w-5 h-5" />}
              />

              <div className="grid grid-cols-2 gap-3 w-full mt-5">
                <EnteButton
                  type="button"
                  variant="outline"
                  disabled={isPending}
                  onClick={onClose}
                >
                  Cancel
                </EnteButton>
                <EnteButton
                  type="submit"
                  variant="primary"
                  disabled={isPending || verifyPw.length === 0}
                >
                  {isPending ? "Verifying..." : "Verify Identity"}
                </EnteButton>
              </div>
            </form>
          )}
        </div>
      )}

      {/* 8. ACCOUNT DELETION — STEP 3: FINAL CONFIRMATION */}
      {activeModal === "delete-confirm" && (
        <div className="flex flex-col items-center text-center py-4">
          <div className="mb-3 w-12 h-12 rounded-full bg-[#FBE9E7] border border-[#B42318]/35 flex items-center justify-center text-[#B42318]">
            <AlertTriangleIcon className="w-6 h-6" />
          </div>
          <h2 className="font-aladin text-[32px] leading-tight text-[#682412]">
            Permanently delete your account?
          </h2>
          <p className="text-[13px] text-[#3B462E] mt-2 max-w-[320px] leading-5">
            This action will permanently delete your account, profile
            information, diary entries, uploaded photos and associated data.
            This action cannot be undone.
          </p>

          {errorMsg && (
            <p
              role="alert"
              className="mt-3 w-full text-[13px] font-medium text-[#B42318] bg-[#FBE9E7] border border-[#B42318]/40 rounded-xl px-3 py-2"
            >
              {errorMsg}
            </p>
          )}

          <div className="grid grid-cols-2 gap-3 w-full mt-6">
            <EnteButton
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={onClose}
            >
              Cancel
            </EnteButton>
            <EnteButton
              type="button"
              variant="danger"
              disabled={isPending}
              onClick={handleConfirmDeleteAccount}
            >
              {isPending ? "Deleting..." : "Delete Account"}
            </EnteButton>
          </div>
        </div>
      )}

      {/* 9. ACCOUNT DELETION — STEP 4: DELETION SUCCESS STATE */}
      {activeModal === "delete-success" && (
        <div className="flex flex-col items-center text-center py-4">
          <div className="mb-3 w-12 h-12 rounded-full bg-[#3B462E]/15 border border-[#3B462E]/30 flex items-center justify-center text-[#3B462E]">
            <CheckIcon className="w-6 h-6" />
          </div>
          <h2 className="font-aladin text-[32px] leading-tight text-[#682412]">
            Account Deleted
          </h2>
          <p className="text-[13px] text-[#3B462E] mt-2 max-w-[310px] leading-5">
            Your account and associated diary data have been permanently
            deleted.
          </p>
          <div className="mt-6 w-full">
            <EnteButton
              type="button"
              variant="primary"
              fullWidth
              onClick={() => {
                onClose();
                router.push("/login");
              }}
            >
              Done
            </EnteButton>
          </div>
        </div>
      )}

      {/* 7. LOGOUT */}
      {activeModal === "logout" && (
        <div className="flex flex-col items-center text-center py-4">
          <h2 className="font-aladin text-[34px] text-[#682412]">Logout</h2>
          <p className="text-[13px] text-[#3B462E] mt-1.5 max-w-[300px] leading-5">
            You are about to log out of your account. You can sign in again
            anytime using your credentials.
          </p>
          <p className="font-aladin text-[24px] text-[#682412] mt-5 leading-snug">
            Are you sure you want to log out of this account?
          </p>
          <div className="grid grid-cols-2 gap-3 w-full mt-6">
            <EnteButton
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={onClose}
            >
              No
            </EnteButton>
            <EnteButton
              type="button"
              variant="primary"
              disabled={isPending}
              onClick={async () => {
                setIsPending(true);
                try {
                  await logout();
                  onClose();
                  router.push("/login");
                } finally {
                  setIsPending(false);
                }
              }}
            >
              {isPending ? "Logging out..." : "Yes, Logout"}
            </EnteButton>
          </div>
        </div>
      )}
    </SingleSpiralNotebook>
  );
}
