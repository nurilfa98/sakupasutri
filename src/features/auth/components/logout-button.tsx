// Tombol Keluar di halaman Akun. Selebar halaman dengan warna merah lembut (pola umum
// aplikasi HP untuk keluar akun), jadi jelas berbeda dari menu di atasnya tetapi tidak
// sekeras tombol merah penuh.

"use client";

import { LogOutIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLogout } from "../hooks/use-logout";

export function LogoutButton() {
  const { isPending, logout } = useLogout();
  return (
    <Button variant="destructive" size="lg" className="w-full" disabled={isPending} onClick={logout}>
      <LogOutIcon />
      {isPending ? "Keluar..." : "Keluar dari akun"}
    </Button>
  );
}
