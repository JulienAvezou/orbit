import type { TextareaHTMLAttributes } from "react";

export function Textarea({ className = "", ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={`min-h-40 w-full resize-y rounded-md border border-zinc-300 bg-white p-3 text-sm leading-6 outline-none transition placeholder:text-zinc-400 focus:border-zinc-900 ${className}`}
      {...props}
    />
  );
}
