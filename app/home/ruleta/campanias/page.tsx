"use client";

import { useState, useEffect, useCallback } from "react";
import { Gift, Plus, Pencil, Trash2, Copy, ExternalLink, Share2, Check } from "lucide-react";
import PageHeader from "@/components/shared/PageHeader";
import DataTable, { Column } from "@/components/shared/DataTable";
import StatusBadge from "@/components/shared/StatusBadge";
import Modal from "@/components/shared/Modal";
import { RULETA_BASE_URL, WHEEL_STATUSES, slugify } from "@/lib/wheel/shared";

interface Premio {
  id?: string; label: string; color: string; weight: number | string; stock: number | string | null;
  awarded?: number; isWinning: boolean; active: boolean;
}
interface Campania {
  id: string; name: string; slug: string; description?: string | null; terms?: string | null; status: string;
  startsAt?: string | null; endsAt?: string | null; prizes: Premio[]; _count: { spins: number };
}

const COLORES = ["#F26A1B", "#1B63D6", "#0C8A91", "#6A32D4", "#E0A100", "#D93636", "#0B3A9E", "#2E9E5B"];
const PREMIO_VACIO = (i: number): Premio => ({ label: "", color: COLORES[i % COLORES.length], weight: 10, stock: "", isWinning: true, active: true });
const FORM_VACIO: Partial<Campania> = {
  status: "Activa",
  prizes: [PREMIO_VACIO(0), PREMIO_VACIO(1), { label: "Sigue participando", color: "#8A94AB", weight: 40, stock: "", isWinning: false, active: true }],
};

const linkDe = (slug: string) => `${RULETA_BASE_URL}/${slug}`;
/** Fecha guardada → "AAAA-MM-DD" en hora de Lima, para el input type="date". */
const aFecha = (d?: string | null) => (d ? new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" }).format(new Date(d)) : "");

export default function CampaniasRuletaPage() {
  const [items, setItems] = useState<Campania[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Campania | null>(null);
  const [form, setForm] = useState<Partial<Campania>>(FORM_VACIO);
  const [slugTocado, setSlugTocado] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [copiado, setCopiado] = useState<string | null>(null);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/wheel/campaigns", { cache: "no-store" });
    setItems(await res.json());
    setLoading(false);
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const filtered = items.filter((c) => c.name.toLowerCase().includes(search.toLowerCase()));
  const premios = form.prizes ?? [];
  const pesoTotal = premios.filter((p) => p.active && Number(p.weight) > 0).reduce((s, p) => s + Number(p.weight), 0);

  const set = (key: keyof Campania, value: unknown) => setForm((f) => ({ ...f, [key]: value }));
  const setPremio = (i: number, key: keyof Premio, value: unknown) =>
    setForm((f) => ({ ...f, prizes: (f.prizes ?? []).map((p, j) => (j === i ? { ...p, [key]: value } : p)) }));

  function abrirNueva() {
    setEditing(null); setForm(FORM_VACIO); setSlugTocado(false); setError(""); setModalOpen(true);
  }

  function abrirEdicion(c: Campania) {
    setEditing(c);
    setForm({ ...c, startsAt: aFecha(c.startsAt), endsAt: aFecha(c.endsAt), prizes: c.prizes.map((p) => ({ ...p, stock: p.stock ?? "" })) });
    setSlugTocado(true); setError(""); setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault(); setSaving(true); setError("");
    const payload = { ...form, prizes: premios.map((p) => ({ ...p, weight: Number(p.weight), stock: p.stock === "" ? null : p.stock })) };
    const res = await fetch(editing ? `/api/wheel/campaigns/${editing.id}` : "/api/wheel/campaigns", {
      method: editing ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setSaving(false);
    if (!res.ok) { setError((await res.json()).error ?? "No se pudo guardar."); return; }
    setModalOpen(false); fetchAll();
  }

  async function copiar(slug: string) {
    await navigator.clipboard.writeText(linkDe(slug));
    setCopiado(slug); setTimeout(() => setCopiado(null), 1800);
  }

  function compartirWhatsApp(c: Campania) {
    const texto = `🎁 ¡Participa en la ruleta de premios de E-Fiber! Gira y gana: ${linkDe(c.slug)}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, "_blank", "noopener,noreferrer");
  }

  const columns: Column<Campania>[] = [
    { key: "name", header: "Campaña", render: (row) => (
      <div><p className="font-semibold text-gray-800 dark:text-slate-100">{row.name}</p>
        <p className="text-xs text-gray-400">{row.prizes.filter((p) => p.active).length} premios activos</p></div>
    )},
    { key: "link", header: "Link para compartir", render: (row) => (
      <div className="flex items-center gap-2">
        <code className="text-xs text-blue-600 dark:text-blue-400 truncate max-w-[220px]">{linkDe(row.slug).replace(/^https?:\/\//, "")}</code>
        <button className="btn-edit" title="Copiar link" onClick={() => copiar(row.slug)}>{copiado === row.slug ? <Check size={14} /> : <Copy size={14} />}</button>
        <a className="btn-edit" title="Abrir ruleta" href={linkDe(row.slug)} target="_blank" rel="noopener noreferrer"><ExternalLink size={14} /></a>
        <button className="btn-edit" title="Compartir por WhatsApp" onClick={() => compartirWhatsApp(row)}><Share2 size={14} /></button>
      </div>
    )},
    { key: "spins", header: "Participantes", render: (row) => (
      <a href={`/home/ruleta/resultados?campaignId=${row.id}`} className="font-semibold text-orange-500 hover:underline">{row._count.spins}</a>
    )},
    { key: "status", header: "Estado", render: (row) => <StatusBadge status={row.status} /> },
    { key: "acciones", header: "", render: (row) => (
      <div className="flex gap-2">
        <button className="btn-edit" onClick={() => abrirEdicion(row)}><Pencil size={14} /></button>
        <button className="btn-delete" onClick={async () => {
          if (!confirm(`¿Eliminar la campaña "${row.name}"?`)) return;
          const res = await fetch(`/api/wheel/campaigns/${row.id}`, { method: "DELETE" });
          if (!res.ok) alert((await res.json()).error); else fetchAll();
        }}><Trash2 size={14} /></button>
      </div>
    )},
  ];

  return (
    <>
      <PageHeader icon={Gift} title="Ruleta de premios" description="Crea campañas, define premios y comparte el link de la ruleta."
        action={<button className="btn-primary" onClick={abrirNueva}><Plus size={16} /> Nueva Campaña</button>}
      />
      <DataTable columns={columns} data={filtered} loading={loading} searchPlaceholder="Buscar campaña..." onSearch={setSearch} searchValue={search} />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Modificar Campaña" : "Nueva Campaña"}
        subtitle="Cada persona gira una sola vez por DNI.">
        <form onSubmit={handleSave} className="space-y-4">
          <p className="form-section-title">Campaña</p>
          <div className="relative"><label className="form-label">Nombre</label>
            <input className="form-input" value={form.name ?? ""} required placeholder="Ruleta navideña 2026"
              onChange={(e) => { set("name", e.target.value); if (!slugTocado) set("slug", slugify(e.target.value)); }} />
          </div>
          <div className="relative"><label className="form-label">Enlace</label>
            <input className="form-input" value={form.slug ?? ""} required placeholder="ruleta-navidad"
              onChange={(e) => { setSlugTocado(true); set("slug", slugify(e.target.value)); }} />
            <p className="text-xs text-gray-400 mt-1 break-all">{linkDe(form.slug || "…")}</p>
          </div>
          <div className="relative"><label className="form-label">Mensaje para participantes</label>
            <textarea className="form-input min-h-[60px] resize-none" value={form.description ?? ""} placeholder="¡Gira la ruleta y gana premios por ser parte de E-Fiber!"
              onChange={(e) => set("description", e.target.value)} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="relative"><label className="form-label">Estado</label>
              <select className="form-select" value={form.status ?? "Activa"} onChange={(e) => set("status", e.target.value)}>
                {WHEEL_STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div className="relative"><label className="form-label">Desde</label>
              <input type="date" className="form-input" value={form.startsAt ?? ""} onChange={(e) => set("startsAt", e.target.value)} />
            </div>
            <div className="relative"><label className="form-label">Hasta</label>
              <input type="date" className="form-input" value={form.endsAt ?? ""} onChange={(e) => set("endsAt", e.target.value)} />
            </div>
          </div>
          <div className="relative"><label className="form-label">Términos y condiciones</label>
            <textarea className="form-input min-h-[60px] resize-none" value={form.terms ?? ""} placeholder="Válido para clientes en zonas de cobertura. Un giro por DNI. Premios no canjeables por dinero."
              onChange={(e) => set("terms", e.target.value)} />
          </div>

          <div className="flex items-center justify-between">
            <p className="form-section-title mb-0">Premios</p>
            <button type="button" className="btn-secondary text-xs" disabled={premios.length >= 12}
              onClick={() => set("prizes", [...premios, PREMIO_VACIO(premios.length)])}><Plus size={14} /> Agregar</button>
          </div>
          <p className="text-xs text-gray-400 -mt-2">
            La probabilidad sale del peso de cada premio frente a la suma de todos. Deja el stock vacío para premios ilimitados.
          </p>

          {premios.map((p, i) => {
            const pct = p.active && pesoTotal > 0 ? (Number(p.weight) / pesoTotal) * 100 : 0;
            return (
              <div key={p.id ?? `nuevo-${i}`} className={`rounded-lg border p-3 space-y-2 ${p.active ? "border-gray-200 dark:border-slate-700" : "border-dashed border-gray-300 opacity-60"}`}>
                <div className="flex gap-2 items-center">
                  <input type="color" aria-label="Color" className="h-10 w-10 rounded cursor-pointer border-0 bg-transparent" value={p.color} onChange={(e) => setPremio(i, "color", e.target.value)} />
                  <input className="form-input flex-1" aria-label="Premio" placeholder="Ej. 1 mes gratis" maxLength={60} value={p.label} onChange={(e) => setPremio(i, "label", e.target.value)} />
                  <button type="button" className="btn-delete" aria-label="Quitar premio" onClick={() => set("prizes", premios.filter((_, j) => j !== i))}><Trash2 size={14} /></button>
                </div>
                <div className="grid grid-cols-3 gap-2 items-center text-sm">
                  <label className="flex flex-col text-xs text-gray-500">Peso
                    <input type="number" min={0} className="form-input mt-1" value={p.weight} onChange={(e) => setPremio(i, "weight", e.target.value)} />
                  </label>
                  <label className="flex flex-col text-xs text-gray-500">Stock {p.awarded ? `(entregados ${p.awarded})` : ""}
                    <input type="number" min={0} className="form-input mt-1" placeholder="∞" value={p.stock ?? ""} onChange={(e) => setPremio(i, "stock", e.target.value)} />
                  </label>
                  <div className="text-xs text-gray-500">
                    Probabilidad<p className="text-lg font-bold text-orange-500">{pct.toFixed(1)}%</p>
                  </div>
                </div>
                <div className="flex gap-4 text-xs text-gray-600 dark:text-slate-300">
                  <label className="flex items-center gap-1"><input type="checkbox" checked={p.isWinning} onChange={(e) => setPremio(i, "isWinning", e.target.checked)} /> Es premio (no "sigue participando")</label>
                  <label className="flex items-center gap-1"><input type="checkbox" checked={p.active} onChange={(e) => setPremio(i, "active", e.target.checked)} /> Activo</label>
                </div>
              </div>
            );
          })}

          {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg p-3">{error}</p>}
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary flex-1 justify-center">Cancelar</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1 justify-center">{saving ? "Guardando..." : "Guardar"}</button>
          </div>
        </form>
      </Modal>
    </>
  );
}
