"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Trophy, Download, CheckCircle2, Circle } from "lucide-react";
import PageHeader from "@/components/shared/PageHeader";
import DataTable, { Column } from "@/components/shared/DataTable";

interface Campania { id: string; name: string }
interface Giro {
  id: string; fullName: string; docNumber: string; phone: string; code: string; claimed: boolean; claimedAt?: string | null; createdAt: string;
  prize: { label: string; color: string; isWinning: boolean };
  campaign: { name: string };
  client?: { id: string; firstName: string; lastName: string } | null;
}

const fechaHora = (d: string) =>
  new Intl.DateTimeFormat("es-PE", { dateStyle: "short", timeStyle: "short", timeZone: "America/Lima" }).format(new Date(d));

function exportarCSV(rows: Giro[]) {
  const head = ["Fecha", "Campaña", "Nombre", "DNI", "Celular", "Cliente E-Fiber", "Premio", "Código", "Entregado"];
  const body = rows.map((r) => [
    fechaHora(r.createdAt), r.campaign.name, r.fullName, r.docNumber, r.phone, r.client ? "Sí" : "No",
    r.prize.label, r.code, r.claimed ? "Sí" : "No",
  ]);
  const csv = [head, ...body].map((l) => l.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(";")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: `ruleta-resultados-${new Date().toISOString().slice(0, 10)}.csv` });
  a.click();
  URL.revokeObjectURL(url);
}

export default function ResultadosRuletaPage() {
  return (
    <Suspense>
      <Resultados />
    </Suspense>
  );
}

function Resultados() {
  const params = useSearchParams();
  const [campanias, setCampanias] = useState<Campania[]>([]);
  const [campaignId, setCampaignId] = useState(params.get("campaignId") ?? "");
  const [items, setItems] = useState<Giro[]>([]);
  const [search, setSearch] = useState("");
  const [soloGanadores, setSoloGanadores] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/wheel/campaigns", { cache: "no-store" }).then((r) => r.json()).then(setCampanias);
  }, []);

  const fetchSpins = useCallback(async () => {
    setLoading(true);
    const qs = campaignId ? `?campaignId=${campaignId}` : "";
    const res = await fetch(`/api/wheel/spins${qs}`, { cache: "no-store" });
    setItems(await res.json());
    setLoading(false);
  }, [campaignId]);

  useEffect(() => { fetchSpins(); }, [fetchSpins]);

  const q = search.toLowerCase();
  const filtered = items.filter((g) =>
    (!soloGanadores || g.prize.isWinning) &&
    (!q || `${g.fullName} ${g.docNumber} ${g.phone} ${g.code} ${g.prize.label}`.toLowerCase().includes(q)),
  );
  const ganadores = items.filter((g) => g.prize.isWinning);

  async function toggleEntregado(g: Giro) {
    await fetch(`/api/wheel/spins/${g.id}`, {
      method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ claimed: !g.claimed }),
    });
    fetchSpins();
  }

  const columns: Column<Giro>[] = [
    { key: "createdAt", header: "Fecha", render: (r) => <span className="text-sm text-gray-500 dark:text-slate-400 whitespace-nowrap">{fechaHora(r.createdAt)}</span> },
    { key: "fullName", header: "Participante", render: (r) => (
      <div>
        <p className="font-semibold text-gray-800 dark:text-slate-100">{r.fullName}
          {r.client && <span className="ml-2 text-[10px] font-bold uppercase bg-blue-100 text-blue-700 rounded px-1.5 py-0.5">Cliente</span>}
        </p>
        <p className="text-xs text-gray-400">DNI {r.docNumber} · {r.phone}</p>
      </div>
    )},
    { key: "prize", header: "Premio", render: (r) => (
      <span className="inline-flex items-center gap-2 font-semibold text-gray-700 dark:text-slate-200">
        <span className="h-3 w-3 rounded-full" style={{ background: r.prize.color }} />{r.prize.label}
      </span>
    )},
    { key: "code", header: "Código", render: (r) => <code className="text-sm font-bold tracking-wider">{r.code}</code> },
    { key: "claimed", header: "Entregado", render: (r) => r.prize.isWinning ? (
      <button onClick={() => toggleEntregado(r)} className={`inline-flex items-center gap-1 text-sm font-semibold ${r.claimed ? "text-green-600" : "text-gray-400 hover:text-orange-500"}`}
        title={r.claimed ? "Marcar como pendiente" : "Marcar como entregado"}>
        {r.claimed ? <CheckCircle2 size={18} /> : <Circle size={18} />} {r.claimed ? "Sí" : "Pendiente"}
      </button>
    ) : <span className="text-xs text-gray-400">—</span> },
  ];

  return (
    <>
      <PageHeader icon={Trophy} title="Resultados de la ruleta" description="Participantes, premios ganados y entregas."
        action={<button className="btn-primary" disabled={filtered.length === 0} onClick={() => exportarCSV(filtered)}><Download size={16} /> Exportar CSV</button>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        {[
          { label: "Participantes", value: items.length },
          { label: "Ganadores", value: ganadores.length },
          { label: "Premios por entregar", value: ganadores.filter((g) => !g.claimed).length },
        ].map((s) => (
          <div key={s.label} className="card p-5">
            <p className="text-sm text-gray-500 dark:text-slate-400">{s.label}</p>
            <p className="text-3xl font-bold text-gray-800 dark:text-slate-100">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3 items-center mb-4">
        <select className="form-select max-w-xs" value={campaignId} onChange={(e) => setCampaignId(e.target.value)} aria-label="Campaña">
          <option value="">Todas las campañas</option>
          {campanias.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-slate-300">
          <input type="checkbox" checked={soloGanadores} onChange={(e) => setSoloGanadores(e.target.checked)} /> Solo ganadores
        </label>
      </div>

      <DataTable columns={columns} data={filtered} loading={loading} searchPlaceholder="Buscar por nombre, DNI, celular o código..." onSearch={setSearch} searchValue={search} />
    </>
  );
}
