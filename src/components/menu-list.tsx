// Daftar menu berbaris (ikon, judul, keterangan, panah), dipakai halaman Akun.
// <MenuItem> membuka halaman; <MenuButton> menjalankan sesuatu di tempat, misal
// membuka dialog (tampilannya sama).
// Huruf mengikuti daftar di halaman Aset: judul text-sm, keterangan text-xs.

import { ChevronRightIcon, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type RowProps = { icon: LucideIcon; title: string; description?: ReactNode };

const ROW_CLASS =
  "flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left outline-none hover:bg-brand-soft focus-visible:bg-brand-soft";

export function MenuList({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      {title && <h2 className="px-1 font-bold">{title}</h2>}
      <ul className="divide-y overflow-hidden rounded-2xl border bg-card">{children}</ul>
    </section>
  );
}

export function MenuItem({ href, ...row }: RowProps & { href: string }) {
  return (
    <li>
      <Link href={href} className={ROW_CLASS}>
        <RowContent {...row} />
      </Link>
    </li>
  );
}

// Prop lain (onClick, ref, aria-*) diteruskan ke tombolnya, sehingga bisa dipakai
// sebagai `render` pada DialogTrigger.
export function MenuButton({ icon, title, description, ...props }: RowProps & Omit<ComponentProps<"button">, "title">) {
  return (
    <li>
      <button type="button" {...props} className={ROW_CLASS}>
        <RowContent icon={icon} title={title} description={description} />
      </button>
    </li>
  );
}

function RowContent({ icon: Icon, title, description }: RowProps) {
  return (
    <>
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-soft-foreground">
        <Icon className="size-5" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-semibold">{title}</span>
        {description && <span className="truncate text-xs text-muted-foreground">{description}</span>}
      </span>
      <ChevronRightIcon className="size-5 shrink-0 text-muted-foreground" />
    </>
  );
}
