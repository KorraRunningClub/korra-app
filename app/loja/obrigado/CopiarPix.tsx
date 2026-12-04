"use client";

import { useState } from "react";

export function CopiarPix({ chave }: { chave: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button type="button" className="btn btn-ghost obrigado-copiar" onClick={async () => {
      try { await navigator.clipboard.writeText(chave); setOk(true); setTimeout(() => setOk(false), 2500); } catch {}
    }}>{ok ? "Chave copiada ✓" : "Copiar chave Pix"}</button>
  );
}
