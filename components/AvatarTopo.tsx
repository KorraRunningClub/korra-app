import Link from "next/link";
import { getSessao } from "@/lib/supabase/server";

// Caixinha no topo com a foto (ou as iniciais) e o nome. Clicar leva para editar a foto.
export async function AvatarTopo({ nome }: { nome: string }) {
  let url: string | null = null;
  try {
    const sessao = await getSessao();
    if (sessao) {
      const { data } = await sessao.supabase.from("perfis").select("*").eq("id", sessao.user.id).maybeSingle<{ foto_perfil?: string | null }>();
      if (data?.foto_perfil) url = (await sessao.supabase.storage.from("fotos").createSignedUrl(data.foto_perfil, 3600)).data?.signedUrl ?? null;
    }
  } catch {}
  const iniciais = nome.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("") || "?";
  return (
    <Link className="avatar-topo" href="/aluno/cadastro#foto-perfil" title="Editar minha foto" aria-label={`${nome}: editar minha foto`}>
      <span className="avatar-img" style={url ? { backgroundImage: `url("${url}")` } : undefined}>{!url && iniciais}<i aria-hidden="true">✎</i></span>
      <span className="aluno">{nome}</span>
    </Link>
  );
}
