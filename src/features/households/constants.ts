// Konstanta Ruang Keluarga yang dipakai server & browser (tanpa import server).

export const SPOUSES = ["HUSBAND", "WIFE"] as const;
export type Spouse = (typeof SPOUSES)[number];

export const SPOUSE_LABELS: Record<Spouse, string> = { HUSBAND: "Suami", WIFE: "Istri" };

export type MemberRole = "OWNER" | "MEMBER";
export const MEMBER_ROLE_LABELS: Record<MemberRole, string> = { OWNER: "Pemilik", MEMBER: "Anggota" };

export function otherSpouse(spouse: Spouse): Spouse {
  return spouse === "HUSBAND" ? "WIFE" : "HUSBAND";
}
