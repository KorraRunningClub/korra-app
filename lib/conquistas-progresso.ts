import type { SupabaseClient } from "@supabase/supabase-js";
import { CONQUISTAS, faixaHorario, type Conquista } from "@/lib/conquistas";

export type Progresso = Record<string, { feito: number; datas: string[] }>;

/** Quanto o aluno já fez de cada tipo de conquista (e em que data bateu cada número). */
export async function progressoConquistas(supabase: SupabaseClient, userId: string): Promise<Progresso> {
  const [{ data }, { data: eu }, { data: pts }, { data: atv }, { data: ex }, { data: vis }] = await Promise.all([
    supabase.from("prova_inscricoes").select("provas(data, uf)").eq("user_id", userId).eq("status", "concluida"),
    supabase.from("perfis").select("uf_casa").eq("id", userId).maybeSingle<{ uf_casa: string | null }>(),
    supabase.from("pontos_diz_ai").select("dia").eq("user_id", userId).order("dia"),
    supabase.from("atividades").select("inicio_local").eq("user_id", userId).order("inicio_local").limit(5000),
    supabase.from("treinos_extras").select("data, inicio_local, tipo, categorias").eq("user_id", userId).order("data").limit(5000),
    supabase.from("videos_vistos").select("concluido_em").eq("user_id", userId).eq("concluido", true).order("concluido_em"),
  ]);
  const corridas = (atv ?? []).map((a) => String(a.inicio_local)).filter((v) => v.length >= 13);
  const compl = (ex ?? []) as { data: string; inicio_local: string | null; tipo: string; categorias: string[] | null }[];
  const diasPontos = (pts ?? []).map((p) => p.dia as string);
  const feitas = ((data ?? []) as unknown as { provas: { data: string; uf: string | null } | null }[])
    .map((r) => r.provas).filter((p): p is { data: string; uf: string | null } => Boolean(p)).sort((a, b) => a.data.localeCompare(b.data));
  const ufCasa = eu?.uf_casa ?? "SC";
  const fora = feitas.filter((p) => p.uf && p.uf !== ufCasa);
  const progresso: Progresso = {
    provas: { feito: feitas.length, datas: feitas.map((p) => p.data) },
    provas_fora: { feito: fora.length, datas: fora.map((p) => p.data) },
    // cada dia com post = 10 pontos; datas[n-1] = dia em que chegou a n pontos
    videos: { feito: (vis ?? []).length, datas: (vis ?? []).map((v) => String(v.concluido_em ?? "").slice(0, 10)) },
    pontos_diz_ai: { feito: diasPontos.length * 10, datas: diasPontos.flatMap((d) => Array(10).fill(d)) },
  };
  // corridas por faixa de horário
  for (const k of ["h_madruga", "h_manha", "h_tarde", "h_lua", "h_coruja"]) progresso[k] = { feito: 0, datas: [] };
  for (const ini of corridas) { const f = progresso[faixaHorario(ini)]; f.feito++; f.datas.push(ini.slice(0, 10)); }
  // treinos complementares por categoria (musculação = força; yoga/pilates = flexibilidade)
  const somar = (k: string, d: string) => { progresso[k] ??= { feito: 0, datas: [] }; progresso[k].feito++; progresso[k].datas.push(d); };
  for (const k of ["c_manha", "c_forca", "c_flexibilidade", "c_pliometria", "c_potencia"]) progresso[k] = { feito: 0, datas: [] };
  for (const e of compl) {
    const cats = new Set(e.categorias ?? []);
    if (e.tipo === "forca") cats.add("forca");
    if (e.tipo === "mobilidade") cats.add("flexibilidade");
    for (const c of cats) somar(`c_${c}`, e.data);
    if (e.inicio_local) { const h = Number(String(e.inicio_local).slice(11, 13)); if (h >= 4 && h < 12) somar("c_manha", e.data); }
  }
  return progresso;
}

export const progDe = (progresso: Progresso, c: Conquista) => progresso[c.conta ?? c.categoria] ?? { feito: 0, datas: [] };

/** A conquista ainda não ganha que está mais perto de sair. */
export function proximaConquista(progresso: Progresso) {
  return CONQUISTAS.map((c) => ({ c, feito: progDe(progresso, c).feito }))
    .filter((x) => x.feito < x.c.meta)
    .sort((a, b) => b.feito / b.c.meta - a.feito / a.c.meta)[0] ?? null;
}
export const totalConquistadas = (progresso: Progresso) => CONQUISTAS.filter((c) => progDe(progresso, c).feito >= c.meta).length;
