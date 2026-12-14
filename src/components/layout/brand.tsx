// Logo + nama aplikasi. Gambar logonya ada di logo-mark.tsx.

import { PRODUCT_NAME } from "@/lib/brand";
import { cn } from "@/lib/utils";
import { LogoMark } from "./logo-mark";

export function Brand({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2", className)}>
      <LogoMark className="size-9" />
      <span className="text-lg font-extrabold tracking-tight">{PRODUCT_NAME}</span>
    </span>
  );
}
