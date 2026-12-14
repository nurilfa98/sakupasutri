// Ringkasan satu pinjaman: peminjam, sisa, dan batang kemajuan pengembalian.

import { Money } from "@/components/money";
import { ToneBadge } from "@/components/tone-badge";

export type LoanView = {
  id: string;
  borrowerName: string;
  purpose: string;
  amount: number;
  repaid: number;
  remaining: number;
  dateLabel: string | null;
  dueLabel: string | null;
  overdue: boolean;
};

export function LoanProgress({ loan }: { loan: LoanView }) {
  const paid = loan.remaining === 0;
  const percent = Math.round((loan.repaid / loan.amount) * 100);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-bold break-words">{loan.borrowerName}</p>
          <p className="text-sm text-muted-foreground">{[loan.purpose, loan.dateLabel].filter(Boolean).join(" · ")}</p>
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
      <div className="flex flex-wrap justify-between gap-x-3 text-sm">
        <span className="text-muted-foreground">
          Kembali <Money value={loan.repaid} /> dari <Money value={loan.amount} />
        </span>
        {!paid && (
          <span className="font-bold">
            Sisa <Money value={loan.remaining} />
          </span>
        )}
      </div>
      {!paid && loan.dueLabel && <p className="text-sm text-muted-foreground">Janji dikembalikan {loan.dueLabel}</p>}
    </div>
  );
}
