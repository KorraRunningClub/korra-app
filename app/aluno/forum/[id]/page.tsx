import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSessao } from "@/lib/supabase/server";
import { AppHeader } from "@/components/AppHeader";
import { FormComentario } from "./FormComentario";
import { PlayerVideo } from "./PlayerVideo";
import { ABAS, CATEGORIAS_FORUM, type Aba, type CategoriaForum, nomeCurto, quando } from "@/lib/forum";

type Comentario = {
  id: string; pai_id: string | null; texto: string; criado_em: string;
  autor_nome: string; autor_treinador: boolean; meu: boolean;
  anexo?: string | null; anexo_nome?: string | null; anexo_tipo?: string | null; anexo_url?: string | null;
};

const MSG: Record<string, string> = {
  vazio: "Escreva alguma coisa antes de enviar.",
  longo: "O comentário pode ter até 1.000 caracteres.",
  erro: "Não conseguimos salvar. Tente de novo.",
};

function Item({ c, treinador, conteudoId, respostas }: { c: Comentario; treinador: boolean; conteudoId: string; respostas?: Comentario[] }) {
  return (
    <li className="comentario">
      <div className="comentario-topo">
        <b>{c.autor_treinador ? c.autor_nome : nomeCurto(c.autor_nome)}</b>
        {c.autor_treinador && <span className="pill">Treinador</span>}
        <span className="quando">{quando(c.criado_em)}</span>
      </div>
      {!(c.anexo && c.texto === `📎 ${c.anexo_nome}`) && <p>{c.texto}</p>}
      {c.anexo_url && (
        c.anexo_tipo?.startsWith("image/") ? (
          <a className="anexo-foto" href={c.anexo_url} target="_blank" rel="noopener">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={c.anexo_url} alt={c.anexo_nome ?? "Foto anexada"} loading="lazy" />
          </a>
        ) : (
          <a className="anexo-arquivo" href={c.anexo_url} target="_blank" rel="noopener">
            <span className="anexo-ic" aria-hidden="true">{c.anexo_tipo === "application/pdf" ? "PDF" : "📄"}</span>
            <span><b>{c.anexo_nome ?? "Anexo"}</b><small>Toque para abrir ou baixar</small></span>
          </a>
        )
      )}
      <div className="comentario-acoes">
        {!c.pai_id && (
          <details>
            <summary>Responder</summary>
            <FormComentario conteudoId={conteudoId} paiId={c.id} podeAnexar={treinador} placeholder="Escreva sua resposta" botao="Responder" linhas={2} />
          </details>
        )}
        {(c.meu || treinador) && (
          <form action="/aluno/forum/comentar" method="post">
            <input type="hidden" name="acao" value="apagar" />
            <input type="hidden" name="conteudo_id" value={conteudoId} />
            <input type="hidden" name="id" value={c.id} />
            <button className="btn-link" type="submit">Apagar</button>
          </form>
        )}
      </div>
      {respostas && respostas.length > 0 && (
        <ul className="respostas">
          {respostas.map((r) => <Item key={r.id} c={r} treinador={treinador} conteudoId={conteudoId} />)}
        </ul>
      )}
    </li>
  );
}

export default async function VideoPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ erro?: string }>;
}) {
  const { id } = await params;
  const { erro } = await searchParams;
  const sessao = await getSessao();
  if (!sessao) redirect(`/entrar?voltar=/aluno/forum/${id}`);
  const { supabase, user, perfil } = sessao;
  const treinador = perfil?.papel === "treinador";
  if (!(perfil?.status === "ativo" || treinador)) redirect("/aluno/forum");

  const { data: v } = await supabase.from("conteudos").select("*").eq("id", id).maybeSingle();
  if (!v) notFound();
  const [{ data: lista }, { data: visto }] = await Promise.all([
    supabase.rpc("comentarios_do_conteudo", { p_conteudo: id }),
    supabase.from("videos_vistos").select("blocos, duracao_s, concluido").eq("user_id", user.id).eq("conteudo_id", id).maybeSingle<{ blocos: number[]; duracao_s: number; concluido: boolean }>(),
  ]);
  const comentarios = (lista ?? []) as Comentario[];
  // links temporários (1 h) para os anexos
  const comAnexo = comentarios.filter((c) => c.anexo);
  if (comAnexo.length) {
    const { data: urls } = await supabase.storage.from("anexos-forum").createSignedUrls(comAnexo.map((c) => c.anexo!), 3600);
    comAnexo.forEach((c, i) => { c.anexo_url = urls?.[i]?.signedUrl ?? null; });
  }
  const raiz = comentarios.filter((c) => !c.pai_id);
  const filhos = (pid: string) => comentarios.filter((c) => c.pai_id === pid);
  const insta = v.parceiro_instagram?.replace(/^@/, "");

  return (
    <>
      <AppHeader nome={perfil?.nome ?? user.email} treinador={treinador} />
      <main className="app-shell">
        <div className="wrap video-pagina">
          <Link className="voltar" href={`/aluno/forum?aba=${v.aba}`}>← Voltar para {ABAS[v.aba as Aba] ?? "o Fórum"}</Link>
          <div className="eyebrow" style={{ marginTop: 18 }}>{CATEGORIAS_FORUM[v.categoria as CategoriaForum]?.nome}</div>
          <h1 className="video-h1">{v.titulo}</h1>
          {v.parceiro_nome && (
            <p className="parceiro">
              Com <b>{v.parceiro_nome}</b>
              {insta && <> · <a href={`https://instagram.com/${insta}`} target="_blank" rel="noopener noreferrer">@{insta}</a></>}
            </p>
          )}

          <PlayerVideo conteudoId={id} youtubeId={v.youtube_id} titulo={v.titulo} pctInicial={visto ? Math.round(Math.min(1, (visto.blocos?.length ?? 0) / Math.max(1, Math.ceil(visto.duracao_s / 10))) * 100) : 0} concluidoInicial={Boolean(visto?.concluido)} />
          {v.descricao && <p className="video-descricao">{v.descricao}</p>}

          <section className="comentarios" id="comentarios">
            <h2>Dúvidas e comentários{comentarios.length ? ` (${comentarios.length})` : ""}</h2>
            <FormComentario conteudoId={id} podeAnexar={treinador} placeholder={treinador ? "Escreva um comentário ou anexe um material para os alunos." : "Ficou com alguma dúvida? Pergunta aqui."} botao="Comentar" />
            {erro && <p className="msg erro">{MSG[erro] ?? "Algo deu errado."}</p>}
            {raiz.length === 0 ? (
              <p className="regra">Ninguém comentou ainda. Comece a conversa!</p>
            ) : (
              <ul className="lista-comentarios">
                {raiz.map((c) => <Item key={c.id} c={c} treinador={treinador} conteudoId={id} respostas={filhos(c.id)} />)}
              </ul>
            )}
          </section>
        </div>
      </main>
    </>
  );
}
