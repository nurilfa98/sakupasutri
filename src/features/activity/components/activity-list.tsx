// Daftar riwayat perubahan: siapa, melakukan apa, kapan, dan nilai lama → baru.

import type { ActivityItem } from "../queries";

export function ActivityList({ items }: { items: ActivityItem[] }) {
  if (items.length === 0) return <p className="text-sm text-muted-foreground">Belum ada riwayat.</p>;
  return (
    <ol className="divide-y rounded-2xl border bg-card">
      {items.map((item) => (
        <li key={item.id} className="flex flex-col gap-1.5 p-4">
          <p className="text-sm">
            <strong>{item.actorName}</strong> {item.sentence}
            {item.subject !== item.actorName && (
              <>
                : <strong>{item.subject}</strong>
              </>
            )}
          </p>
          {item.changes.length > 0 && (
            <dl className="flex flex-col gap-0.5 text-xs">
              {item.changes.map((change) => (
                <div key={change.label} className="flex flex-wrap gap-x-1.5">
                  <dt className="text-muted-foreground">{change.label}:</dt>
                  <dd className="min-w-0 break-words">
                    {change.before !== null && change.after !== null ? (
                      <>
                        <span className="text-muted-foreground line-through">{change.before}</span> menjadi{" "}
                        <span className="font-semibold">{change.after}</span>
                      </>
                    ) : (
                      <span className="font-semibold">{change.after ?? change.before}</span>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          )}
          <p className="text-xs text-muted-foreground">{item.timeLabel}</p>
        </li>
      ))}
    </ol>
  );
}
