import type { SupabaseClient } from "@supabase/supabase-js";
import { TESTES, calcularZonas, type Teste } from "@/lib/zonas";

export type ResumoZonas = { vdot: number; data: string; teste: string; zonas: { n: number; nome: string; lento: number; rapido: number }[] };

/** Zonas do último teste de cada aluno (para o ícone de intensidade ao lado do nome). */
export async function zonasDosAlunos(db: SupabaseClient, ids: string[]): Promise<Record<string, ResumoZonas>> {
  if (!ids.length) return {};
  const { data } = await db.from("testes_zonas").select("user_id, teste, data, tempo_s")
    .in("user_id", ids).order("data", { ascending: false }).order("criado_em", { ascending: false });
  const out: Record<string, ResumoZonas> = {};
  for (const t of (data ?? []) as { user_id: string; teste: Teste; data: string; tempo_s: number }[]) {
    if (out[t.user_id] || !(t.teste in TESTES)) continue;
    const z = calcularZonas(t.teste, t.tempo_s);
    out[t.user_id] = {
      vdot: z.vdot, data: t.data, teste: TESTES[t.teste].curto,
      zonas: z.zonas.map((x) => ({ n: x.n, nome: x.nome, lento: Math.round(x.paceLento), rapido: Math.round(x.paceRapido) })),
    };
  }
  return out;
}
