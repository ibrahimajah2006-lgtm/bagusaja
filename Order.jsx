import { useState } from "react";
import { Send, Minus, Plus } from "lucide-react";
import { WA_NUMBER, MIN_ORDER, SIZES, SERIES, XXL_EXTRA, label, rupiah, DISPLAY } from "./config";

/* ---------- Order tim ---------- */
export default function Order({ active, setActive }) {
  const [qty, setQty] = useState({ S: 0, M: 0, L: 0, XL: 0, XXL: 0 });
  const [form, setForm] = useState({ team: "", name: "", note: "" });
  const total = SIZES.reduce((n, s) => n + qty[s], 0);
  const subtotal = total * active.price + qty.XXL * XXL_EXTRA;
  const rate = total >= 24 ? 0.1 : total >= 12 ? 0.05 : 0;
  const grand = subtotal - Math.round(subtotal * rate);
  const ready = total >= MIN_ORDER && form.team.trim() && form.name.trim();
  const change = (s, v) => setQty((q) => ({ ...q, [s]: Math.max(0, Math.min(999, Math.floor(v) || 0)) }));
  const field = "w-full rounded-xl border border-slate-700 bg-[#090D16] p-3 text-white";
  const send = () => {
    const msg = [
      "Halo BAGUS, saya ingin pesan jersey tim.",
      `Desain: ${label(active)}`, `Tim: ${form.team}`, `Pemesan: ${form.name}`,
      `Ukuran: ${SIZES.filter((s) => qty[s]).map((s) => `${s}=${qty[s]}`).join(", ")}`,
      `Total: ${total} pcs`, `Estimasi: ${rupiah(grand)}`, `Catatan: ${form.note || "-"}`,
    ].join("\n");
    window.open(`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
  };
  return (
    <section className="bg-[#0F172A] px-4 py-20 text-white">
      <div className="mx-auto max-w-3xl space-y-4">
        <h2 style={{ fontFamily: DISPLAY }} className="text-6xl font-black italic uppercase">Pesan untuk tim</h2>
        <p className="text-slate-300">Minimal {MIN_ORDER} pcs. Diskon 5% mulai 12 pcs, 10% mulai 24 pcs. XXL tambah {rupiah(XXL_EXTRA)}.</p>
        <select aria-label="Seri desain" className={field} value={active.id} onChange={(e) => setActive(SERIES[e.target.value - 1])}>
          {SERIES.map((s) => <option key={s.id} value={s.id}>{label(s)}</option>)}
        </select>
        <div className="grid gap-4 sm:grid-cols-2">
          <input className={field} placeholder="Nama tim" value={form.team} onChange={(e) => setForm({ ...form, team: e.target.value })} />
          <input className={field} placeholder="Nama pemesan" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {SIZES.map((s) => (
            <div key={s} className="rounded-xl border border-slate-700 p-3 text-center">
              <b className="font-mono">{s}</b>
              <div className="mt-2 flex items-center justify-between">
                <button aria-label={`Kurangi ${s}`} onClick={() => change(s, qty[s] - 1)}><Minus size={16} /></button>
                <input aria-label={`Jumlah ${s}`} inputMode="numeric" value={qty[s]} onChange={(e) => change(s, Number(e.target.value))} className="w-10 bg-transparent text-center text-xl font-bold" />
                <button aria-label={`Tambah ${s}`} onClick={() => change(s, qty[s] + 1)}><Plus size={16} /></button>
              </div>
            </div>
          ))}
        </div>
        <textarea className={field} placeholder="Catatan: daftar nama dan nomor punggung" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
        <div className="rounded-2xl bg-white p-5 text-[#090D16]" aria-live="polite">
          <p className="font-mono text-sm">{total} pcs, subtotal {rupiah(subtotal)}, diskon {rate * 100}%</p>
          <p style={{ fontFamily: DISPLAY }} className="text-5xl font-black italic">{rupiah(grand)}</p>
        </div>
        <button onClick={send} disabled={!ready} className="flex w-full items-center justify-center gap-2 rounded-full bg-[#38BDF8] py-4 font-bold text-[#090D16] disabled:opacity-40">
          <Send size={18} /> Kirim pesanan ke WhatsApp
        </button>
        {!ready && <p className="text-center text-sm text-slate-400">
          {total < MIN_ORDER ? `Tambah ${MIN_ORDER - total} pcs lagi.` : "Isi nama tim dan nama pemesan."}
        </p>}
      </div>
    </section>
  );
}
