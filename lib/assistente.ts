// Assistente Korrá (grátis, sem IA): páginas e dúvidas frequentes de uso do app e da assessoria.
// Para mudar uma resposta ou acrescentar palavras de busca, edite aqui.

export type Pagina = { caminho: string; nome: string; o_que: string; palavras: string };
export type Duvida = { p: string; r: string; palavras: string; link?: { t: string; href: string } };

export const PAGINAS: Pagina[] = [
  { caminho: "/aluno", nome: "Minha área", o_que: "Seu ciclo, zonas, últimas atividades e km do mês", palavras: "inicio home resumo ciclo plano mensalidade" },
  { caminho: "/aluno#zonas", nome: "Minhas zonas", o_que: "Zonas Z1 a Z6 com os seus paces", palavras: "zona pace ritmo vdot teste" },
  { caminho: "/aluno/ranking", nome: "Ranking", o_que: "Desafios da semana, Strava e suas atividades", palavras: "ranking desafio strava atividades corridas semana mes semestre forca" },
  { caminho: "/aluno/conquistas", nome: "Conquistas", o_que: "Medalhas disponíveis e o seu progresso", palavras: "conquista medalha madruga coruja influencer viajante" },
  { caminho: "/aluno/calendario", nome: "Calendário", o_que: "Treinos coletivos, encontros e provas da Korrá", palavras: "calendario evento treino coletivo presencial agenda encontro horario" },
  { caminho: "/aluno/provas", nome: "Provas", o_que: "Prova-alvo, secundárias, ciclo e tempo oficial", palavras: "prova corrida alvo secundaria inscricao maratona meia 10k 5k tempo" },
  { caminho: "/aluno/forum", nome: "Fórum", o_que: "Vídeos: Comece por aqui, técnica e complementares", palavras: "forum video conteudo comece tecnica fisioterapia nutricao forca" },
  { caminho: "/aluno/diz-ai", nome: "Diz Aí", o_que: "Poste foto ou vídeo do treino (some em 24 h)", palavras: "diz ai post foto video comunidade" },
  { caminho: "/aluno/cadastro", nome: "Meu cadastro", o_que: "Dados, foto de perfil, foto de fundo e LGPD", palavras: "cadastro dados perfil foto fundo whatsapp excluir conta lgpd" },
  { caminho: "/#loja", nome: "Loja", o_que: "Camisetas e squeeze da Korrá", palavras: "loja camiseta camisa squeeze comprar pedido pix" },
];

export const FAQ_USO: Duvida[] = [
  { p: "Quais são os horários e locais dos treinos presenciais?", r: "Terças e quintas às 19h30 na Pedra Branca (R. das Baronesas, 663). Duas terças por mês o treino é no Parque de Coqueiros. As datas certinhas ficam no Calendário.", palavras: "horario hora local onde treino presencial terca quinta pedra branca coqueiros endereco", link: { t: "Abrir o Calendário", href: "/aluno/calendario" } },
  { p: "Como conecto o Strava?", r: "Entre no Ranking e clique em \"Connect with Strava\". Autorize a Korrá na tela do Strava (confira se é a sua conta certa). Depois disso as corridas entram sozinhas.", palavras: "strava conectar ligar conta sincronizar", link: { t: "Ir para o Ranking", href: "/aluno/ranking" } },
  { p: "Minha corrida não apareceu. O que faço?", r: "As corridas chegam do Strava alguns minutos depois de salvas lá. Confira se a atividade está como Corrida (Run, Trail Run ou Virtual Run) e se o Strava está conectado no Ranking. Se mesmo assim não aparecer, fale com o Arthur no WhatsApp (48) 98500-1468.", palavras: "nao apareceu sumiu corrida atividade strava puxou subiu treino faltando" },
  { p: "O que conta no ranking?", r: "Corridas de rua, trilha e esteira vindas do Strava. Caminhadas não contam. Os 3 primeiros de cada quadro levam medalha. O quadro \"Força / compl.\" conta musculação, crossfit, HIIT, yoga e pilates salvos no Strava (1 por dia).", palavras: "ranking conta pontos esteira trilha caminhada quadro medalha forca complementar", link: { t: "Ver o Ranking", href: "/aluno/ranking" } },
  { p: "Como funciona o ranking do semestre?", r: "Conta quantas semanas completas você teve no semestre. Uma semana é completa quando você corre pelo menos 3 vezes, com no mínimo 3 km cada corrida.", palavras: "semestre semanas completas sequencia constancia" },
  { p: "Para que serve marcar o tipo do treino?", r: "Em \"Minhas últimas atividades\", no Ranking, você marca o tipo (intervalado, rodagem, longão...), se correu sozinho, em dupla ou em grupo e, se foi um teste, marca \"Teste\" (isso atualiza suas zonas). As marcações também contam para conquistas.", palavras: "marcar tipo treino intervalado rodagem longao fartlek regenerativo sozinho dupla grupo teste" },
  { p: "Como ganho conquistas?", r: "São automáticas: provas concluídas, corridas em cada faixa de horário (como Seu Madruga, entre 4h e 7h59), treinos de força, flexibilidade, pliometria e potência, e pontos no Diz Aí. O progresso de cada uma fica em Conquistas.", palavras: "conquista ganhar medalha desbloquear madruga coruja sunset lua", link: { t: "Ver Conquistas", href: "/aluno/conquistas" } },
  { p: "Como funciona a conquista Influencer da turma?", r: "Cada dia em que você posta no Diz Aí vale 10 pontos (conta 1 post por dia). Com 500 pontos, ou seja, 50 dias postando, a conquista é sua.", palavras: "influencer pontos diz ai postar", link: { t: "Abrir o Diz Aí", href: "/aluno/diz-ai" } },
  { p: "Onde vejo minhas zonas de treino?", r: "Na Minha área, em \"Minhas zonas\". Elas aparecem depois do seu primeiro teste (1600 m, 2400 m, 3000 m ou 5 km), lançado pelo Arthur ou marcado por você como \"Teste\" no Ranking.", palavras: "zona zonas pace ritmo vdot teste", link: { t: "Ver minhas zonas", href: "/aluno#zonas" } },
  { p: "Como adiciono uma prova?", r: "Em Calendário → Provas, escolha uma prova da lista ou cadastre uma nova. Marque como prova-alvo (a principal) ou secundária. Depois da prova, lance seu tempo oficial para contar nas conquistas.", palavras: "prova adicionar cadastrar inscricao alvo secundaria tempo oficial", link: { t: "Ir para Provas", href: "/aluno/provas" } },
  { p: "Como compro uma camiseta ou squeeze?", r: "Na Loja, escolha o produto, o estilo, a cor e o tamanho e clique em \"Fazer pedido\". As peças ficam reservadas. Depois é só mandar a mensagem pronta no WhatsApp e pagar via Pix (chave arthurcanonica@hotmail.com, Arthur Canônica).", palavras: "comprar camiseta camisa squeeze loja pedido pix pagamento tamanho", link: { t: "Abrir a Loja", href: "/#loja" } },
  { p: "Como pago a mensalidade?", r: "O valor do seu plano aparece na Minha área. Para pagar ou tirar dúvidas sobre a mensalidade, fale com o Arthur no WhatsApp (48) 98500-1468.", palavras: "mensalidade pagar pagamento plano valor boleto pix mes" },
  { p: "Como troco minha foto de perfil ou de fundo?", r: "Clique na sua foto no topo do site (ou vá em Meu cadastro). Lá você escolhe, troca ou remove a foto de perfil e a foto de fundo.", palavras: "foto perfil fundo trocar imagem avatar", link: { t: "Abrir Meu cadastro", href: "/aluno/cadastro#foto-perfil" } },
  { p: "O que é o Diz Aí?", r: "É a comunidade da Korrá: você posta uma foto ou um vídeo curto do treino e tudo some em 24 horas. Só poste outras pessoas com a permissão delas.", palavras: "diz ai comunidade post foto video", link: { t: "Abrir o Diz Aí", href: "/aluno/diz-ai" } },
  { p: "Como baixo meus dados ou excluo minha conta?", r: "Em Meu cadastro, no fim da página, em \"Seus dados (LGPD)\". A exclusão apaga cadastro, treinos importados e a conexão com o Strava, e não dá para desfazer.", palavras: "baixar dados excluir apagar conta lgpd privacidade", link: { t: "Abrir Meu cadastro", href: "/aluno/cadastro#excluir" } },
];

/** tira acentos e deixa minúsculo */
export const normalizar = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const PARADAS = new Set(["de", "da", "do", "das", "dos", "a", "o", "as", "os", "e", "um", "uma", "como", "que", "eu", "meu", "meus", "minha", "minhas", "seu", "sua", "no", "na", "em", "para", "pra", "por", "qual", "quais", "onde", "se", "ou", "com", "ja", "nao"]);

/** pontua um texto contra a busca (palavras parecidas valem: "conquistas" acha "conquista") */
export function pontuar(busca: string, alvo: string) {
  const termos = normalizar(busca).split(/[^a-z0-9]+/).filter((t) => t.length > 1 && !PARADAS.has(t));
  if (!termos.length) return 0;
  const palavras = normalizar(alvo).split(/[^a-z0-9]+/).filter(Boolean);
  let pts = 0;
  for (const t of termos) {
    const raiz = t.length > 4 ? t.slice(0, t.length - 1) : t;
    if (palavras.some((p) => p === t)) pts += 3;
    else if (palavras.some((p) => p.startsWith(raiz) || (p.length > 3 && t.startsWith(p)))) pts += 2;
  }
  return pts;
}
