import { NextResponse, type NextRequest } from "next/server";
import { getSessao } from "@/lib/supabase/server";
import { createAdmin } from "@/lib/supabase/admin";

// Liga (ou remove) a foto de fundo ou a foto de perfil do aluno. O arquivo já foi enviado pelo navegador para o bucket "fotos".
export async function POST(request: NextRequest) {
  const sessao = await getSessao();
  if (!sessao) return NextResponse.json({ erro: "login" }, { status: 401 });
  const corpo = (await request.json().catch(() => null)) as { caminho?: string | null; tipo?: string } | null;
  const coluna = corpo?.tipo === "perfil" ? "foto_perfil" : "foto_fundo";
  const uid = sessao.user.id;
  const caminho = corpo?.caminho ?? null;
  if (caminho !== null && (!caminho.startsWith(`${uid}/`) || caminho.includes(".."))) return NextResponse.json({ erro: "dados" }, { status: 400 });
  const db = sessao.supabase;
  const { data: antes } = await db.from("perfis").select(coluna).eq("id", uid).single<Record<string, string | null>>();
  const { error } = await db.from("perfis").update({ [coluna]: caminho }).eq("id", uid);
  if (error) return NextResponse.json({ erro: error.message }, { status: 500 });
  const velho = antes?.[coluna];
  if (velho && velho !== caminho) await createAdmin().storage.from("fotos").remove([velho]).catch(() => {});
  return NextResponse.json({ ok: true });
}
