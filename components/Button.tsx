import type { ButtonHTMLAttributes } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost";
};

export function Button({ className = "", variant = "primary", ...props }: ButtonProps) {
  const variants = {
    primary: "border-black bg-black text-white hover:bg-zinc-800 disabled:bg-zinc-300 disabled:text-zinc-600",
    secondary: "border-zinc-300 bg-white text-black hover:border-zinc-500 disabled:text-zinc-400",
    ghost: "border-transparent bg-transparent text-zinc-700 hover:bg-zinc-100 disabled:text-zinc-400"
  };

  return (
    <button
      className={`inline-flex min-h-11 items-center justify-center rounded-md border px-4 py-2 text-sm font-medium transition ${variants[variant]} ${className}`}
      {...props}
    />
  );
}
