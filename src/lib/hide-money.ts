// Pilihan "sembunyikan nominal" (components/money.tsx). Dipisah dari komponennya
// karena dibaca juga oleh app/layout.tsx (Server Component).

export const HIDE_MONEY_KEY = "hide-money";

// Dijalankan browser SEBELUM halaman digambar, agar angka tidak sempat terlihat.
export const HIDE_MONEY_SCRIPT = `try{if(localStorage.getItem("${HIDE_MONEY_KEY}")==="1")document.documentElement.setAttribute("data-hide-money","")}catch(e){}`;
