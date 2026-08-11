# Consultor financeiro pessoal com IA

Um app onde eu registro minhas receitas e despesas manualmente e converso com
uma IA que responde com base nos meus dados financeiros reais — não é um chat
genérico, é um consultor que sabe exatamente quanto entrou e saiu, em que
categoria, e como estão minhas metas.

**Demo ao vivo:** [consultor-financeiro-ia.vercel.app](https://consultor-financeiro-ia.vercel.app)
**Login de teste:** crie sua própria conta — é gratuito, leva menos de um minuto.

![Dashboard](docs/dashboard.png)

## Por que esse projeto

Comecei esse projeto enquanto buscava recolocação, como forma de me organizar
financeiramente e, ao mesmo tempo, ter algo de portfólio que mostrasse domínio
de fullstack + IA aplicada (não só "chamar uma API de LLM", mas alimentar o
modelo com contexto real do usuário — o clássico padrão RAG, só que sobre os
próprios dados financeiros).

## Funcionalidades

- **Lançamentos manuais** de receitas e despesas, com edição e remoção
- **Lançamentos recorrentes** (ex: aluguel, assinatura) — marca uma vez, repete
  automaticamente pelos próximos 12 meses
- **Dashboard visual** com gráfico de gastos por categoria e por mês, com
  navegação entre meses
- **Metas de economia** — defina um valor alvo e acompanhe o progresso desde
  que criou a meta
- **Chat com IA** que responde perguntas usando os dados financeiros reais do
  usuário como contexto (ex: "quanto gastei esse mês?", "dá pra economizar
  R$1000 em 3 meses?")

![Chat](docs/chat.png)

## Stack

- **Next.js 16** (App Router) + React + TypeScript + Tailwind CSS
- **Supabase** (Postgres + Auth) — com Row Level Security: cada usuário só
  acessa seus próprios dados, aplicado no nível do banco, não só na aplicação
- **Groq** (Llama 3.3 70B) para o chat com IA — API gratuita, sem cartão de
  crédito
- **Recharts** para os gráficos do dashboard

## Rodando localmente

```bash
git clone https://github.com/fabio-hidetoshi/consultor-financeiro-ia.git
cd consultor-financeiro-ia
npm install
cp .env.local.example .env.local
```

Preencha o `.env.local` com:

- Um projeto no [Supabase](https://supabase.com) (gratuito) — rode o SQL de
  `supabase/schema.sql` no SQL Editor do projeto
- Uma chave gratuita da [Groq](https://console.groq.com/keys)

```bash
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000).

## Decisões de arquitetura

- **RLS no Postgres em vez de checagem só na API**: as políticas do Supabase
  garantem que um usuário nunca lê/escreve dados de outro, mesmo que haja um
  bug na aplicação — a segurança não depende só do código do servidor.
- **Groq em vez de uma API paga**: prioridade era ter uma IA funcional sem
  custo recorrente, já que é um projeto pessoal enquanto busco emprego.
- **Contexto financeiro montado por request**: a cada pergunta no chat, o
  backend monta um resumo compacto dos dados do usuário (totais por mês,
  por categoria, metas, transações recentes) e injeta no prompt do modelo —
  a IA nunca "adivinha" números, só responde com base no que está ali.
