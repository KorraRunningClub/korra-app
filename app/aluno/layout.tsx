import { TemaUniverso } from "@/components/universo/TemaUniverso";

// Toda a área do aluno no tema "universo".
export default function AreaAlunoLayout({ children }: { children: React.ReactNode }) {
  return <TemaUniverso>{children}</TemaUniverso>;
}
