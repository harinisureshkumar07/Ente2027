import React from "react";

type ButtonVariant =
  | "primary"
  | "blush"
  | "outline"
  | "burnt"
  | "olive"
  | "danger";

interface EnteButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  fullWidth?: boolean;
  size?: "md" | "lg";
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-[#682412] text-white border border-[#682412] hover:bg-[#541C0D] active:translate-y-[0.5px]",
  blush:
    "bg-[#FBE9E7] text-[#682412] border border-[#682412] hover:bg-[#F7DCD9]",
  outline:
    "bg-[#FDF5E2] text-[#682412] border border-[#682412] hover:bg-white",
  burnt:
    "bg-[#B95023] text-white border border-[#B95023] hover:bg-[#9E421B]",
  olive:
    "bg-[#3B462E] text-white border border-[#3B462E] hover:bg-[#2E3823]",
  danger:
    "bg-[#B42318] text-white border border-[#8E1B12] hover:bg-[#961D13] active:translate-y-[0.5px]",
};

export function EnteButton({
  variant = "primary",
  fullWidth = false,
  size = "lg",
  className = "",
  children,
  ...props
}: EnteButtonProps) {
  const heightClass = size === "md" ? "h-10 px-5 text-[14px]" : "h-11 px-6 text-[16px]";
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B95023] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FDF5E2] ${heightClass} ${VARIANT_CLASSES[variant]} ${fullWidth ? "w-full" : ""} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
