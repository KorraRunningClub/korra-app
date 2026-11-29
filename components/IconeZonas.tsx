"use client";

import { useEffect, useRef, useState } from "react";
import type { ResumoZonas } from "@/lib/zonas-alunos";

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const br = (iso: string) => iso.split("-").reverse().join("/");

// Ícone de intensidade ao lado do nome do atleta: clica e mostra as zonas Z1–Z6.
export function IconeZonas({ resumo, nome, href }: { resumo?: ResumoZonas | null; nome: string; href: string }) {
  const [aberto, setAberto] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setAberto(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setAberto(false); };
    document.addEventListener("mousedown", fora);
    const fechar = () => setAberto(false);
    document.addEventListener("keydown", esc);
    window.addEventListener("scroll", fechar, true);
    return () => { document.removeEventListener("mousedown", fora); document.removeEventListener("keydown", esc); window.removeEventListener("scroll", fechar, true); };
  }, [aberto]);
  return (
    <span className="izonas" ref={ref}>
      <button type="button" className={`izonas-btn${resumo ? "" : " vazio"}`} onClick={(e) => {
          // posição fixa na tela, para não ser cortado por tabelas com rolagem
          const r = e.currentTarget.getBoundingClientRect();
          setPos({ top: r.bottom + 6, left: Math.max(12, Math.min(r.left, window.innerWidth - 290)) });
          setAberto((v) => !v);
        }}
        aria-expanded={aberto} aria-label={resumo ? `Zonas de ${nome}` : `${nome} ainda não tem teste`} title={resumo ? "Zonas de treino" : "Sem teste ainda"}>
        <svg width="18" height="16" viewBox="0 0 18 16" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} x={i * 3.6} y={12 - i * 2.8} width="2.6" height={4 + i * 2.8} rx=".8" className={`izb izb-${i + 1}`} />
          ))}
        </svg>
      </button>
      {aberto && (
        <span className="izonas-pop" style={pos ?? undefined} role="dialog" aria-label={`Zonas de ${nome}`}>
          {resumo ? (
            <>
              <b className="izonas-tit">{nome}</b>
              <span className="regra">VDOT {resumo.vdot.toFixed(1).replace(".", ",")} · teste {resumo.teste} em {br(resumo.data)}</span>
              <span className="izonas-lista">
                {resumo.zonas.map((z) => (
                  <span key={z.n} className={`izonas-linha zona-${z.n}`}>
                    <span className="zona-num">Z{z.n}</span><span>{z.nome}</span><b>{mmss(z.lento)}–{mmss(z.rapido)}</b>
                  </span>
                ))}
              </span>
              <a className="btn-link" href={href}>Abrir atleta →</a>
            </>
          ) : (
            <>
              <b className="izonas-tit">{nome}</b>
              <span className="regra">Ainda não tem teste lançado.</span>
              <a className="btn-link" href={href}>Lançar teste →</a>
            </>
          )}
        </span>
      )}
    </span>
  );
}
