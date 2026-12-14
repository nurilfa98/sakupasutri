// Badge status pengguna, dipakai daftar dan detail pengguna.

import { ToneBadge } from "@/components/tone-badge";
import { USER_STATUS_LABELS, type UserStatus } from "../constants";
import type { UserListItem } from "../queries";

// Urutan cek sama dengan filter status (queries.ts → statusCondition).
export function userStatus(user: Pick<UserListItem, "isActive" | "emailVerifiedAt">): UserStatus {
  if (!user.isActive) return "INACTIVE";
  return user.emailVerifiedAt ? "ACTIVE" : "UNVERIFIED";
}

const TONES = { ACTIVE: "success", UNVERIFIED: "warning", INACTIVE: "pending" } as const;

export function StatusBadge({ status }: { status: UserStatus }) {
  return <ToneBadge tone={TONES[status]}>{USER_STATUS_LABELS[status]}</ToneBadge>;
}
