import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessao } from "@/lib/supabase/server";
import { AppHeader } from "@/components/AppHeader";
import { ABAS, CATEGORIAS_FORUM, type Aba, type CategoriaForum, quando, thumb } from "@/lib/forum";

export const metadata = { title: "Fórum · Korrá Running Club" };

type Conteudo = {
  id: string; aba: Aba; categoria: CategoriaForum; titulo: string; youtube_id: string;
  parceiro_nome: string | null; criado_em: string; liberado?: boolean;
};
type Trancado = { id: string; aba: Aba; categoria: CategoriaForum; titulo: string; parceiro_nome: string | null; criado_em: string };

export default async function ForumPage({
  searchParams,
}: {
  searchParams: Promise<{ aba?: string; cat?: string }>;
}) {
  const sessao = await getSessao();
  if (!sessao) redirect("/entrar?voltar=/aluno/forum");
  const { supabase, user, perfil } = sessao;
  const treinador = perfil?.papel === "treinador";
  const liberado = perfil?.status === "ativo" || treinador;
  const q = await searchParams;
  const aba: Aba = q.aba === "dicas" ? "dicas" : "conteudos";
  const cats = Object.entries(CATEGORIAS_FORUM).filter(([, c]) => c.aba === aba && !c.oculta) as [CategoriaForum, { nome: string }][];
  const cat = cats.find(([k]) => k === q.cat)?.[0];

  let itens: Conteudo[] = [];
  let trancados: Trancado[] = [];
  let vistos = new Set<string>();
  if (liberado) {
    let consulta = supabase.from("conteudos")
      .select("*")
      .eq("aba", aba).order("criado_em", { ascending: false });
    if (cat) consulta = consulta.eq("categoria", cat);
    const { data } = await consulta;
    itens = (data ?? []) as Conteudo[];
    const { data: vv } = await supabase.from("videos_vistos").select("conteudo_id").eq("user_id", user.id).eq("concluido", true);
    vistos = new Set((vv ?? []).map((x) => x.conteudo_id as string));
    if (!treinador) {
      const { data: tr } = await supabase.rpc("conteudos_trancados", { p_aba: aba });
      trancados = ((tr ?? []) as Trancado[]).filter((t) => !cat || t.categoria === cat);
    }
  }
  // trancados aparecem primeiro ("Em breve"), depois os liberados
  const cards = [
    ...trancados.map((t) => ({ ...t, youtube_id: "", trancado: true })),
    ...itens.map((v) => ({ ...v, trancado: v.liberado === false })),
  ];

  return (
    <>
      <AppHeader nome={perfil?.nome ?? user.email} treinador={treinador} />
      <main className="app-shell">
        <div className="wrap">
          <div className="eyebrow">Fórum Korrá</div>
          <h1 style={{ marginTop: 14 }}>{ABAS[aba]}</h1>
          <p style={{ marginTop: 12 }}>
            {aba === "dicas"
              ? "Fisioterapia, nutrição e força: o que complementa a sua corrida, com os nossos parceiros."
              : "O essencial da Korrá. Novo por aqui? Comece pelo “Comece por aqui”."}
          </p>

          {!liberado ? (
            <p className="msg" style={{ marginTop: 24 }}>Os conteúdos liberam assim que sua matrícula estiver ativa.</p>
          ) : (
            <>
              <div className="forum-abas" role="tablist">
                {(Object.keys(ABAS) as Aba[]).map((a) => (
                  <Link key={a} href={`/aluno/forum?aba=${a}`} role="tab" aria-selected={a === aba} className={`forum-aba${a === aba ? " ativa" : ""}`}>
                    {ABAS[a]}
                  </Link>
                ))}
                {treinador && <Link className="forum-publicar" href="/treinador/conteudos">+ Publicar vídeo</Link>}
              </div>

              <div className="chips">
                <Link href={`/aluno/forum?aba=${aba}`} className={`chip${!cat ? " ativo" : ""}`}>Todos</Link>
                {cats.map(([k, c]) => (
                  <Link key={k} href={`/aluno/forum?aba=${aba}&cat=${k}`} className={`chip${cat === k ? " ativo" : ""}`}>{c.nome}</Link>
                ))}
              </div>

              {cards.length === 0 ? (
                <p className="msg" style={{ marginTop: 20 }}>
                  Nenhum vídeo aqui ainda.{treinador ? " Publique o primeiro em “+ Publicar vídeo”." : " Em breve tem novidade."}
                </p>
              ) : (
                <div className="videos">
                  {cards.map((v) => {
                    const corpo = (
                      <>
                        <span className={`video-thumb${v.trancado ? " trancada" : ""}`}>
                          {v.youtube_id ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img src={thumb(v.youtube_id)} alt="" loading="lazy" />
                          ) : <span className="thumb-vazia" aria-hidden="true" />}
                          {v.trancado ? (
                            <span className="cadeado" aria-hidden="true">
                              <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
                              <b>{treinador ? "Trancado" : "Em breve"}</b>
                            </span>
                          ) : <span className="play" aria-hidden="true">▶</span>}
                        </span>
                        <span className="video-info">
                          <span className="video-cat">{CATEGORIAS_FORUM[v.categoria]?.nome}{vistos.has(v.id) && <span className="video-visto"> · ✓ Assistido</span>}</span>
                          <span className="video-titulo">{v.titulo}</span>
                          <span className="video-meta">{v.parceiro_nome ? `${v.parceiro_nome} · ` : ""}{quando(v.criado_em)}</span>
                        </span>
                      </>
                    );
                    // aluno não abre o trancado; o treinador abre para conferir
                    return v.trancado && !treinador
                      ? <div key={v.id} className="video-card trancado" aria-label={`${v.titulo} (em breve)`}>{corpo}</div>
                      : <Link key={v.id} href={`/aluno/forum/${v.id}`} className={`video-card${v.trancado ? " trancado" : ""}`}>{corpo}</Link>;
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </>
  );
}
