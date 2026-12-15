import { Caveat, Fraunces, Plus_Jakarta_Sans } from "next/font/google";

// Font merek, dipakai landing, login, dan dashboard: Fraunces (judul), Plus Jakarta Sans (isi,
// buatan desainer Indonesia), Caveat (caption tulisan tangan di polaroid landing).
export const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  axes: ["SOFT", "opsz"],
  style: ["normal", "italic"],
});

export const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
});

export const caveat = Caveat({
  subsets: ["latin"],
  variable: "--font-caveat",
});
