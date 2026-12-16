"use client";

import { useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

// Formulário de comentário/resposta. O treinador pode anexar PDF, foto ou arquivo (até 25 MB).
export function FormComentario({ conteudoId, paiId, podeAnexar, placeholder, botao, linhas = 3 }: {
  conteudoId: string; paiId?: string; podeAnexar: boolean; placeholder: string; botao: string; linhas?: number;
}) {
  const form = useRef<HTMLFormElement>(null);
  const arquivo = useRef<HTMLInputElement>(null);
  const [nomeArq, setNomeArq] = useState<string | null>(null);
  const [estado, setEstado] = useState<"" | "enviando" | "erro" | "grande">("");
  const hCaminho = useRef<HTMLInputElement>(null), hNome = useRef<HTMLInputElement>(null), hTipo = useRef<HTMLInputElement>(null);

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    const f = arquivo.current?.files?.[0];
    if (!f) return; // sem anexo: o formulário segue normal
    e.preventDefault();
    if (f.size > 25 * 1024 * 1024) { setEstado("grande"); return; }
    setEstado("enviando");
    try {
      const limpo = f.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\w.-]+/g, "-").slice(-80);
      const caminho = `${conteudoId}/${crypto.randomUUID()}-${limpo}`;
      const { error } = await createClient().storage.from("anexos-forum").upload(caminho, f, { contentType: f.type || "application/octet-stream" });
      if (error) throw error;
      hCaminho.current!.value = caminho;
      hNome.current!.value = f.name.slice(0, 120);
      hTipo.current!.value = f.type || "";
      form.current?.submit(); // envia de verdade (sem passar por aqui de novo)
    } catch (err) {
      console.error(err);
      setEstado("erro");
    }
  }

  return (
    <form ref={form} action="/aluno/forum/comentar" method="post" className="form-comentario" onSubmit={enviar}>
      <input type="hidden" name="conteudo_id" value={conteudoId} />
      {paiId && <input type="hidden" name="pai_id" value={paiId} />}
      <input ref={hCaminho} type="hidden" name="anexo" defaultValue="" />
      <input ref={hNome} type="hidden" name="anexo_nome" defaultValue="" />
      <input ref={hTipo} type="hidden" name="anexo_tipo" defaultValue="" />
      <textarea name="texto" rows={linhas} maxLength={1000} required={!podeAnexar || !nomeArq} placeholder={placeholder} />
      <div className="form-comentario-linha">
        {podeAnexar && (
          <>
            <input ref={arquivo} type="file" hidden accept="application/pdf,image/*,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt"
              onChange={(e) => { setNomeArq(e.target.files?.[0]?.name ?? null); setEstado(""); }} />
            <button type="button" className="btn btn-ghost btn-anexo" onClick={() => arquivo.current?.click()}>📎 {nomeArq ? "Trocar anexo" : "Anexar PDF, foto ou arquivo"}</button>
            {nomeArq && <span className="anexo-escolhido">{nomeArq} <button type="button" className="btn-link" onClick={() => { if (arquivo.current) arquivo.current.value = ""; setNomeArq(null); }}>tirar</button></span>}
          </>
        )}
        <button className="btn btn-primary" type="submit" disabled={estado === "enviando"}>{estado === "enviando" ? "Enviando anexo…" : botao}</button>
      </div>
      {estado === "erro" && <p className="msg erro">Não conseguimos enviar o anexo. Tente de novo.</p>}
      {estado === "grande" && <p className="msg erro">O arquivo pode ter até 25 MB.</p>}
    </form>
  );
}
