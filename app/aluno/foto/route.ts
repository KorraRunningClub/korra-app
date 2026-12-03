import { NextResponse, type NextRequest } from "next/server";
import { getSessao } from "@/lib/supabase/server";
import { createAdmin } from "@/lib/supabase/admin";

// Liga (ou remove) a foto de fundo do aluno. O arquivo já foi enviado pelo navegador para o bucket "fotos".
export async function POST(request: NextRequest) {
  const sessao = await getSessao();
  if (!sessao) return NextResponse.json({ erro: "login" }, { status: 401 });
  const corpo = (await request.json().catch(() => null)) as { caminho?: string | null } | null;
  const uid = sessao.user.id;
  const caminho = corpo?.caminho ?? null;
  if (caminho !== null && (!caminho.startsWith(`${uid}/`) || caminho.includes(".."))) return NextResponse.json({ erro: "dados" }, { status: 400 });
  const db = sessao.supabase;
  const { data: antes } = await db.from("perfis").select("foto_fundo").eq("id", uid).single<{ foto_fundo: string | null }>();
  const { error } = await db.from("perfis").update({ foto_fundo: caminho }).eq("id", uid);
  if (error) return NextResponse.json({ erro: error.message }, { status: 500 });
  if (antes?.foto_fundo && antes.foto_fundo !== caminho) await createAdmin().storage.from("fotos").remove([antes.foto_fundo]).catch(() => {});
  return NextResponse.json({ ok: true });
}
