"use client";

import { useEffect, useRef, useState } from "react";

type YTPlayer = { getCurrentTime(): number; getDuration(): number; getPlayerState(): number; destroy(): void };
declare global {
  interface Window { YT?: { Player: new (el: HTMLElement, o: object) => YTPlayer }; onYouTubeIframeAPIReady?: () => void }
}

let carregandoApi: Promise<void> | null = null;
function api(): Promise<void> {
  if (window.YT?.Player) return Promise.resolve();
  carregandoApi ??= new Promise((ok) => {
    const antes = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { antes?.(); ok(); };
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(s);
  });
  return carregandoApi;
}

// Player do YouTube que conta os pedaços de 10 s realmente assistidos (pular o vídeo não conta).
export function PlayerVideo({ conteudoId, youtubeId, titulo, pctInicial, concluidoInicial }: {
  conteudoId: string; youtubeId: string; titulo: string; pctInicial: number; concluidoInicial: boolean;
}) {
  const caixa = useRef<HTMLDivElement>(null);
  const [pct, setPct] = useState(pctInicial);
  const [concluido, setConcluido] = useState(concluidoInicial);
  useEffect(() => {
    let player: YTPlayer | null = null;
    let ultimo = -1;
    const pendentes = new Set<number>();
    let vivo = true;
    const enviar = (beacon = false) => {
      if (!player || !pendentes.size) return;
      const duracao = player.getDuration();
      if (!(duracao > 0)) return;
      const corpo = JSON.stringify({ conteudo_id: conteudoId, blocos: [...pendentes], duracao });
      pendentes.clear();
      if (beacon && navigator.sendBeacon) { navigator.sendBeacon("/aluno/forum/visto", new Blob([corpo], { type: "application/json" })); return; }
      fetch("/aluno/forum/visto", { method: "POST", headers: { "Content-Type": "application/json" }, body: corpo, keepalive: true })
        .then((r) => r.json()).then((j: { pct?: number; concluido?: boolean }) => { if (!vivo) return; if (typeof j.pct === "number") setPct(j.pct); if (j.concluido) setConcluido(true); }).catch(() => {});
    };
    const tique = setInterval(() => {
      if (!player || player.getPlayerState?.() !== 1) { ultimo = -1; return; } // 1 = tocando
      const t = player.getCurrentTime();
      if (ultimo >= 0 && t - ultimo > 0 && t - ultimo < 2.5) pendentes.add(Math.floor(t / 10)); // avanço normal (sem pulo)
      ultimo = t;
    }, 1000);
    const envioPeriodico = setInterval(() => enviar(), 15000);
    const sair = () => enviar(true);
    addEventListener("pagehide", sair);
    api().then(() => {
      if (!vivo || !caixa.current || !window.YT) return;
      player = new window.YT.Player(caixa.current, {
        videoId: youtubeId, host: "https://www.youtube-nocookie.com",
        playerVars: { rel: 0, modestbranding: 1, playsinline: 1 },
        events: { onStateChange: (e: { data: number }) => { if (e.data === 2 || e.data === 0) enviar(); } }, // pausa ou fim
      });
    });
    return () => { vivo = false; enviar(true); clearInterval(tique); clearInterval(envioPeriodico); removeEventListener("pagehide", sair); player?.destroy?.(); };
  }, [conteudoId, youtubeId]);

  return (
    <>
      <div className="player"><div ref={caixa} title={titulo} /></div>
      <p className={`video-progresso${concluido ? " ok" : ""}`}>
        {concluido ? "✓ Você assistiu este vídeo" : pct > 0 ? `Você já assistiu ${pct}% deste vídeo` : "Assista até o fim para contar nas conquistas"}
        {!concluido && <span className="barrinha"><span style={{ width: `${Math.min(100, Math.round(pct / 0.9))}%` }} /></span>}
      </p>
    </>
  );
}
