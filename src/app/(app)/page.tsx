// Halaman / (Beranda). Isinya tergantung siapa yang masuk:
// - suami/istri      : ringkasan kekayaan bersih berdua
// - keluarga besar   : langsung ke dana titipan yang dipantaunya
// - akun baru        : membuat Ruang Keluarga
// - admin platform   : yang perlu ditindaklanjuti dan jumlah pengguna

import { ChevronRightIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { MenuItem, MenuList } from "@/components/menu-list";
import { Money } from "@/components/money";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DashboardSkeleton } from "@/components/page-skeletons";
import { AdminHome } from "@/features/admin/components/admin-home";
import { canManageAsset, manageableOwnerships, OWNERSHIP_LABELS, OWNERSHIPS } from "@/features/assets/constants";
import { RemindSpouseButton } from "@/features/balances/components/remind-spouse-button";
import { listAssets } from "@/features/assets/queries";
import { Delta } from "@/features/balances/components/delta";
import { listPeriodSummaries } from "@/features/balances/queries";
import { NetWorthCard } from "@/features/dashboard/components/net-worth-card";
import { SetupSteps } from "@/features/dashboard/components/setup-steps";
import { TrendChart } from "@/features/dashboard/components/trend-chart";
import { summarizeFunds } from "@/features/funds/ledger";
import { listFunds } from "@/features/funds/queries";
import { getHouseholdOf, listWatchedFunds, type Household } from "@/features/households/access";
import { CreateHouseholdForm } from "@/features/households/components/household-forms";
import { listHouseholdMembers } from "@/features/households/queries";
import { verifySession } from "@/lib/auth/dal";
import { can } from "@/lib/auth/permissions";
import { zonedDateString } from "@/lib/dates";
import { addMonths, formatPeriod, periodMonth } from "@/lib/periods";

export const metadata: Metadata = {
  title: "Beranda",
};

export default function HomePage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <HomeContent />
    </Suspense>
  );
}

async function HomeContent() {
  const user = await verifySession();
  if (!can(user, "finance:use")) return <AdminHome />;
  const household = await getHouseholdOf(user);
  if (household) return <HouseholdHome household={household} />;

  const watched = await listWatchedFunds(user);
  if (watched.length === 1) redirect(`/shared/${watched[0].id}`);
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-3">
      <PageHeader title={`Halo, ${user.fullName.split(" ")[0]}`} />
      {watched.length > 0 ? (
        <MenuList title="Dana titipan yang Anda pantau">
          {watched.map((fund) => (
            <MenuItem key={fund.id} href={`/shared/${fund.id}`} icon={ChevronRightIcon} title={fund.name} />
          ))}
        </MenuList>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Buat Ruang Keluarga</CardTitle>
            <CardDescription>
              Tempat Anda dan pasangan mencatat aset bersama. Pasangan diundang setelah ini. Sudah menerima undangan?
              Buka saja tautannya, tidak perlu membuat yang baru.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CreateHouseholdForm />
          </CardContent>
        </Card>
      )}
    </div>
  );
}

async function HouseholdHome({ household }: { household: Household }) {
  const [assets, periods, funds, members] = await Promise.all([
    listAssets(household.id),
    listPeriodSummaries(household.id),
    listFunds(household.id),
    listHouseholdMembers(household.id),
  ]);
  const summaries = await summarizeFunds(funds.map((fund) => fund.id));
  const latest = periods.at(-1);
  const previous = periods.at(-2);
  // Grafik Perkembangan: bulan-bulan pada tahun catatan terakhir (tahun berjalan). Di awal
  // tahun baru, bulan sebelumnya ikut diambil supaya garisnya punya dua titik.
  const trendYear = latest?.period.slice(0, 4);
  const inYear = periods.filter(({ period }) => period.startsWith(trendYear ?? ""));
  const trendPeriods = inYear.length < 2 ? periods.slice(-2) : inYear;

  const thisMonth = zonedDateString(new Date()).slice(0, 7);
  // Bulan catatan terakhir sudah lewat: ada bulan yang belum dicatat sama sekali, dari bulan
  // sesudah catatan terakhir sampai bulan ini. Yang ditunjuk bulan tertinggal paling lama.
  const behind: string[] = [];
  if (latest) {
    for (let next = addMonths(latest.period, 1); periodMonth(next) <= thisMonth; next = addMonths(next, 1)) {
      behind.push(next);
    }
  }
  const isStale = behind.length > 0;
  // Bulan yang dibuka tombolnya: yang tertinggal paling lama, atau bulan catatan terakhir
  // yang belum lengkap (bisa bulan lalu, bukan bulan ini).
  const recordMonth = periodMonth(isStale ? behind[0] : (latest?.period ?? `${thisMonth}-01`));
  const recordedIds = new Set(isStale ? [] : latest?.accounts.map((account) => account.accountId));
  const missing = assets.filter((asset) => asset.isActive && !recordedIds.has(asset.id));
  const partner = household.spouse === "HUSBAND" ? "WIFE" : "HUSBAND";
  // Yang bisa dilengkapi orang ini: asetnya sendiri dan aset bersama. Aset pasangan hanya
  // bisa dicatat pasangannya, jadi untuk itu tersedia pengingat.
  const mine = missing.filter((asset) => canManageAsset(household.spouse, asset.ownership));
  const partnerMissing = missing.some((asset) => asset.ownership === partner);
  const mineBy = manageableOwnerships(household.spouse)
    .map((owner) => ({ owner, count: mine.filter((asset) => asset.ownership === owner).length }))
    .filter(({ count }) => count > 0);

  return (
    <>
      <PageHeader title={household.name} description={latest ? formatPeriod(latest.period) : "Selamat datang"} />

      {latest ? (
        <div className="grid items-start gap-3 lg:grid-cols-[3fr_2fr]">
          <div className="flex min-w-0 flex-col gap-3">
            <NetWorthCard latest={latest} previous={previous} />
            {mine.length > 0 && (
              <Reminder
                title={
                  isStale
                    ? `Saldo ${formatPeriod(behind[0])} belum dicatat${behind.length > 1 ? ` (+${behind.length - 1} bulan lain)` : ""}`
                    : `Aset belum dicatat: ${mineBy.map(({ owner, count }) => `${OWNERSHIP_LABELS[owner]} ${count}`).join(" · ")}`
                }
                action={
                  <Button
                    variant="outline"
                    nativeButton={false}
                    render={<Link href={`/balances?month=${recordMonth}`} />}
                  >
                    {isStale ? "Catat saldo" : "Lengkapi"}
                  </Button>
                }
              />
            )}
            {partnerMissing && (
              <Reminder
                title={`${OWNERSHIP_LABELS[partner]} belum melakukan pencatatan aset`}
                action={<RemindSpouseButton spouseLabel={OWNERSHIP_LABELS[partner]} />}
              />
            )}
            <div className="grid grid-cols-2 gap-3 sm:flex sm:*:flex-1">
              {OWNERSHIPS.filter((owner) => latest.accounts.some((account) => account.ownership === owner)).map(
                (owner) => (
                  <div key={owner} className="rounded-2xl border bg-card p-4">
                    <p className="text-sm text-muted-foreground">{OWNERSHIP_LABELS[owner]}</p>
                    <Money value={latest.byOwnership[owner]} className="text-lg font-extrabold" />
                    {previous && (
                      <p>
                        <Delta value={latest.byOwnership[owner] - previous.byOwnership[owner]} />
                      </p>
                    )}
                  </div>
                ),
              )}
            </div>
          </div>

          <div className="flex min-w-0 flex-col gap-3">
            {periods.length > 1 && (
              <Card>
                <CardHeader>
                  <CardTitle>Perkembangan</CardTitle>
                  <CardDescription>Kekayaan bersih berdua per bulan{trendYear && `, ${trendYear}`}</CardDescription>
                </CardHeader>
                <CardContent>
                  <TrendChart points={trendPeriods.map(({ period, net }) => ({ period, net }))} />
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold text-brand-soft-foreground">
                    <Link href="/assets" className="hover:underline">
                      Lihat rincian per aset
                    </Link>
                    <Link href="/assets/report" className="hover:underline">
                      Perkembangan per tahun
                    </Link>
                  </div>
                </CardContent>
              </Card>
            )}
            {funds.map((fund) => (
              <Link
                key={fund.id}
                href={`/funds/${fund.id}`}
                className="flex items-center justify-between gap-3 rounded-2xl bg-trust-soft p-4 text-trust-soft-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm">{fund.name}, sisa sekarang</span>
                  <Money value={summaries.get(fund.id)!.held} className="text-lg font-extrabold" />
                </span>
                <ChevronRightIcon className="size-5 shrink-0" />
              </Link>
            ))}
          </div>
        </div>
      ) : (
        <SetupSteps hasAssets={assets.length > 0} hasSpouse={members.length > 1} hasFund={funds.length > 0} />
      )}
    </>
  );
}

function Reminder({ title, action }: { title: string; action: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border bg-card p-4">
      <p className="min-w-0 text-sm font-semibold">{title}</p>
      {action}
    </div>
  );
}
