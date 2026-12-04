import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { createAdmin } from "@/lib/supabase/admin";
import { PIX_CHAVE, WHATS_LOJA } from "@/lib/loja";
import { CopiarPix } from "./CopiarPix";

export const dynamic = "force-dynamic";
export const metadata = { title: "Obrigado pelo pedido · Loja Korrá" };

type Pedido = { codigo: string; nome: string; item_nome: string; quantidade: number; valor: number };

// Página de agradecimento logo depois do pedido: resumo + os próximos passos (WhatsApp e Pix).
export default async function ObrigadoPage({ searchParams }: { searchParams: Promise<{ c?: string; w?: string }> }) {
  const { c, w } = await searchParams;
  const zap = w && w.startsWith(`https://wa.me/${WHATS_LOJA}?`) ? w : `https://wa.me/${WHATS_LOJA}`;
  let pedido: Pedido | null = null;
  if (c && /^[A-Z0-9]{5}$/.test(c)) {
    const { data } = await createAdmin().from("pedidos").select("codigo, nome, item_nome, quantidade, valor").eq("codigo", c).maybeSingle<Pedido>();
    pedido = data ?? null;
  }
  const primeiro = pedido?.nome.split(" ")[0];
  const reais = (v: number) => Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  return (
    <>
      <SiteHeader />
      <main className="app-shell">
        <div className="wrap obrigado">
          <div className="obrigado-selo" aria-hidden="true">💛</div>
          <div className="eyebrow" style={{ marginTop: 18 }}>Loja Korrá</div>
          <h1 style={{ marginTop: 10 }}>Obrigado{primeiro ? `, ${primeiro}` : ""}!</h1>
          <p className="obrigado-texto">
            Valeu demais por vestir a Korrá! Cada peça ajuda a fortalecer a nossa assessoria e a nossa comunidade de corrida.
            A gente se vê nos treinos, de camiseta nova. 🏃
          </p>

          {pedido && (
            <div className="obrigado-resumo">
              <span>Pedido <b>#{pedido.codigo}</b></span>
              <span>{pedido.quantidade}x {pedido.item_nome}</span>
              <b>{reais(pedido.valor)}</b>
            </div>
          )}

          <h2 className="obrigado-sub">Agora faltam 2 passos</h2>
          <ol className="obrigado-passos">
            <li>
              <b>Mande o pedido no WhatsApp</b>
              <span>A mensagem já está pronta, é só enviar.</span>
              <a className="btn btn-primary" href={zap} target="_blank" rel="noopener">Abrir o WhatsApp →</a>
            </li>
            <li>
              <b>Pague via Pix e mande o comprovante</b>
              <span>Chave Pix (e-mail), Arthur Canônica: <b>{PIX_CHAVE}</b></span>
              <CopiarPix chave={PIX_CHAVE} />
            </li>
          </ol>
          <p className="regra" style={{ marginTop: 18 }}>
            Suas peças já estão reservadas. O pedido é confirmado quando o comprovante chegar, e a entrega é combinada pelo WhatsApp.
          </p>
          <Link className="voltar-loja" href="/#loja" style={{ marginTop: 24, display: "inline-block" }}>← Voltar para a loja</Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
