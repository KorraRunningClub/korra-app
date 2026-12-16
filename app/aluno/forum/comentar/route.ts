import { NextResponse, type NextRequest } from "next/server";
import { getSessao } from "@/lib/supabase/server";
import { createAdmin } from "@/lib/supabase/admin";

// Comentar, responder ou apagar comentário no fórum.
export async function POST(request: NextRequest) {
  const form = await request.formData();
  const conteudoId = String(form.get("conteudo_id") ?? "");
  const ir = (q = "") => NextResponse.redirect(new URL(`/aluno/forum/${conteudoId}${q}#comentarios`, request.url), { status: 303 });
  const sessao = await getSessao();
  if (!sessao) return NextResponse.redirect(new URL("/entrar", request.url), { status: 303 });

  if (form.get("acao") === "apagar") {
    const cid = String(form.get("id") ?? "");
    const { data: antes } = await sessao.supabase.from("comentarios").select("anexo").eq("id", cid).maybeSingle<{ anexo: string | null }>();
    const { error } = await sessao.supabase.from("comentarios").delete().eq("id", cid);
    if (!error && antes?.anexo) await createAdmin().storage.from("anexos-forum").remove([antes.anexo]).catch(() => {});
    return ir();
  }

  const pai = String(form.get("pai_id") ?? "") || null;
  // anexo: só o treinador, e só dentro da pasta deste vídeo
  const caminho = String(form.get("anexo") ?? "");
  const anexo = sessao.perfil?.papel === "treinador" && caminho.startsWith(`${conteudoId}/`) && !caminho.includes("..") ? caminho : null;
  const anexoNome = anexo ? String(form.get("anexo_nome") ?? "").trim().slice(0, 120) || "Anexo" : null;
  const anexoTipo = anexo ? String(form.get("anexo_tipo") ?? "").slice(0, 100) || null : null;
  const texto = String(form.get("texto") ?? "").trim() || (anexo ? `📎 ${anexoNome}` : "");
  if (!texto) return ir("?erro=vazio");
  if (texto.length > 1000) return ir("?erro=longo");

  const { error } = await sessao.supabase.from("comentarios").insert({
    conteudo_id: conteudoId, autor_id: sessao.user.id, pai_id: pai, texto,
    ...(anexo ? { anexo, anexo_nome: anexoNome, anexo_tipo: anexoTipo } : {}),
  });
  if (error) {
    console.error("comentar", error);
    return ir("?erro=erro");
  }
  return ir();
}
