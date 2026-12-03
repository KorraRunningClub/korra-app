import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessao } from "@/lib/supabase/server";
import { AppHeader } from "@/components/AppHeader";
import { TabelaZonas } from "@/components/TabelaZonas";
import { IconeHorario } from "@/components/IconeHorario";
import { UniversoFx } from "@/components/universo/UniversoFx";
import { Pista } from "@/components/universo/Pista";
import { TESTES, calcularZonas, mmss, type Teste } from "@/lib/zonas";
import { hojeSP, mes, semana } from "@/lib/semana";
import { semestre } from "@/lib/semestral";
import { calcularCiclo, inicioPadrao } from "@/lib/ciclo";
import { CONQUISTAS } from "@/lib/conquistas";
import { progressoConquistas, proximaConquista, totalConquistadas } from "@/lib/conquistas-progresso";
import { CATEGORIAS_FORUM, type CategoriaForum } from "@/lib/forum";

export const metadata = { title: "Minha área · Korrá Running Club" };

const STATUS: Record<string, { rotulo: string; texto: string }> = {
  ativo: { rotulo: "Ativo", texto: "Sua matrícula está em dia. Bons treinos!" },
  pendente: {
    rotulo: "Aguardando ativação",
    texto: "Recebemos seu cadastro. Assim que o pagamento for confirmado, seu acesso é liberado.",
  },
  bloqueado: {
    rotulo: "Acesso pausado",
    texto: "Identificamos uma mensalidade em aberto. Regularize pelo WhatsApp (48) 98500-1468 para voltar.",
  },
};

type Atv = { id: number; inicio_local: string; distancia_m: number; tempo_mov_s: number; nome: string | null };
type Extra = { id: string; data: string; inicio_local: string | null; descricao: string | null; tipo: string; categorias: string[] | null };
type Insc = { id: string; categoria: string; ciclo_semanas: number | null; ciclo_inicio: string | null; ciclo_meta: number | null; ciclo_ajustes: Record<string, number> | null; provas: { nome: string; data: string } };

const km = (m: number) => (m / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 });
const diaCurto = (iso: string, hoje: string) => {
  const d = iso.slice(0, 10);
  if (d === hoje) return "Hoje";
  const ontem = new Date(Date.parse(`${hoje}T12:00:00Z`) - 86400000).toISOString().slice(0, 10);
  if (d === ontem) return "Ontem";
  return new Date(`${d}T12:00:00Z`).toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit", timeZone: "UTC" }).replace(".", "");
};
const NOME_EXTRA: Record<string, string> = { forca: "Treino de força", mobilidade: "Mobilidade", corrida: "Corrida", outro: "Treino complementar" };

export default async function AlunoPage({
  searchParams,
}: {
  searchParams: Promise<{ salvo?: string }>;
}) {
  const sessao = await getSessao();
  if (!sessao) redirect("/entrar");
  const { supabase, user, perfil } = sessao;
  const { salvo } = await searchParams;

  const { data: extra } = await supabase
    .from("perfis")
    .select("*")
    .eq("id", user.id)
    .single<{ cadastro_completo: boolean; valor_mensal: number | null; foto_fundo?: string | null }>();
  const valor = extra?.valor_mensal === null || extra?.valor_mensal === undefined ? 165 : Number(extra.valor_mensal);
  if (perfil?.papel !== "treinador" && !extra?.cadastro_completo) redirect("/aluno/cadastro");
  const status = STATUS[perfil?.status ?? "pendente"];
  const primeiroNome = perfil?.nome?.split(" ")[0];
  const hoje = hojeSP();
  const m = mes(0), sem = semana(0), smt = semestre(0);

  const [teste, foto, doMes, daSemana, ultimas, extras, seqs, inscs, conteudo, progresso] = await Promise.all([
    supabase.from("testes_zonas").select("teste, data, tempo_s").eq("user_id", user.id)
      .order("data", { ascending: false }).order("criado_em", { ascending: false }).limit(1).maybeSingle<{ teste: Teste; data: string; tempo_s: number }>(),
    extra?.foto_fundo ? supabase.storage.from("fotos").createSignedUrl(extra.foto_fundo, 3600) : Promise.resolve(null),
    supabase.from("atividades").select("distancia_m").eq("user_id", user.id).gte("inicio_local", m.inicio).lt("inicio_local", m.fim),
    supabase.from("atividades").select("distancia_m").eq("user_id", user.id).gte("inicio_local", sem.inicio).lt("inicio_local", sem.fim),
    supabase.from("atividades").select("id, inicio_local, distancia_m, tempo_mov_s, nome").eq("user_id", user.id).order("inicio_local", { ascending: false }).limit(4),
    supabase.from("treinos_extras").select("id, data, inicio_local, descricao, tipo, categorias").eq("user_id", user.id).order("data", { ascending: false }).limit(4),
    supabase.from("sequencias_semestre").select("semanas_ok").eq("user_id", user.id).eq("semestre", smt.chave).maybeSingle<{ semanas_ok: string[] }>(),
    supabase.from("prova_inscricoes").select("id, categoria, ciclo_semanas, ciclo_inicio, ciclo_meta, ciclo_ajustes, provas!inner(nome, data)")
      .eq("user_id", user.id).eq("status", "inscrito").gte("provas.data", hoje),
    supabase.from("conteudos").select("id, titulo, categoria").order("criado_em", { ascending: false }).limit(1).maybeSingle<{ id: string; titulo: string; categoria: string }>(),
    progressoConquistas(supabase, user.id).catch(() => ({})),
  ]);
  const ultTeste = teste.data;
  const zonas = ultTeste ? calcularZonas(ultTeste.teste, ultTeste.tempo_s) : null;
  const fotoUrl = foto && "data" in foto ? foto.data?.signedUrl ?? null : null;
  const kmMes = (doMes.data ?? []).reduce((a, x) => a + Number(x.distancia_m), 0);
  const corridasMes = (doMes.data ?? []).length;
  const kmSemana = (daSemana.data ?? []).reduce((a, x) => a + Number(x.distancia_m), 0);
  const semanasOk = seqs.data?.semanas_ok?.length ?? 0;
  const ganhas = totalConquistadas(progresso);
  const proxConq = proximaConquista(progresso);
  const provas = ((inscs.data ?? []) as unknown as Insc[]).sort((a, b) => a.provas.data.localeCompare(b.provas.data));
  const proxProva = provas[0] ?? null;
  const alvo = provas.find((p) => p.categoria === "alvo" && p.ciclo_semanas && p.ciclo_meta) ?? null;
  const diasAte = (d: string) => Math.max(0, Math.round((Date.parse(`${d}T12:00:00Z`) - Date.parse(`${hoje}T12:00:00Z`)) / 86400000));

  // ciclo da prova-alvo (planeta do centro)
  let ciclo: ReturnType<typeof calcularCiclo> | null = null;
  if (alvo) {
    const ini = alvo.ciclo_inicio ?? inicioPadrao(alvo.provas.data, alvo.ciclo_semanas!);
    const [{ data: a }, { data: e }] = await Promise.all([
      supabase.from("atividades").select("inicio_local").eq("user_id", user.id).gte("inicio_local", `${ini}T00:00:00`),
      supabase.from("treinos_extras").select("data").eq("user_id", user.id).gte("data", ini),
    ]);
    const datas = [...(a ?? []).map((x) => String(x.inicio_local).slice(0, 10)), ...(e ?? []).map((x) => x.data as string)];
    ciclo = calcularCiclo({ semanas: alvo.ciclo_semanas!, inicio: alvo.ciclo_inicio, meta: alvo.ciclo_meta!, ajustes: alvo.ciclo_ajustes, dataProva: alvo.provas.data }, datas, hoje);
  }

  // últimas atividades: corridas + complementares
  const lista = [
    ...((ultimas.data ?? []) as Atv[]).map((a) => ({
      chave: `a${a.id}`, quando: a.inicio_local, titulo: a.nome || "Corrida", hora: String(a.inicio_local).slice(11, 16),
      valor: `${km(Number(a.distancia_m))} km`, detalhe: Number(a.distancia_m) > 0 ? `${mmss(Math.round(a.tempo_mov_s / (Number(a.distancia_m) / 1000)))}/km` : "",
    })),
    ...((extras.data ?? []) as Extra[]).map((x) => ({
      chave: `e${x.id}`, quando: x.inicio_local ?? `${x.data}T12:00:00`, titulo: NOME_EXTRA[x.tipo] ?? "Treino", hora: x.inicio_local ? String(x.inicio_local).slice(11, 16) : "",
      valor: "", detalhe: (x.categorias ?? []).join(", ") || x.descricao || "",
    })),
  ].sort((a, b) => b.quando.localeCompare(a.quando)).slice(0, 4);

  return (
    <div className="escuro uni-tema">
      <div className="uni-fundo" aria-hidden="true">
        <div className="uni-ceu" />
        {fotoUrl && <div className="uni-foto" style={{ backgroundImage: `url("${fotoUrl}")` }} />}
        <div className="uni-planeta" />
        <Pista />
      </div>
      <UniversoFx />
      <AppHeader nome={perfil?.nome ?? user.email} treinador={perfil?.papel === "treinador"} />
      <main className="app-shell uni-main">
        <div className="wrap">
          {salvo && <p className="msg" style={{ marginBottom: 18 }}>Cadastro salvo. Obrigado!</p>}

          <section className="uni-hero">
            <div className="uni-texto">
              <h1><span className="l1">Bem-vindo,</span><br /><em>{primeiroNome ?? "atleta"}.</em></h1>
              <p className="uni-sub">Conteúdos, Ranking, Desafios, Conquistas.<br />Seu universo de corrida está aqui.</p>
              <p className="uni-status"><span className={`pill ${perfil?.status ?? "pendente"}`}>{status.rotulo}</span> {status.texto}</p>
              <div className="uni-botoes">
                <Link className="uni-btn cheio" href={alvo ? "/aluno/provas" : "/aluno/ranking"}>{alvo ? "Ver meu ciclo ↗" : "Ver o ranking ↗"}</Link>
                <a className="uni-btn" href="#zonas">Minhas zonas ▷</a>
              </div>
              {!fotoUrl && <p className="uni-dica"><Link href="/aluno/cadastro">+ Colocar uma foto sua no fundo</Link></p>}
            </div>

            <div className="uni-orbita">
              <div className="uni-plano">
                <span className="uni-anel a1" /><span className="uni-anel a2" /><span className="uni-anel a3" />
                {[["122%", "60s", "-8s"], ["98%", "42s", "-20s"], ["76%", "30s", "-3s"]].map(([w, d, atraso], i) => (
                  <span key={i} className="uni-giro" style={{ width: w, height: w, animationDuration: d, animationDelay: atraso }}>
                    <span className="uni-lua-pos"><span className="uni-lua-contra" style={{ animationDuration: d, animationDelay: atraso }}><span className={`uni-lua l${i}`} /></span></span>
                  </span>
                ))}
              </div>
              <div className="uni-nucleo">
                {ciclo && alvo ? (
                  <>
                    <small>{alvo.provas.nome}</small>
                    <strong>{ciclo.comecou && ciclo.atual ? `Semana ${ciclo.atual.n}/${ciclo.semanas.length}` : `${ciclo.semanas.length} semanas`}</strong>
                    {ciclo.atual && <span className="up">↑ {ciclo.atual.feitos}/{ciclo.atual.meta} treinos nesta semana</span>}
                    <span className="uni-barra"><span style={{ width: `${ciclo.pctDias}%` }} /></span>
                    <small>{ciclo.faltam === 0 ? "é hoje!" : `faltam ${ciclo.faltam} dias`}</small>
                  </>
                ) : (
                  <>
                    <small>Km em {m.nome.split(" ")[0]}</small>
                    <strong>{km(kmMes)} km</strong>
                    <span className="up">{corridasMes} {corridasMes === 1 ? "corrida" : "corridas"} no mês</span>
                  </>
                )}
              </div>
              <Link href="/aluno#zonas" className="uni-chip c1"><span className="ic" style={{ background: "#4E8A4A" }}>Z</span><span className="k">VDOT</span><b>{zonas ? zonas.vdot.toFixed(1).replace(".", ",") : "—"}</b><span className="v">{ultTeste ? `teste ${TESTES[ultTeste.teste].curto}` : "faça seu 1º teste"}</span></Link>
              <Link href="/aluno/ranking" className="uni-chip c2"><span className="ic" style={{ background: "var(--amarelo)", color: "#111" }}>km</span><span className="k">Esta semana</span><b>{km(kmSemana)} km</b><span className="v">{(daSemana.data ?? []).length} corridas</span></Link>
              <Link href="/aluno/conquistas" className="uni-chip c3"><span className="ic" style={{ background: "#7B57A6" }}>★</span><span className="k">Próxima conquista</span><b>{proxConq ? proxConq.c.nome : "Todas suas!"}</b><span className="v">{proxConq ? `${proxConq.feito} de ${proxConq.c.meta}` : `${ganhas} conquistas`}</span></Link>
              <Link href="/aluno/provas" className="uni-chip c4"><span className="ic" style={{ background: "#E8622C" }}>⚑</span><span className="k">Próxima prova</span><b>{proxProva ? proxProva.provas.nome : "Nenhuma ainda"}</b><span className="v">{proxProva ? `faltam ${diasAte(proxProva.provas.data)} dias` : "adicione uma prova"}</span></Link>
            </div>

            <div className="uni-lado">
              <div className="uni-painel">
                <h3>Minhas zonas <a href="#zonas">Ver todas</a></h3>
                {zonas ? zonas.zonas.map((z, i) => (
                  <div key={z.n} className={`uni-zbar zona-${z.n}`}>
                    <span className="zona-num">Z{z.n}</span><i style={{ width: `${40 + i * 12}%` }} /><span>{mmss(z.paceLento)}–{mmss(z.paceRapido)}</span>
                  </div>
                )) : <p className="regra">Suas zonas aparecem aqui depois do seu primeiro teste (1600 m, 3000 m ou 5 km).</p>}
              </div>
              <div className="uni-painel">
                <h3>Últimas atividades <Link href="/aluno/ranking">Ver todas</Link></h3>
                {lista.length === 0 ? <p className="regra">Conecte o Strava no Ranking para suas atividades aparecerem aqui.</p> : lista.map((a) => (
                  <div key={a.chave} className="uni-linha">
                    <span className="ic">{a.chave.startsWith("a") ? <IconeHorario inicioLocal={a.quando} /> : "💪"}</span>
                    <div><span className="t">{a.titulo}</span><small>{diaCurto(a.quando, hoje)}{a.hora ? ` · ${a.hora}` : ""}</small></div>
                    <div className="dir">{a.valor}<small>{a.detalhe}</small></div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="uni-base">
            <div className="uni-numeros">
              <div><small>Km no mês</small><strong>{km(kmMes)}</strong><span>{corridasMes} corridas</span></div>
              <div><small>Km na semana</small><strong>{km(kmSemana)}</strong><span>desde segunda</span></div>
              <div><small>Semanas completas</small><strong>{semanasOk}</strong><span>no semestre</span></div>
              <div><small>Conquistas</small><strong>{ganhas}</strong><span>de {CONQUISTAS.length}</span></div>
            </div>
            {conteudo.data ? (
              <Link className="uni-convite" href={`/aluno/forum/${conteudo.data.id}`}>
                <span>✦</span><div><b>Novo no Fórum</b><small>{CATEGORIAS_FORUM[conteudo.data.categoria as CategoriaForum]?.nome} · {conteudo.data.titulo}</small></div><span className="seta">›</span>
              </Link>
            ) : (
              <Link className="uni-convite" href="/aluno/forum"><span>✦</span><div><b>Fórum Korrá</b><small>Comece por aqui</small></div><span className="seta">›</span></Link>
            )}
          </section>

          <div className="grid-cards uni-cards">
            <div className="tile">
              <span className="k">Plano</span>
              <span className="v">Mensal</span>
              <span>{valor === 0 ? "Gratuito" : `${valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}/mês`} · presencial + online</span>
            </div>
            <div className="tile">
              <span className="k">Treinos presenciais</span>
              <span>Terças e quintas, 19h30 · Pedra Branca (R. das Baronesas, 663)</span>
              <span>2 terças por mês no Parque de Coqueiros</span>
            </div>
            <div className="tile">
              <span className="k">Meus dados</span>
              <span>Nome, WhatsApp, objetivo e autorizações.</span>
              <a className="link-mapa" href="/aluno/cadastro">Editar cadastro →</a>
            </div>
            <div className="tile">
              <span className="k">Desafios</span>
              <span>Corrida mais longa, mais rápida e maior quilometragem da semana.</span>
              <a className="link-mapa" href="/aluno/ranking">Ver ranking →</a>
            </div>
            <div className="tile">
              <span className="k">Fórum</span>
              <span>Comece por aqui, técnica e os complementares: fisioterapia, nutrição e força.</span>
              <a className="link-mapa" href="/aluno/forum">Ver conteúdos →</a>
            </div>
            <div className="tile">
              <span className="k">Diz Aí Como Foi</span>
              <span>Posta a foto ou o vídeo do treino. Some em 24 horas.</span>
              <a className="link-mapa" href="/aluno/diz-ai">Ver a comunidade →</a>
            </div>
            <div className="tile">
              <span className="k">Em breve</span>
              <span>Pagamento pelo app.</span>
            </div>
          </div>


          <section id="zonas" className="uni-painel" style={{ marginTop: 40 }}>
            <h2 className="sub-provas">Minhas zonas de treino</h2>
            {ultTeste ? (
              <>
                <p className="regra" style={{ marginTop: 6 }}>Pelo seu {TESTES[ultTeste.teste].nome} em {ultTeste.data.split("-").reverse().join("/")}. Pace mais lento à esquerda, mais rápido à direita.</p>
                <div className="zonas-destaque"><TabelaZonas teste={ultTeste.teste} tempoS={ultTeste.tempo_s} /></div>
              </>
            ) : (
              <p className="regra" style={{ marginTop: 6 }}>Suas zonas aparecem aqui depois do seu primeiro teste (1600 m, 3000 m ou 5 km).</p>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
