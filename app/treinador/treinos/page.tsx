import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessao } from "@/lib/supabase/server";
import { AppHeader } from "@/components/AppHeader";
import { FormTreino } from "./FormTreino";
import { BotaoConfirmar } from "./BotaoConfirmar";
import { ArrastarProvider, Arrastavel, Soltavel } from "./Arrastar";
import {
  FASES_TREINO, NIVEIS, SUBTIPOS, TIPOS, descansoTxt, qtd, seriesDo, seriesTxt, tempoNoPace, tempoTxt, totalSerie, zonaNome,
  type Bloco, type FaseTreino, type TreinoModelo, DISTANCIAS_TREINO, ehDistTreino, type DistanciaTreino } from "@/lib/biblioteca";
import { calcularZonas, mmss, type Teste } from "@/lib/zonas";

export const metadata = { title: "Biblioteca de treinos · Korrá Running Club" };

const OK: Record<string, string> = { salvo: "Treino salvo na biblioteca.", apagado: "Treino enviado para a lixeira. Dá para restaurar lá embaixo.", restaurado: "Treino restaurado.", copiado: "Cópia criada na mesma pasta. Arraste para onde quiser ou clique em Editar.", excluido: "Treino apagado de vez." };
const ERRO: Record<string, string> = { dados: "Confira os blocos do treino (quanto, unidade e zona).", tabela: "Falta rodar o SQL da biblioteca no Supabase.", lixeira: "Falta rodar o SQL da lixeira (0036) no Supabase. O treino não foi removido.", salvar: "Não conseguimos salvar. Tente de novo." };
const ORDEM_NIVEL = { iniciante: 0, intermediario: 1, avancado: 2, todos: 3 } as const;

export default async function Biblioteca({ searchParams }: { searchParams: Promise<{ dist?: string; fase?: string; atleta?: string; editar?: string; novo?: string; tipo?: string; subtipo?: string; ok?: string; erro?: string }> }) {
  const sessao = await getSessao();
  if (!sessao) redirect("/entrar?voltar=/treinador/treinos");
  if (sessao.perfil?.papel !== "treinador") redirect("/aluno");
  const { supabase, perfil } = sessao;
  const q = await searchParams;
  const fase: FaseTreino = q.fase && q.fase in FASES_TREINO ? (q.fase as FaseTreino) : "base";
  const dist: DistanciaTreino = ehDistTreino(q.dist) ? q.dist : "10k";

  const [{ data: tr }, { data: alunos }] = await Promise.all([
    supabase.from("treinos_modelo").select("*").order("ordem").order("nome"),
    supabase.from("perfis").select("id, nome").eq("status", "ativo").order("nome"),
  ]);
  const validos = ((tr ?? []) as (TreinoModelo & { apagado_em?: string | null })[]).filter((t) => t.estrutura && Object.keys(t.estrutura).length);
  const todos = validos.filter((t) => !t.apagado_em);
  const lixeira = validos.filter((t) => t.apagado_em).sort((a, b) => String(b.apagado_em).localeCompare(String(a.apagado_em)));
  const daDist = todos.filter((t) => (t.distancia ?? "10k") === dist);
  const daFase = daDist.filter((t) => t.fase === fase);
  const editando = q.editar ? todos.find((t) => t.id === q.editar) ?? null : null;
  const novo = q.novo === "1";

  let zonasAtleta: ReturnType<typeof calcularZonas> | null = null;
  let nomeAtleta = "";
  if (q.atleta) {
    const { data: t } = await supabase.from("testes_zonas").select("teste, tempo_s").eq("user_id", q.atleta)
      .order("data", { ascending: false }).order("criado_em", { ascending: false }).limit(1).maybeSingle<{ teste: Teste; tempo_s: number }>();
    if (t) zonasAtleta = calcularZonas(t.teste, t.tempo_s);
    nomeAtleta = (alunos ?? []).find((a) => a.id === q.atleta)?.nome ?? "";
  }
  const base = `/treinador/treinos?dist=${dist}&fase=${fase}${q.atleta ? `&atleta=${q.atleta}` : ""}`;

  // um bloco do treino com o pace do atleta (se escolhido)
  const linhaBloco = (b: Bloco, prefixo?: string) => {
    const z = zonasAtleta?.zonas[b.zona - 1];
    const tempoTiro = z ? [tempoNoPace(b, z.paceLento), tempoNoPace(b, z.paceRapido)] : null;
    return (
      <>
        {prefixo}<b>{qtd(b)}</b> em <span className={`zona-${b.zona}`}><span className="zona-num">Z{b.zona}</span></span> {zonaNome(b.zona).replace(/^Z\d /, "")}
        {z && <span className="bib-pace"> · {mmss(z.paceLento)} a {mmss(z.paceRapido)}/km{tempoTiro?.[0] ? ` (${tempoTiro[0]} a ${tempoTiro[1]} cada)` : ""}</span>}
      </>
    );
  };

  return (
    <>
      <AppHeader nome={perfil?.nome} treinador />
      <main className="app-shell">
        <div className="wrap">
          <div className="eyebrow">Só você vê</div>
          <h1 style={{ marginTop: 14 }}>Biblioteca de treinos</h1>
          <p style={{ marginTop: 10, maxWidth: 720 }}>Monte os treinos-chave da Metodologia Korrá por fase e nível. Escolha um atleta para ver os paces calculados pelo VDOT dele.</p>
          {q.ok && <p className="msg" style={{ marginTop: 14 }}>{OK[q.ok] ?? "Pronto."}</p>}
          {q.erro && <p className="msg erro" style={{ marginTop: 14 }}>{ERRO[q.erro] ?? "Algo deu errado."}</p>}

          <ArrastarProvider>
          <div className="dist-abas" role="tablist" aria-label="Distância da prova">
            {Object.entries(DISTANCIAS_TREINO).map(([k, nome]) => (
              <Soltavel key={k} destino={{ distancia: k, fase, rotulo: `${nome} › ${FASES_TREINO[fase].nome}` }} className="aba-alvo">
                <Link role="tab" aria-selected={dist === k} className={`dist-aba${dist === k ? " ativa" : ""}`}
                  href={`/treinador/treinos?dist=${k}&fase=${fase}${q.atleta ? `&atleta=${q.atleta}` : ""}`}>
                  {nome}<span className="pasta-conta">{todos.filter((t) => (t.distancia ?? "10k") === k).length}</span>
                </Link>
              </Soltavel>
            ))}
          </div>
          <div className="bib-topo">
            <div className="forum-abas" role="tablist">
              {Object.entries(FASES_TREINO).map(([k, f]) => (
                <Soltavel key={k} destino={{ fase: k, distancia: dist, rotulo: `${DISTANCIAS_TREINO[dist]} › ${f.nome}` }} className="aba-alvo">
                  <Link role="tab" aria-selected={fase === k} className={`forum-aba${fase === k ? " ativa" : ""}`}
                    href={`/treinador/treinos?dist=${dist}&fase=${k}${q.atleta ? `&atleta=${q.atleta}` : ""}`}>{f.nome}</Link>
                </Soltavel>
              ))}
            </div>
            <form method="get" action="/treinador/treinos" className="bib-atleta">
              <input type="hidden" name="fase" value={fase} /><input type="hidden" name="dist" value={dist} />
              <select name="atleta" defaultValue={q.atleta ?? ""} aria-label="Atleta">
                <option value="">Paces de um atleta…</option>
                {(alunos ?? []).map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
              </select>
              <button className="btn btn-ghost" type="submit">Ver</button>
            </form>
          </div>
          <p className="regra" style={{ marginTop: 10 }}>{FASES_TREINO[fase].desc}
            {q.atleta && (zonasAtleta ? ` Paces de ${nomeAtleta} (VDOT ${zonasAtleta.vdot.toFixed(1).replace(".", ",")}).` : ` ${nomeAtleta} ainda não tem teste lançado.`)}
          </p>
          <Link className="btn btn-primary" href={`${base}&novo=1`} style={{ marginTop: 14, display: "inline-block" }}>+ Novo treino</Link>
          <p className="regra so-pc-bloco" style={{ marginTop: 10 }}>Dica: arraste um treino para outra pasta, para a aba de outra fase ou de outra distância e escolha <b>Copiar aqui</b> ou <b>Mover aqui</b>.</p>

          <div className="pastas">
            {(["regenerativo", "rodagem", "intervalado", "longo"] as const).map((tp) => {
              const doTipo = daFase.filter((t) => t.tipo === tp);
              const subpastas = tp === "intervalado" ? (Object.keys(SUBTIPOS) as (keyof typeof SUBTIPOS)[]) : [null];
              return (
                <Soltavel key={tp} destino={tp === "intervalado" ? { fase, rotulo: "" } : { fase, tipo: tp, distancia: dist, rotulo: `${DISTANCIAS_TREINO[dist]} › ${FASES_TREINO[fase].nome} › ${TIPOS[tp]}` }} className={tp === "intervalado" ? "sem-alvo" : undefined}>
                <details className="pasta" open={doTipo.length > 0}>
                  <summary>
                    <span className="pasta-icone" aria-hidden="true">📁</span> {TIPOS[tp]} <span className="pasta-conta">{doTipo.length}</span>
                  </summary>
                  <div className="pasta-corpo">
                    {subpastas.map((sub) => {
                      const lista = doTipo.filter((t) => (sub ? t.subtipo === sub : true)).sort((x, y) => x.nome.localeCompare(y.nome) || ORDEM_NIVEL[x.nivel] - ORDEM_NIVEL[y.nivel]);
                      const novoHref = `${base}&novo=1&tipo=${tp}${sub ? `&subtipo=${sub}` : ""}`;
                      const conteudo = (
                        <>
                          {lista.length === 0 ? <p className="regra">Nenhum treino aqui ainda.</p> : (
                            <div className="bib-grid">
                              {lista.map((t) => {
                  const e = t.estrutura;
                  return (
                    <Arrastavel key={t.id} id={t.id} tipo={t.tipo} nome={t.nome} className="bib-card">
                      <span className={`bib-nivel ${t.nivel}`}>{NIVEIS[t.nivel]}</span>
                      {t.tipo !== "intervalado" && e.principal ? (
                        <p className="bib-unico">{linhaBloco(e.principal)}</p>
                      ) : (
                        <ol className="bib-estrutura">
                          {e.aquecimento && <li><span className="bib-rot">Aquecimento</span> {linhaBloco(e.aquecimento)}</li>}
                          {e.strides && <li><span className="bib-rot">Strides</span> {linhaBloco(e.strides, e.strides_reps ? `${seriesTxt({ series: e.strides_reps, series_max: e.strides_reps_max })} × ` : undefined)}
                            {e.strides_rec_s ? <><br /><span className="regra">Recuperação entre os strides: {tempoTxt(e.strides_rec_s)}</span></> : null}</li>}
                          {e.strides && e.descanso_strides_s ? <li><span className="bib-rot">Descanso</span> {tempoTxt(e.descanso_strides_s)}</li> : null}
                          {seriesDo(e).map((sr, i, arr) => (
                            <li key={i} className="bib-serie"><span className="bib-rot">Série principal{arr.length > 1 ? ` ${i + 1}` : ""}</span> {linhaBloco(sr, `${seriesTxt(sr)} × `)}
                              {sr.descanso_s ? <><br /><span className="regra">Descanso entre as repetições: {descansoTxt(sr.descanso_s, sr.descanso_max_s)}</span></> : null}
                              {sr.descanso_depois_s ? <><br /><span className="regra">Depois: {tempoTxt(sr.descanso_depois_s)} de descanso antes da próxima série</span></> : null}
                              <br /><span className="regra">Total: {totalSerie(sr)}</span>
                            </li>
                          ))}
                          {e.volta_calma && <li><span className="bib-rot">Volta à calma</span> {linhaBloco(e.volta_calma)}</li>}
                        </ol>
                      )}
                      {t.obs && <p className="regra">{t.obs}</p>}
                      <div className="ev-admin">
                        <Link className="btn-link" href={`${base}&editar=${t.id}`}>Editar</Link>
                        <form action="/treinador/treinos/acao" method="post">
                          <input type="hidden" name="acao" value="apagar" /><input type="hidden" name="id" value={t.id} /><input type="hidden" name="fase" value={fase} /><input type="hidden" name="dist" value={dist} />
                          {q.atleta && <input type="hidden" name="atleta" value={q.atleta} />}
                          <BotaoConfirmar texto="Remover" pergunta={`Tem certeza que quer remover "${t.nome}"? Ele vai para a lixeira e dá para restaurar depois.`} />
                        </form>
                        <form action="/treinador/treinos/acao" method="post">
                          <input type="hidden" name="acao" value="copiar" /><input type="hidden" name="id" value={t.id} /><input type="hidden" name="fase" value={fase} /><input type="hidden" name="dist" value={dist} />
                          {q.atleta && <input type="hidden" name="atleta" value={q.atleta} />}
                          <button className="btn-link" type="submit">Copiar</button>
                        </form>
                      </div>
                    </Arrastavel>
                  );
                              })}
                            </div>
                          )}
                          <Link className="btn-link pasta-novo" href={novoHref}>+ Adicionar {sub ? SUBTIPOS[sub].toLowerCase() : TIPOS[tp].toLowerCase()}</Link>
                        </>
                      );
                      return sub ? (
                        <Soltavel key={sub} destino={{ fase, distancia: dist, tipo: tp, subtipo: sub, rotulo: `${DISTANCIAS_TREINO[dist]} › ${FASES_TREINO[fase].nome} › ${SUBTIPOS[sub]}` }}>
                          <details className="pasta sub" open={lista.length > 0}>
                            <summary><span className="pasta-icone" aria-hidden="true">📂</span> {SUBTIPOS[sub]} <span className="pasta-conta">{lista.length}</span></summary>
                            <div className="pasta-corpo">{conteudo}</div>
                          </details>
                        </Soltavel>
                      ) : <div key="unica">{conteudo}</div>;
                    })}
                  </div>
                </details>
                </Soltavel>
              );
            })}
          </div>
          </ArrastarProvider>

          {lixeira.length > 0 && (
            <details id="lixeira" className="pasta lixeira" style={{ marginTop: 28 }}>
              <summary><span className="pasta-icone" aria-hidden="true">🗑️</span> Lixeira <span className="pasta-conta">{lixeira.length}</span></summary>
              <div className="pasta-corpo">
                <ul className="lixeira-lista">
                  {lixeira.map((t) => (
                    <li key={t.id}>
                      <span><b>{t.nome}</b> · {DISTANCIAS_TREINO[t.distancia ?? "10k"]} · {FASES_TREINO[t.fase]?.nome} · {NIVEIS[t.nivel]}<br /><span className="regra">Removido em {new Date(String(t.apagado_em)).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}</span></span>
                      <span className="ev-admin">
                        <form action="/treinador/treinos/acao" method="post">
                          <input type="hidden" name="acao" value="restaurar" /><input type="hidden" name="id" value={t.id} /><input type="hidden" name="fase" value={fase} /><input type="hidden" name="dist" value={dist} />
                          <button className="btn-link" type="submit">Restaurar</button>
                        </form>
                        <form action="/treinador/treinos/acao" method="post">
                          <input type="hidden" name="acao" value="apagar_de_vez" /><input type="hidden" name="id" value={t.id} /><input type="hidden" name="fase" value={fase} /><input type="hidden" name="dist" value={dist} />
                          <BotaoConfirmar texto="Apagar de vez" pergunta={`Apagar "${t.nome}" de vez? Isso não tem volta.`} />
                        </form>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </details>
          )}
        </div>

        {(novo || editando) && (
          <div className="modal-fundo">
            <Link className="modal-fora" href={base} aria-label="Fechar" />
            <div className="modal modal-largo" role="dialog" aria-modal="true" aria-label={editando ? "Editar treino" : "Novo treino"}>
              <Link className="modal-x" href={base} aria-label="Fechar">×</Link>
              <h2>{editando ? "Editar treino" : "Novo treino"}</h2>
              <FormTreino treino={editando} fase={fase} dist={dist} atleta={q.atleta} voltar={base} tipoInicial={q.tipo} subtipoInicial={q.subtipo} />
            </div>
          </div>
        )}
      </main>
    </>
  );
}
