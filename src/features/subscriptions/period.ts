// Aturan masa aktif Ruang Keluarga. Murni hitungan tanggal kalender ("2026-12-01"),
// tanpa database, sehingga bisa dipakai access.ts, action, dan halaman.
//
//   masa aktif sampai = yang paling akhir dari: masa coba, langganan terakhir
//
// Setelah lewat, Ruang Keluarga hanya bisa dilihat dan diunduh. Satu langganan
// berlaku untuk suami dan istri; keluarga besar yang memantau tidak membayar.

export const TRIAL_DAYS = 60;
// Pengingat mulai tampil di semua halaman saat sisa harinya tinggal sekian.
export const REMINDER_DAYS = 14;

const DAY_MS = 24 * 60 * 60 * 1000;
const toTime = (date: string) => Date.parse(`${date}T00:00:00Z`);
const toDate = (time: number) => new Date(time).toISOString().slice(0, 10);

export const addDays = (date: string, days: number) => toDate(toTime(date) + days * DAY_MS);

// 1 Jan 2027 → 31 Des 2027. 29 Feb → 28 Feb tahun berikutnya.
export function oneYearFrom(startsOn: string) {
  const start = new Date(toTime(startsOn));
  return toDate(Date.UTC(start.getUTCFullYear() + 1, start.getUTCMonth(), start.getUTCDate()) - DAY_MS);
}

export type Plan = {
  kind: "TRIAL" | "SUBSCRIBED";
  endsOn: string; // hari terakhir yang masih aktif
  daysLeft: number; // 0 = hari ini hari terakhir; minus = sudah habis
  isReadOnly: boolean;
};

export function planOf(trialEndsOn: string, subscribedUntil: string | null, today: string): Plan {
  const isSubscribed = subscribedUntil !== null && subscribedUntil > trialEndsOn;
  const endsOn = isSubscribed ? subscribedUntil : trialEndsOn;
  const daysLeft = Math.round((toTime(endsOn) - toTime(today)) / DAY_MS);
  return { kind: isSubscribed ? "SUBSCRIBED" : "TRIAL", endsOn, daysLeft, isReadOnly: daysLeft < 0 };
}

// Perpanjangan menyambung dari hari terakhir yang masih aktif, jadi membayar lebih
// awal tidak merugikan. Yang sudah habis dimulai dari hari ini.
export function nextYear(endsOn: string, today: string) {
  const startsOn = endsOn >= today ? addDays(endsOn, 1) : today;
  return { startsOn, endsOn: oneYearFrom(startsOn) };
}
