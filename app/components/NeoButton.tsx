import type { ButtonHTMLAttributes, ReactNode } from "react";

type NeoButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: "pink" | "yellow" | "blue" | "green" | "white" | "ink";
  icon?: ReactNode;
  compact?: boolean;
};

export function NeoButton({
  tone = "pink",
  icon,
  compact = false,
  className = "",
  children,
  ...props
}: NeoButtonProps) {
  return (
    <button
      className={`neo-button neo-button--${tone} ${compact ? "neo-button--compact" : ""} ${className}`}
      {...props}
    >
      {icon ? <span aria-hidden="true">{icon}</span> : null}
      <span>{children}</span>
    </button>
  );
}
