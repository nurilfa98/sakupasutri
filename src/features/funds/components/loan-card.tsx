// Ringkasan satu pinjaman: peminjam, sisa, dan batang kemajuan pengembalian.

import { CalendarClockIcon } from "lucide-react";
import { Money } from "@/components/money";
import { ToneBadge } from "@/components/tone-badge";
import { cn } from "@/lib/utils";

export type LoanView = {
  id: string;
  borrowerName: string;
  purpose: string;
  amount: number;
  repaid: number;
  remaining: number;
  dateLabel: string | null;
  dueLabel: string | null;
  dueInDays: number | null; // negatif = sudah lewat janji
  overdue: boolean;
};

export function LoanProgress({ loan }: { loan: LoanView }) {
  const paid = loan.remaining === 0;
  const percent = Math.round((loan.repaid / loan.amount) * 100);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-bold break-words">{loan.borrowerName}</p>
          <p className="text-xs text-muted-foreground">{[loan.purpose, loan.dateLabel].filter(Boolean).join(" · ")}</p>
        </div>
        <ToneBadge tone={paid ? "success" : loan.overdue ? "danger" : "warning"}>
          {paid ? "Lunas" : loan.overdue ? "Lewat janji" : "Berjalan"}
        </ToneBadge>
      </div>
      <div
        role="progressbar"
        aria-label={`Sudah dikembalikan ${percent}%`}
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-2.5 overflow-hidden rounded-full bg-muted"
      >
        <div className="h-full rounded-full bg-brand" style={{ width: `${percent}%` }} />
      </div>
      <div className="flex flex-wrap justify-between gap-x-3 text-xs">
        <span className="text-muted-foreground">
          Kembali <Money value={loan.repaid} /> dari <Money value={loan.amount} />
        </span>
        {!paid && (
          <span className="text-sm font-bold">
            Sisa <Money value={loan.remaining} />
          </span>
        )}
      </div>
      {!paid && loan.dueLabel && loan.dueInDays !== null && (
        <div className="flex items-center justify-between gap-3 border-t pt-3 text-xs">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <CalendarClockIcon className="size-4 shrink-0" />
            Janji kembali {loan.dueLabel}
          </span>
          <span className={cn("font-semibold whitespace-nowrap", dueTone(loan.dueInDays))}>
            {dueText(loan.dueInDays)}
          </span>
        </div>
      )}
    </div>
  );
}

function dueText(days: number) {
  if (days < 0) return `Lewat ${-days} hari`;
  return days === 0 ? "Hari ini" : `${days} hari lagi`;
}

// Abu-abu bila masih lama, kuning bila tinggal seminggu atau kurang, merah bila lewat.
function dueTone(days: number) {
  if (days < 0) return "text-rose-700 dark:text-rose-300";
  return days <= 7 ? "text-amber-700 dark:text-amber-300" : "text-muted-foreground";
}
