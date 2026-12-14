// Pilihan tema, dipakai dropdown di navbar (theme-toggle.tsx) dan dialog di
// halaman Akun (theme-menu-item.tsx).

import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react";

export const THEMES = [
  { value: "light", label: "Terang", icon: SunIcon },
  { value: "dark", label: "Gelap", icon: MoonIcon },
  { value: "system", label: "Sistem", icon: MonitorIcon },
] as const;
