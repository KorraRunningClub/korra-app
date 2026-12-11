"use client";
import { useState } from "react";

// Limites de carga por semana (fração do volume total, em km ou em tempo de exposição).
export const LIMITES = [
  { id: "vo2", nome: "VO2máx (Z5)", pct: 10, cor: "#F08A5D" },
  { id: "rep", nome: "Repetição (Z6)", pct: 5, cor: "#B9A6F2" },
] as const;

type Modo = "km" | "tempo";
const km = (v: number) => `${(Math.round(v * 10) / 10).toLocaleString("pt-BR")} km`;
/** minutos → "45 min" / "2h" / "1h30" */
const tempo = (min: number) => {
  const m = Math.round(min);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60), r = m % 60;
  return r ? `${h}h${String(r).padStart(2, "0")}` : `${h}h`;
};
/** "2:30", "2h30", "150" (min) ou "2,5" (h) → minutos */
function lerTempo(v: string): number | null {
  const s = v.trim().toLowerCase().replace(",", ".");
  const hm = s.match(/^(\d{1,2})\s*[:h]\s*(\d{1,2})?\s*(min)?$/);
  if (hm) return Number(hm[1]) * 60 + Number(hm[2] ?? 0);
  const n = Number(s.replace(/[^\d.]/g, ""));
  if (!Number.isFinite(n) || n <= 0) return null;
  return /min/.test(s) || n > 12 ? Math.round(n) : Math.round(n * 60);
}

export function GraficoCarga() {
  const [nome, setNome] = useState("Arthur");
  const [modo, setModo] = useState<Modo>("km");
  const [totalKm, setTotalKm] = useState(30);
  const [totalMin, setTotalMin] = useState(120);
  const [txtTempo, setTxtTempo] = useState("2:00");
  const t = Math.max(0, modo === "km" ? totalKm : totalMin);
  const fmt = modo === "km" ? km : tempo;
  const facil = t * (1 - LIMITES.reduce((s, l) => s + l.pct, 0) / 100);
  const linhasTabela = modo === "km" ? [20, 30, 40, 50, 60, 80] : [60, 120, 180, 240, 300, 360];

  return (
    <div className="carga">
      <div className="carga-modo" role="tablist" aria-label="Controlar por">
        <button type="button" role="tab" aria-selected={modo === "km"} className={modo === "km" ? "on" : ""} onClick={() => setModo("km")}>Por quilometragem</button>
        <button type="button" role="tab" aria-selected={modo === "tempo"} className={modo === "tempo" ? "on" : ""} onClick={() => setModo("tempo")}>Por tempo de exposição</button>
      </div>

      <div className="carga-entrada">
        <label>Atleta <input value={nome} onChange={(e) => setNome(e.target.value)} /></label>
        {modo === "km" ? (
          <>
            <label>Volume da semana (km)
              <input type="number" min={5} max={200} step={1} value={totalKm} onChange={(e) => setTotalKm(Number(e.target.value) || 0)} />
            </label>
            <input type="range" min={10} max={120} step={1} value={totalKm} onChange={(e) => setTotalKm(Number(e.target.value))} aria-label="Volume da semana" />
          </>
        ) : (
          <>
            <label>Tempo de treino da semana (h:mm)
              <input inputMode="numeric" value={txtTempo} placeholder="ex.: 2:00"
                onChange={(e) => { setTxtTempo(e.target.value); const m = lerTempo(e.target.value); if (m !== null) setTotalMin(m); }} />
            </label>
            <input type="range" min={30} max={600} step={5} value={totalMin} aria-label="Tempo da semana"
              onChange={(e) => { const m = Number(e.target.value); setTotalMin(m); setTxtTempo(`${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`); }} />
          </>
        )}
      </div>

      <p className="carga-frase"><b>{nome || "Atleta"}</b> {modo === "km" ? "corre" : "treina"} <b>{fmt(t)}</b> na semana. No máximo:</p>

      <div className="carga-barra" role="img" aria-label={`Distribuição de ${fmt(t)}`}>
        <span className="carga-seg facil" style={{ flexGrow: facil }}>{facil >= t * 0.3 ? `Fácil / aeróbico / limiar · ${fmt(facil)}` : ""}</span>
        {LIMITES.map((l) => (
          <span key={l.id} className="carga-seg" style={{ flexGrow: (t * l.pct) / 100, background: l.cor }}>{fmt((t * l.pct) / 100)}</span>
        ))}
      </div>

      <ul className="carga-legenda">
        <li><i style={{ background: "#7ED07A" }} /> Fácil, aeróbico e limiar (Z1–Z4): o restante, <b>{fmt(facil)}</b> ou mais</li>
        {LIMITES.map((l) => (
          <li key={l.id}><i style={{ background: l.cor }} /> {l.nome}: até <b>{fmt((t * l.pct) / 100)}</b> ({l.pct}% de {fmt(t)})</li>
        ))}
      </ul>
      {modo === "tempo" && <p className="regra" style={{ marginTop: 8 }}>No tempo de exposição conta só o tempo dentro da zona (os tiros), sem as recuperações.</p>}

      <div style={{ overflowX: "auto", marginTop: 14 }}>
        <table className="tabela carga-tabela">
          <thead><tr><th>{modo === "km" ? "Volume semanal" : "Tempo semanal"}</th>{LIMITES.map((l) => <th key={l.id}>Máx. {l.nome}</th>)}</tr></thead>
          <tbody>
            {linhasTabela.map((v) => (
              <tr key={v} className={v === t ? "ativa" : ""}><td><b>{fmt(v)}</b></td>{LIMITES.map((l) => <td key={l.id}>{fmt((v * l.pct) / 100)}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
