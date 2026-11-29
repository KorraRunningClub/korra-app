import { NextResponse, type NextRequest } from "next/server";
import { getSessao } from "@/lib/supabase/server";
import { FASES_TREINO, NIVEIS, ehDistTreino, SUBTIPOS, TIPOS, UNIDADES, type Bloco, type Estrutura, type Serie } from "@/lib/biblioteca";

const txt = (v: FormDataEntryValue | null, max: number) => String(v ?? "").trim().slice(0, max);
const numero = (v: string) => { const x = Number(v.replace(",", ".")); return Number.isFinite(x) && x > 0 ? x : null; };
/** "1:20" → 80; "90" → 90 s; "2 min" → 120 */
function segundos(v: string): number | null {
  const s = v.trim().toLowerCase();
  if (!s) return null;
  const m = s.match(/^(\d{1,2}):(\d{2})$/);
  if (m) return Number(m[1]) * 60 + Number(m[2]);
  const x = numero(s.replace(/[^\d,.]/g, ""));
  if (x === null) return null;
  return /min/.test(s) ? Math.round(x * 60) : Math.round(x);
}

export async function POST(request: NextRequest) {
  const form = await request.formData();
  const fase = txt(form.get("fase"), 20);
  const distForm = txt(form.get("dist"), 4);
  const dist = ehDistTreino(distForm) ? distForm : "10k";
  const atleta = txt(form.get("atleta"), 40);
  const ir = (q: string) => NextResponse.redirect(new URL(`/treinador/treinos?dist=${dist}&fase=${fase in FASES_TREINO ? fase : "base"}${atleta ? `&atleta=${atleta}` : ""}${q}`, request.url), { status: 303 });
  const sessao = await getSessao();
  if (!sessao || sessao.perfil?.papel !== "treinador") return NextResponse.redirect(new URL("/entrar", request.url), { status: 303 });
  const db = sessao.supabase.from("treinos_modelo");
  const id = txt(form.get("id"), 40);
  try {
    const acao = form.get("acao");
    if (acao === "apagar") {
      // vai para a lixeira
      const { error } = await db.update({ apagado_em: new Date().toISOString() }).eq("id", id);
      if (error) return ir("&erro=lixeira");
      return ir("&ok=apagado");
    }
    if (acao === "copiar") {
      const { data: t } = await db.select("*").eq("id", id).maybeSingle();
      if (!t) return ir("&erro=salvar");
      const { error } = await db.insert({ fase: t.fase, ...(t.distancia ? { distancia: t.distancia } : {}), tipo: t.tipo, subtipo: t.subtipo, nivel: t.nivel, estrutura: t.estrutura, obs: t.obs, ordem: t.ordem, nome: `${t.nome} (cópia)`.slice(0, 80) });
      if (error) throw error;
      return ir("&ok=copiado");
    }
    if (acao === "restaurar") {
      const { error } = await db.update({ apagado_em: null }).eq("id", id);
      if (error) throw error;
      return ir("&ok=restaurado#lixeira");
    }
    if (acao === "apagar_de_vez") {
      const { error } = await db.delete().eq("id", id).not("apagado_em", "is", null);
      if (error) throw error;
      return ir("&ok=excluido#lixeira");
    }
    const tipo = txt(form.get("tipo"), 20);
    const nivel = txt(form.get("nivel"), 20);
    if (!(tipo in TIPOS) || !(fase in FASES_TREINO) || !(nivel in NIVEIS)) return ir("&erro=dados");
    const bloco = (p: string, obrigatorio = true): Bloco | null | "erro" => {
      const valor = numero(txt(form.get(`${p}_valor`), 10));
      const unidade = txt(form.get(`${p}_unidade`), 4);
      const zona = parseInt(txt(form.get(`${p}_zona`), 2), 10);
      if (valor === null) return obrigatorio ? "erro" : null;
      if (!(unidade in UNIDADES) || !(zona >= 1 && zona <= 6)) return "erro";
      return { valor, unidade: unidade as Bloco["unidade"], zona };
    };
    let estrutura: Estrutura;
    let subtipo: string | null = null;
    if (tipo === "intervalado") {
      subtipo = txt(form.get("subtipo"), 30);
      if (!(subtipo in SUBTIPOS)) return ir("&erro=dados");
      const aq = bloco("aquecimento"), st = bloco("strides", false), vc = bloco("volta_calma");
      const n = Math.min(10, Math.max(1, parseInt(txt(form.get("n_series"), 2), 10) || 1));
      const series: Serie[] = [];
      for (let i = 0; i < n; i++) {
        const reps = parseInt(txt(form.get(`s${i}_series`), 3), 10);
        const maxT = txt(form.get(`s${i}_series_max`), 3);
        const repsMax = maxT ? parseInt(maxT, 10) : null;
        const valor = numero(txt(form.get(`s${i}_valor`), 10));
        const unidade = txt(form.get(`s${i}_unidade`), 4);
        const zona = parseInt(txt(form.get(`s${i}_zona`), 2), 10);
        if (!(reps >= 1) || (repsMax !== null && !(repsMax >= reps)) || valor === null || !(unidade in UNIDADES) || !(zona >= 1 && zona <= 6)) return ir("&erro=dados");
        const [d1, d2] = txt(form.get(`s${i}_descanso`), 30).split(/\s*(?:a|-|até)\s*/);
        series.push({
          series: reps, series_max: repsMax, valor, unidade: unidade as Bloco["unidade"], zona,
          descanso_s: segundos(d1 ?? ""), descanso_max_s: d2 ? segundos(d2) : null,
          descanso_depois_s: i < n - 1 ? segundos(txt(form.get(`s${i}_descanso_depois`), 20)) : null,
        });
      }
      if (aq === "erro" || st === "erro" || vc === "erro" || !aq || !vc) return ir("&erro=dados");
      estrutura = {
        aquecimento: aq, strides: st,
        ...(() => {
          const r = parseInt(txt(form.get("strides_reps"), 3), 10);
          const rm = parseInt(txt(form.get("strides_reps_max"), 3), 10);
          const reps = st && r >= 1 && r <= 30 ? r : null;
          return { strides_reps: reps, strides_reps_max: reps && rm > reps && rm <= 30 ? rm : null, strides_rec_s: st ? segundos(txt(form.get("strides_rec"), 20)) : null };
        })(),
        descanso_strides_s: segundos(txt(form.get("descanso_strides"), 20)),
        series,
        volta_calma: vc,
      };
    } else {
      const p = bloco("principal");
      if (p === "erro" || !p) return ir("&erro=dados");
      estrutura = { principal: p };
    }
    const nome = txt(form.get("nome"), 80) || (subtipo ? SUBTIPOS[subtipo as keyof typeof SUBTIPOS] : TIPOS[tipo as keyof typeof TIPOS]);
    const linha = { fase, distancia: dist, nivel, nome, tipo, subtipo, estrutura, obs: txt(form.get("obs"), 500) || null };
    const { error } = form.get("acao") === "editar" ? await db.update(linha).eq("id", id) : await db.insert(linha);
    if (error) throw error;
    return ir("&ok=salvo");
  } catch (e) {
    console.error("biblioteca", e);
    const codigo = (e as { code?: string })?.code ?? "";
    return ir(codigo === "42P01" || codigo === "PGRST205" || codigo === "PGRST204" ? "&erro=tabela" : "&erro=salvar");
  }
}
