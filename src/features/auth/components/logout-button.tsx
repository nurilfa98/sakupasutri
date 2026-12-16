// Tombol Keluar di halaman Akun.

"use client";

import { LogOutIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLogout } from "../hooks/use-logout";

export function LogoutButton() {
  const { isPending, logout } = useLogout();
  return (
    <Button variant="outline" size="lg" className="text-sm" disabled={isPending} onClick={logout}>
      <LogOutIcon />
      {isPending ? "Keluar..." : "Keluar dari akun"}
    </Button>
  );
}
