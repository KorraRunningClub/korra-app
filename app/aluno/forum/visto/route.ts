import { NextResponse, type NextRequest } from "next/server";
import { getSessao } from "@/lib/supabase/server";
import { createAdmin } from "@/lib/supabase/admin";

const PCT_CONCLUIDO = 0.9; // assistiu 90% do vídeo de verdade = concluído

// Recebe os pedaços de 10 s que o aluno assistiu e junta com o que já tinha.
export async function POST(request: NextRequest) {
  const sessao = await getSessao().catch(() => null);
  if (!sessao) return NextResponse.json({ erro: "login" }, { status: 401 });
  const corpo = (await request.json().catch(() => null)) as { conteudo_id?: string; blocos?: number[]; duracao?: number } | null;
  const id = String(corpo?.conteudo_id ?? "");
  const duracao = Math.round(Number(corpo?.duracao ?? 0));
  if (!/^[0-9a-f-]{36}$/.test(id) || !(duracao > 0 && duracao < 6 * 3600)) return NextResponse.json({ erro: "dados" }, { status: 400 });
  const max = Math.ceil(duracao / 10);
  const novos = (corpo?.blocos ?? []).map(Number).filter((b) => Number.isInteger(b) && b >= 0 && b < max);

  // só conta vídeo que o aluno pode ver (liberado)
  const { data: video } = await sessao.supabase.from("conteudos").select("id").eq("id", id).maybeSingle();
  if (!video) return NextResponse.json({ erro: "video" }, { status: 404 });

  const admin = createAdmin();
  const { data: antes } = await admin.from("videos_vistos").select("blocos, concluido, concluido_em").eq("user_id", sessao.user.id).eq("conteudo_id", id).maybeSingle<{ blocos: number[]; concluido: boolean; concluido_em: string | null }>();
  const blocos = [...new Set([...(antes?.blocos ?? []), ...novos])].sort((a, b) => a - b);
  const pct = Math.min(1, blocos.length / max);
  const concluido = Boolean(antes?.concluido) || pct >= PCT_CONCLUIDO;
  const { error } = await admin.from("videos_vistos").upsert({
    user_id: sessao.user.id, conteudo_id: id, blocos, duracao_s: duracao, concluido,
    concluido_em: antes?.concluido_em ?? (concluido ? new Date().toISOString() : null), atualizado_em: new Date().toISOString(),
  }, { onConflict: "user_id,conteudo_id" });
  if (error) return NextResponse.json({ erro: "salvar" }, { status: 500 });
  return NextResponse.json({ pct: Math.round(pct * 100), concluido });
}
