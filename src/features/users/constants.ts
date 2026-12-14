// Konstanta fitur pengguna yang dipakai server & browser (tanpa import server).

// Status akun di daftar pengguna (filter & badge). Nonaktif menang atas "belum
// pernah masuk".
export const USER_STATUS = ["ACTIVE", "UNVERIFIED", "INACTIVE"] as const;

export type UserStatus = (typeof USER_STATUS)[number];

export const USER_STATUS_LABELS: Record<UserStatus, string> = {
  ACTIVE: "Aktif",
  UNVERIFIED: "Belum pernah masuk",
  INACTIVE: "Nonaktif",
};
