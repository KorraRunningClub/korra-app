"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

// Escolher a foto de fundo da Minha área. A foto é reduzida no próprio celular antes de enviar.
async function reduzir(f: File): Promise<Blob> {
  const img = await createImageBitmap(f);
  const max = 1800;
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return await new Promise((ok, erro) => c.toBlob((b) => (b ? ok(b) : erro(new Error("foto"))), "image/jpeg", 0.82));
}

export function FotoFundo({ uid, atual }: { uid: string; atual: string | null }) {
  const input = useRef<HTMLInputElement>(null);
  const [estado, setEstado] = useState<"" | "enviando" | "erro">("");
  const [previa, setPrevia] = useState<string | null>(atual);
  const router = useRouter();

  async function enviar(f: File) {
    setEstado("enviando");
    try {
      const blob = await reduzir(f);
      const caminho = `${uid}/fundo-${crypto.randomUUID()}.jpg`;
      const { error } = await createClient().storage.from("fotos").upload(caminho, blob, { contentType: "image/jpeg", upsert: false });
      if (error) throw error;
      const r = await fetch("/aluno/foto", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ caminho }) });
      if (!r.ok) throw new Error(await r.text());
      setPrevia(URL.createObjectURL(blob));
      setEstado("");
      router.refresh();
    } catch (e) {
      console.error(e);
      setEstado("erro");
    } finally {
      if (input.current) input.current.value = "";
    }
  }
  async function remover() {
    setEstado("enviando");
    const r = await fetch("/aluno/foto", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ caminho: null }) }).catch(() => null);
    if (r?.ok) { setPrevia(null); setEstado(""); router.refresh(); } else setEstado("erro");
  }

  return (
    <section className="panel foto-fundo">
      <h2 style={{ fontSize: 22 }}>Sua foto de fundo <span className="regra">(opcional)</span></h2>
      <p className="regra" style={{ marginTop: 6 }}>Ela aparece bem clarinha, no fundo da sua Minha área. Pode ser uma foto sua correndo, de uma prova ou de um lugar que você gosta de treinar.</p>
      <div className="foto-fundo-linha">
        <span className="foto-fundo-previa" style={previa ? { backgroundImage: `url("${previa}")` } : undefined} aria-hidden="true">{!previa && "Sem foto"}</span>
        <div style={{ display: "grid", gap: 8 }}>
          <input ref={input} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) enviar(f); }} />
          <button type="button" className="btn btn-primary" disabled={estado === "enviando"} onClick={() => input.current?.click()}>
            {estado === "enviando" ? "Enviando…" : previa ? "Trocar foto" : "Escolher foto"}
          </button>
          {previa && <button type="button" className="btn-link" onClick={remover} disabled={estado === "enviando"}>Remover foto</button>}
          {estado === "erro" && <span className="msg erro" style={{ margin: 0 }}>Não conseguimos enviar. Tente outra foto (JPG ou PNG).</span>}
        </div>
      </div>
    </section>
  );
}
