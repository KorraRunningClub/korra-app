import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessao } from "@/lib/supabase/server";
import { AppHeader } from "@/components/AppHeader";
import { ABAS, CATEGORIAS_FORUM, type Aba, type CategoriaForum, quando, thumb } from "@/lib/forum";

export const metadata = { title: "Publicar vídeos · Korrá Running Club" };

const MSG: Record<string, string> = {
  link: "Não reconhecemos o link do YouTube. Copie o link do vídeo (ex.: https://youtu.be/abc123xyz00).",
  titulo: "Escreva um título com pelo menos 3 letras.",
  categoria: "Escolha a categoria.",
  erro: "Não conseguimos salvar. Tente de novo. (Se escolheu Trancado, confira se rodou o SQL 0039.)",
  sql: "Falta rodar o SQL dos conteúdos trancados (0039) no Supabase.",
};

export default async function ConteudosAdmin({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string; ok?: string }>;
}) {
  const sessao = await getSessao();
  if (!sessao) redirect("/entrar?voltar=/treinador/conteudos");
  if (sessao.perfil?.papel !== "treinador") redirect("/aluno");
  const { supabase, perfil } = sessao;
  const { erro, ok } = await searchParams;

  const { data: lista } = await supabase.from("conteudos")
    .select("*")
    .order("criado_em", { ascending: false });
  const { data: vistosRaw } = await supabase.from("videos_vistos").select("conteudo_id").eq("concluido", true);
  const vistosPor = new Map<string, number>();
  for (const x of vistosRaw ?? []) vistosPor.set(x.conteudo_id as string, (vistosPor.get(x.conteudo_id as string) ?? 0) + 1);

  return (
    <>
      <AppHeader nome={perfil?.nome} treinador />
      <main className="app-shell">
        <div className="wrap">
          <div className="eyebrow">Painel do treinador</div>
          <h1 style={{ marginTop: 14 }}>Vídeos do fórum</h1>
          <p style={{ marginTop: 12 }}>
            Suba o vídeo no YouTube como <b>“Não listado”</b>, copie o link e cole aqui. Escolha se ele já fica <b>liberado</b> ou <b>trancado</b> (com cadeado, “Em breve”).
          </p>
          {ok && <p className="msg" style={{ marginTop: 16 }}>{ok === "apagado" ? "Vídeo removido." : ok === "liberado" ? "Vídeo liberado: os alunos já podem assistir." : ok === "trancado" ? "Vídeo trancado: os alunos veem o cadeado." : "Vídeo publicado!"}</p>}
          {erro && <p className="msg erro" style={{ marginTop: 16 }}>{MSG[erro] ?? "Algo deu errado."}</p>}

          <div className="despesas-grid" style={{ marginTop: 24 }}>
            <form className="panel" action="/treinador/conteudos/acao" method="post">
              <input type="hidden" name="acao" value="criar" />
              <div className="field">
                <label htmlFor="c-categoria">Onde publicar</label>
                <select id="c-categoria" name="categoria" required defaultValue="">
                  <option value="" disabled>Escolha</option>
                  {(Object.keys(ABAS) as Aba[]).map((a) => (
                    <optgroup key={a} label={ABAS[a]}>
                      {(Object.entries(CATEGORIAS_FORUM) as [CategoriaForum, (typeof CATEGORIAS_FORUM)[CategoriaForum]][])
                        .filter(([, c]) => c.aba === a && !c.oculta)
                        .map(([k, c]) => <option key={k} value={k}>{c.nome}</option>)}
                    </optgroup>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="c-titulo">Título</label>
                <input id="c-titulo" name="titulo" required maxLength={140} placeholder="Ex.: Educativo de skipping" />
              </div>
              <div className="field">
                <label htmlFor="c-link">Link do YouTube</label>
                <input id="c-link" name="link" required placeholder="https://youtu.be/..." />
              </div>
              <div className="field">
                <label htmlFor="c-descricao">Descrição (opcional)</label>
                <textarea id="c-descricao" name="descricao" rows={3} maxLength={1500} placeholder="Como e quando fazer, séries, cuidados…" />
              </div>
              <div className="field">
                <label htmlFor="c-parceiro">Profissional parceiro (opcional)</label>
                <input id="c-parceiro" name="parceiro_nome" maxLength={80} placeholder="Ex.: Dra. Ana Souza, fisioterapeuta" />
              </div>
              <div className="field">
                <label htmlFor="c-insta">Instagram do parceiro (opcional)</label>
                <input id="c-insta" name="parceiro_instagram" maxLength={40} placeholder="@perfil" />
              </div>
              <fieldset className="field liberar-escolha">
                <legend>Como publicar</legend>
                <label><input type="radio" name="liberado" value="sim" defaultChecked /> <b>Liberado</b>: os alunos já assistem</label>
                <label><input type="radio" name="liberado" value="nao" /> <b>Trancado</b> 🔒: aparece com cadeado e “Em breve”</label>
              </fieldset>
              <button className="btn btn-primary" type="submit">Publicar vídeo →</button>
            </form>

            <div style={{ minWidth: 0 }}>
              {(lista ?? []).length === 0 ? (
                <p className="msg">Nenhum vídeo publicado ainda.</p>
              ) : (
                <ul className="admin-videos">
                  {(lista ?? []).map((v) => (
                    <li key={v.id}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={thumb(v.youtube_id)} alt="" loading="lazy" />
                      <div style={{ minWidth: 0 }}>
                        <Link href={`/aluno/forum/${v.id}`}><b>{v.titulo}</b></Link>{" "}
                        <span className={`pill-lib ${v.liberado === false ? "trancado" : "liberado"}`}>{v.liberado === false ? "🔒 Trancado" : "Liberado"}</span>
                        <div className="sub">
                          {CATEGORIAS_FORUM[v.categoria as CategoriaForum]?.nome}
                          {v.parceiro_nome ? ` · ${v.parceiro_nome}` : ""} · {quando(v.criado_em)} · 👁 {vistosPor.get(v.id) ?? 0} {(vistosPor.get(v.id) ?? 0) === 1 ? "aluno assistiu" : "alunos assistiram"}
                        </div>
                      </div>
                      <form action="/treinador/conteudos/acao" method="post">
                        <input type="hidden" name="acao" value={v.liberado === false ? "liberar" : "trancar"} />
                        <input type="hidden" name="id" value={v.id} />
                        <button className="btn btn-ghost btn-mini" type="submit">{v.liberado === false ? "Liberar" : "Trancar"}</button>
                      </form>
                      <form action="/treinador/conteudos/acao" method="post">
                        <input type="hidden" name="acao" value="apagar" />
                        <input type="hidden" name="id" value={v.id} />
                        <button className="btn-link" type="submit">Remover</button>
                      </form>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
