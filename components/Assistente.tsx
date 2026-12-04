"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { FAQ_USO, PAGINAS, pontuar } from "@/lib/assistente";

// Assistente Korrá: busca rápida em páginas e dúvidas frequentes (sem IA, grátis).
export function Assistente({ nome }: { nome?: string | null }) {
  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState("");
  const [abertaDuvida, setAbertaDuvida] = useState<number | null>(null);
  const campo = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!aberto) return;
    campo.current?.focus();
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setAberto(false); };
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [aberto]);

  const { paginas, duvidas } = useMemo(() => {
    if (!busca.trim()) return { paginas: PAGINAS.slice(0, 6), duvidas: FAQ_USO.map((d, i) => ({ d, i })).slice(0, 5) };
    const pg = PAGINAS.map((p) => ({ p, s: pontuar(busca, p.nome) * 2 + pontuar(busca, `${p.o_que} ${p.palavras}`) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).map((x) => x.p).slice(0, 4);
    const dv = FAQ_USO.map((d, i) => ({ d, i, s: pontuar(busca, `${d.p} ${d.palavras}`) * 2 + pontuar(busca, d.r) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 6);
    return { paginas: pg, duvidas: dv };
  }, [busca]);
  useEffect(() => { setAbertaDuvida(busca.trim() && duvidas.length ? duvidas[0].i : null); }, [busca, duvidas]);

  const fechar = () => setAberto(false);
  const nada = busca.trim() && !paginas.length && !duvidas.length;
  return (
    <>
      <button type="button" className={`assist-botao${aberto ? " aberto" : ""}`} onClick={() => setAberto((v) => !v)} aria-expanded={aberto} aria-label={aberto ? "Fechar ajuda" : "Abrir ajuda e busca rápida"}>
        {aberto ? "×" : (
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
          </svg>
        )}
      </button>
      {aberto && (
        <section className="assist-painel" role="dialog" aria-label="Busca rápida Korrá">
          <header className="assist-topo">
            <span className="assist-av" aria-hidden="true">K</span>
            <div><b>{nome ? `Oi, ${nome}! ` : ""}Como posso ajudar?</b><small>Busque uma página ou uma dúvida</small></div>
            <button type="button" className="assist-x" onClick={fechar} aria-label="Fechar">×</button>
          </header>
          <div className="assist-busca">
            <input ref={campo} value={busca} onChange={(e) => setBusca(e.target.value)} maxLength={80} placeholder="Ex.: strava, pix, zonas, horário…" aria-label="Buscar" />
          </div>
          <div className="assist-msgs">
            {nada && (
              <p className="assist-vazio">Não achei nada sobre isso. Fale com o Arthur no <a href="https://wa.me/5548985001468" target="_blank" rel="noopener">WhatsApp (48) 98500-1468</a>.</p>
            )}
            {paginas.length > 0 && (
              <>
                <h4>Ir para</h4>
                <div className="assist-paginas">
                  {paginas.map((p) => (
                    <Link key={p.caminho} href={p.caminho} onClick={fechar}><b>{p.nome}</b><small>{p.o_que}</small></Link>
                  ))}
                </div>
              </>
            )}
            {duvidas.length > 0 && (
              <>
                <h4>Dúvidas frequentes</h4>
                <ul className="assist-faq">
                  {duvidas.map(({ d, i }) => (
                    <li key={i} className={abertaDuvida === i ? "on" : ""}>
                      <button type="button" onClick={() => setAbertaDuvida(abertaDuvida === i ? null : i)} aria-expanded={abertaDuvida === i}>{d.p}</button>
                      {abertaDuvida === i && (
                        <div className="assist-resp">
                          <p>{d.r}</p>
                          {d.link && <Link href={d.link.href} onClick={fechar}>{d.link.t} →</Link>}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </>
            )}
            <p className="assist-rodape">Dúvidas de treino? O Arthur responde no <a href="https://wa.me/5548985001468" target="_blank" rel="noopener">WhatsApp</a>.</p>
          </div>
        </section>
      )}
    </>
  );
}
