// Semua data yang sering diubah ada di file ini
import { Wind, Ruler, Layers } from "lucide-react";

export const BRAND = { sponsor: "NUSANTARA", playerName: "PRATAMA", playerNumber: "10" };
export const XXL_EXTRA = 15000;

export const WA_NUMBER = "6281234567890"; // GANTI dengan nomor WhatsApp BAGUS (format 62...)
export const MIN_ORDER = 6;
export const SIZES = ["S", "M", "L", "XL", "XXL"];
export const SERIES = [
  { id: 1, name: "Aero Sky", edition: "Home Edition", base: "#38BDF8", alt: "#0284C7", ink: "#FFFFFF", price: 185000, pattern: "stripes" },
  { id: 2, name: "Midnight Stealth", edition: "Away Edition", base: "#0F172A", alt: "#090D16", ink: "#38BDF8", price: 195000, pattern: "chevron" },
  { id: 3, name: "Arctic Pulse", edition: "Third Kit", base: "#FFFFFF", alt: "#BAE6FD", ink: "#0F172A", price: 190000, pattern: "pulse" },
  { id: 4, name: "Electric Cyan", edition: "Pro Training", base: "#06B6D4", alt: "#0F172A", ink: "#FFFFFF", price: 165000, pattern: "speed" },
];
export const label = (s) => `Series 0${s.id} — ${s.name} (${s.edition})`;
export const rupiah = (n) => "Rp" + n.toLocaleString("id-ID");
export const DISPLAY = '"Barlow Condensed", Impact, sans-serif';

export const TECH = [
  { icon: Wind, title: "Aero-Dry Mesh", text: "Rajutan berpori yang melepas panas dan cepat kering.", spec: "Polyester mesh / 135 gsm", bg: "bg-[#38BDF8] text-[#090D16]" },
  { icon: Ruler, title: "Pro-Fit Ergonomic Cut", text: "Pola bahu dan sisi mengikuti gerak lari, lompat, dan putar.", spec: "Athletic fit / S–XXL", bg: "bg-white text-[#090D16]" },
  { icon: Layers, title: "High-Density Sublimation", text: "Warna menyatu ke serat, tidak retak atau mengelupas.", spec: "Full print depan & belakang", bg: "bg-[#0284C7] text-white" },
];
