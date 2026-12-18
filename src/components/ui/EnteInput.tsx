"use client";

import React, { useId, useState } from "react";
import { EyeIcon, EyeOffIcon } from "./Icons";

export interface EnteInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> {
  label?: string;
  helperText?: string;
  errorText?: string;
  successText?: string;
  leftIcon?: React.ReactNode;
  enablePasswordToggle?: boolean;
  surfaceVariant?: "cream" | "white";
}

export function EnteInput({
  label,
  helperText,
  errorText,
  successText,
  leftIcon,
  enablePasswordToggle,
  surfaceVariant = "cream",
  type = "text",
  disabled,
  className = "",
  id: providedId,
  ...props
}: EnteInputProps) {
  const autoId = useId();
  const id = providedId ?? autoId;
  const [showPassword, setShowPassword] = useState(false);

  const isPassword = type === "password" || enablePasswordToggle;
  const resolvedType = isPassword ? (showPassword ? "text" : "password") : type;

  const hasError = Boolean(errorText);
  const hasSuccess = !hasError && Boolean(successText);

  const bgClass = disabled
    ? "bg-[#EEE7D7] text-[#6B665C] cursor-not-allowed"
    : surfaceVariant === "white"
      ? "bg-white text-[#682412]"
      : "bg-[#FDF5E2] text-[#682412]";

  const borderClass = hasError
    ? "border-[#682412] ring-1 ring-[#682412]/25"
    : hasSuccess
      ? "border-[#3B462E]"
      : "border-[#682412] focus-within:border-[#B95023] focus-within:ring-2 focus-within:ring-[#B95023]/25 focus-within:bg-white hover:border-[#B95023]";

  return (
    <div className={`w-full flex flex-col gap-2 ${className}`}>
      {label && (
        <label
          htmlFor={id}
          className="text-[14px] leading-5 font-medium text-[#682412]"
        >
          {label}
        </label>
      )}
      <div
        className={`relative flex items-center h-[44px] w-full rounded-[16px] border px-[12px] gap-[16px] transition-all ${bgClass} ${borderClass}`}
      >
        {leftIcon && (
          <span className="shrink-0 flex items-center justify-center text-[#682412] w-6 h-6">
            {leftIcon}
          </span>
        )}
        <input
          id={id}
          type={resolvedType}
          disabled={disabled}
          aria-invalid={hasError || undefined}
          className="w-full h-full bg-transparent text-[16px] font-normal text-[#682412] placeholder:text-[#7A7A7A] focus:outline-none disabled:cursor-not-allowed"
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            tabIndex={-1}
            disabled={disabled}
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="shrink-0 p-1 rounded-full text-[#682412] hover:bg-[#682412]/10 transition-colors cursor-pointer disabled:opacity-40"
          >
            {showPassword ? (
              <EyeIcon className="w-5 h-5" />
            ) : (
              <EyeOffIcon className="w-5 h-5" />
            )}
          </button>
        )}
      </div>
      {(errorText || successText || helperText) && (
        <p
          className={`text-[12px] leading-4 ${
            hasError
              ? "text-[#682412] font-medium"
              : hasSuccess
                ? "text-[#3B462E] font-medium"
                : "text-[#6B665C]"
          }`}
        >
          {errorText || successText || helperText}
        </p>
      )}
    </div>
  );
}

export interface EnteTextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  helperText?: string;
  errorText?: string;
  leftIcon?: React.ReactNode;
}

export function EnteTextarea({
  label,
  helperText,
  errorText,
  leftIcon,
  className = "",
  id: providedId,
  rows = 3,
  ...props
}: EnteTextareaProps) {
  const autoId = useId();
  const id = providedId ?? autoId;
  const hasError = Boolean(errorText);

  return (
    <div className={`w-full flex flex-col gap-2 ${className}`}>
      {label && (
        <label
          htmlFor={id}
          className="text-[14px] leading-5 font-medium text-[#682412]"
        >
          {label}
        </label>
      )}
      <div
        className={`flex items-start w-full rounded-[16px] border border-[#682412] bg-[#FDF5E2] px-[12px] py-2.5 gap-[12px] transition-all focus-within:border-[#B95023] focus-within:ring-2 focus-within:ring-[#B95023]/25 focus-within:bg-white ${
          hasError ? "ring-1 ring-[#682412]/30" : ""
        }`}
      >
        {leftIcon && (
          <span className="shrink-0 mt-0.5 text-[#682412] w-5 h-5">
            {leftIcon}
          </span>
        )}
        <textarea
          id={id}
          rows={rows}
          className="w-full bg-transparent text-[16px] leading-6 text-[#682412] placeholder:text-[#7A7A7A] focus:outline-none resize-y"
          {...props}
        />
      </div>
      {(errorText || helperText) && (
        <p
          className={`text-[12px] leading-4 ${
            hasError ? "text-[#682412] font-medium" : "text-[#6B665C]"
          }`}
        >
          {errorText || helperText}
        </p>
      )}
    </div>
  );
}
