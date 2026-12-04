import { getSessao } from "@/lib/supabase/server";
import { UniversoFx } from "./UniversoFx";
import { Pista } from "./Pista";
import { Assistente } from "@/components/Assistente";

// Tema "universo": céu verde-escuro, estrelas, pista apagada e a foto de fundo do aluno.
export async function TemaUniverso({ children }: { children: React.ReactNode }) {
  let fotoUrl: string | null = null;
  let nome: string | null = null;
  let logado = false;
  try {
    const sessao = await getSessao();
    if (sessao) {
      logado = true;
      nome = sessao.perfil?.nome?.split(" ")[0] ?? null;
      const { data } = await sessao.supabase.from("perfis").select("*").eq("id", sessao.user.id).maybeSingle<{ foto_fundo?: string | null }>();
      if (data?.foto_fundo) fotoUrl = (await sessao.supabase.storage.from("fotos").createSignedUrl(data.foto_fundo, 3600)).data?.signedUrl ?? null;
    }
  } catch {}
  return (
    <div className="escuro uni-tema">
      <div className="uni-fundo" aria-hidden="true">
        <div className="uni-ceu" />
        {fotoUrl && <div className="uni-foto" style={{ backgroundImage: `url("${fotoUrl}")` }} />}
        <div className="uni-planeta" />
        <Pista />
      </div>
      <UniversoFx />
      {children}
      {logado && <Assistente nome={nome} />}
    </div>
  );
}
