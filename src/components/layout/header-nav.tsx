// Menu di tengah header desktop (layar md ke atas). Menu aktif berbentuk pil
// berwarna sama dengan pita header. Ikonnya tampil mulai layar lg; di tablet
// tempatnya hanya cukup untuk teks. Di HP menu yang sama tampil di bottom-nav.tsx.

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { isActivePath, NAV_ITEMS, type NavKind } from "./nav-config";

export function HeaderNav({ kind }: { kind: NavKind }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Menu utama" className="flex items-center gap-1">
      {NAV_ITEMS[kind].map((item) => {
        const active = isActivePath(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-10 items-center gap-1.5 rounded-full px-3 text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring lg:px-3.5",
              active
                ? "bg-hero font-bold text-hero-foreground"
                : "font-medium text-muted-foreground hover:bg-brand-soft hover:text-brand-soft-foreground",
            )}
          >
            <item.icon className="hidden size-4 lg:block" />
            {item.title}
          </Link>
        );
      })}
    </nav>
  );
}
