import { TemaUniverso } from "@/components/universo/TemaUniverso";

// Painel do treinador também no tema "universo".
export default function AreaTreinadorLayout({ children }: { children: React.ReactNode }) {
  return <TemaUniverso>{children}</TemaUniverso>;
}
