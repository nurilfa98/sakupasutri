// Mengosongkan form saat halamannya ditinggalkan.
//
// Dengan cacheComponents, Next.js tidak membuang halaman yang ditinggalkan, tetapi
// menyembunyikannya (React <Activity>) beserta isi form dan pesan errornya, lalu
// menampilkannya lagi saat dibuka. Saat disembunyikan, cleanup effect dijalankan;
// di situlah form dikosongkan.
//
//   useOnLeave(() => setSentTo(null))          state tertentu saja
//   const visit = useVisitKey()                seluruh komponen: <Fields key={visit} />
//
// ActionForm dan ActionDialog sudah memakainya.
//
// Referensi: node_modules/next/dist/docs/01-app/02-guides/preserving-ui-state.md

"use client";

import { useLayoutEffect, useRef, useState } from "react";

export function useOnLeave(onLeave: () => void) {
  const callback = useRef(onLeave);
  useLayoutEffect(() => {
    callback.current = onLeave;
  });
  useLayoutEffect(() => () => callback.current(), []);
}

// Key yang berganti setiap kali halaman ditinggalkan. Dipasang pada komponen yang
// memegang state form, sehingga komponen itu dibuat ulang dari awal.
export function useVisitKey() {
  const [visit, setVisit] = useState(0);
  useOnLeave(() => setVisit((current) => current + 1));
  return visit;
}
