"use client";

import { useEffect, useRef } from "react";

// Estrelas que piscam no fundo + (no computador) o cursor em anel de partículas.
export function UniversoFx() {
  const ceuRef = useRef<HTMLCanvasElement>(null);
  const curRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ce = ceuRef.current!, cur = curRef.current!;
    const cx = ce.getContext("2d")!, ccx = cur.getContext("2d")!;
    const reduz = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fino = matchMedia("(hover: hover) and (pointer: fine)").matches;
    let W = 0, H = 0, raf = 0;
    let estrelas: { x: number; y: number; r: number; f: number; p: number }[] = [];
    const tamanho = () => {
      const dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
      for (const c of [ce, cur]) { c.width = W * dpr; c.height = H * dpr; c.style.width = `${W}px`; c.style.height = `${H}px`; }
      cx.setTransform(dpr, 0, 0, dpr, 0, 0); ccx.setTransform(dpr, 0, 0, dpr, 0, 0);
      estrelas = Array.from({ length: Math.round((W * H) / 2600) }, () => ({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.2 + 0.2, f: Math.random() * 6.28, p: Math.random() * 0.6 + 0.2 }));
    };
    tamanho();
    const parts = Array.from({ length: 900 }, () => {
      const a = Math.random() * Math.PI * 2;
      const lado = (Math.cos(a - 2.4) + 1) / 2;
      return { a, r: 1 + (Math.random() - 0.5) * (0.18 + lado * 0.22), dens: lado, sz: Math.random() < 0.2 ? 2 : 1.4, j: Math.random() * 6.28 };
    });
    const alvo = { x: W * 0.6, y: H * 0.45 }, pos = { ...alvo };
    let raio = 70, raioAlvo = 70, vis = 0, opa = 0, ang = 0, t0 = performance.now();
    const mover = (e: PointerEvent) => {
      alvo.x = e.clientX; alvo.y = e.clientY; vis = 1;
      const el = e.target as HTMLElement | null;
      raioAlvo = el?.closest("a,button,.uni-chip,input,select,label") ? 34 : 70;
    };
    const sair = () => { vis = 0; };
    addEventListener("pointermove", mover);
    document.documentElement.addEventListener("pointerleave", sair);
    addEventListener("resize", tamanho);
    const quadro = (t: number) => {
      const dt = t - t0; t0 = t;
      cx.clearRect(0, 0, W, H);
      const px = (pos.x / W - 0.5) * 14, py = (pos.y / H - 0.5) * 14;
      cx.fillStyle = "#E9E8D6";
      for (const s of estrelas) {
        cx.globalAlpha = reduz ? 0.5 : 0.35 + 0.35 * Math.sin(t * 0.0012 * s.p + s.f);
        cx.fillRect(s.x - px * s.p, s.y - py * s.p, s.r, s.r);
      }
      cx.globalAlpha = 1;
      ccx.clearRect(0, 0, W, H);
      if (fino && !reduz) {
        pos.x += (alvo.x - pos.x) * 0.12; pos.y += (alvo.y - pos.y) * 0.12;
        raio += (raioAlvo - raio) * 0.12; ang += dt * 0.00025; opa += (vis - opa) * 0.08;
        const vel = Math.min(1, Math.hypot(alvo.x - pos.x, alvo.y - pos.y) / 120);
        for (const p of parts) {
          const a = p.a + ang;
          const rr = raio * p.r * (1 + vel * 0.25) + Math.sin(t * 0.003 + p.j) * 2;
          ccx.globalAlpha = opa * (0.25 + p.dens * 0.75);
          ccx.fillStyle = p.dens > 0.7 ? "#FED261" : p.dens > 0.35 ? "#c9e7bd" : "#9fd38f";
          ccx.fillRect(Math.round((pos.x + Math.cos(a) * rr) / 2) * 2, Math.round((pos.y + Math.sin(a) * rr) / 2) * 2, p.sz, p.sz);
        }
        ccx.globalAlpha = 1;
      }
      raf = requestAnimationFrame(quadro);
    };
    raf = requestAnimationFrame(quadro);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("pointermove", mover);
      document.documentElement.removeEventListener("pointerleave", sair);
      removeEventListener("resize", tamanho);
    };
  }, []);
  return (
    <>
      <canvas ref={ceuRef} className="uni-estrelas" aria-hidden="true" />
      <canvas ref={curRef} className="uni-cursor" aria-hidden="true" />
    </>
  );
}
