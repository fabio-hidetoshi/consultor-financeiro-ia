import { NextRequest, NextResponse } from "next/server";
import { groq, CHAT_MODEL } from "@/lib/groq";
import { supabaseServer } from "@/lib/supabase-server";
import { getUserFromRequest } from "@/lib/auth-server";

type ChatMessage = { role: "user" | "assistant"; content: string };

async function buildFinancialContext(userId: string): Promise<string> {
  const [{ data: transactions }, { data: goals }] = await Promise.all([
    supabaseServer
      .from("transactions")
      .select("description, amount, category, date")
      .eq("user_id", userId)
      .order("date", { ascending: false })
      .limit(1000),
    supabaseServer
      .from("goals")
      .select("name, target_amount, target_date, created_at")
      .eq("user_id", userId),
  ]);

  if (!transactions || transactions.length === 0) {
    return "O usuário ainda não cadastrou nenhum lançamento (receita ou despesa).";
  }

  const now = new Date();
  const monthlyTotals = new Map<string, { income: number; expense: number }>();
  const categoryTotalsThisMonth = new Map<string, number>();
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  for (const t of transactions) {
    const monthKey = t.date.slice(0, 7);
    const entry = monthlyTotals.get(monthKey) ?? { income: 0, expense: 0 };
    if (t.amount >= 0) entry.income += t.amount;
    else entry.expense += Math.abs(t.amount);
    monthlyTotals.set(monthKey, entry);

    if (monthKey === currentMonthKey && t.amount < 0) {
      const cat = t.category ?? "Sem categoria";
      categoryTotalsThisMonth.set(cat, (categoryTotalsThisMonth.get(cat) ?? 0) + Math.abs(t.amount));
    }
  }

  const monthsSorted = [...monthlyTotals.entries()].sort((a, b) => a[0].localeCompare(b[0])).slice(-6);
  const categoriesSorted = [...categoryTotalsThisMonth.entries()].sort((a, b) => b[1] - a[1]);

  const recentTransactions = transactions.slice(0, 40);

  const fmt = (v: number) => v.toFixed(2);

  const goalsLines =
    !goals || goals.length === 0
      ? ["Nenhuma meta de economia cadastrada."]
      : goals.map((g) => {
          const createdDate = g.created_at.slice(0, 10);
          const saved = transactions
            .filter((t) => t.date >= createdDate)
            .reduce((sum, t) => sum + t.amount, 0);
          const pct = ((Math.max(0, saved) / g.target_amount) * 100).toFixed(0);
          return `- ${g.name}: guardou R$${fmt(Math.max(0, saved))} de R$${fmt(g.target_amount)} (${pct}%)${g.target_date ? `, prazo ${g.target_date}` : ""}`;
        });

  return [
    "Totais mensais (receita / despesa) dos últimos meses:",
    ...monthsSorted.map(([m, v]) => `- ${m}: receita R$${fmt(v.income)}, despesa R$${fmt(v.expense)}`),
    "",
    `Gastos por categoria no mês atual (${currentMonthKey}):`,
    ...categoriesSorted.map(([c, v]) => `- ${c}: R$${fmt(v)}`),
    "",
    "Metas de economia:",
    ...goalsLines,
    "",
    "Transações mais recentes (até 40):",
    ...recentTransactions.map((t) => `- ${t.date} | ${t.description} | R$${fmt(t.amount)} | ${t.category ?? "Sem categoria"}`),
  ].join("\n");
}

const SYSTEM_PROMPT = `Você é um consultor financeiro pessoal, conversando em português do Brasil.
Responda SOMENTE com base nos dados financeiros fornecidos abaixo — nunca invente números.
Seja direto e prático: dê números concretos, identifique padrões e sugira ações específicas.
Se a pergunta não puder ser respondida com os dados disponíveis, diga isso claramente.
Respostas curtas (poucos parágrafos), sem markdown pesado.`;

export async function POST(req: NextRequest) {
  const user = await getUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { messages } = (await req.json()) as { messages: ChatMessage[] };
  if (!Array.isArray(messages) || messages.length === 0) {
    return NextResponse.json({ error: "messages is required" }, { status: 400 });
  }

  try {
    const financialContext = await buildFinancialContext(user.id);

    const completion = await groq.chat.completions.create({
      model: CHAT_MODEL,
      max_tokens: 1024,
      messages: [
        {
          role: "system",
          content: `${SYSTEM_PROMPT}\n\n--- DADOS FINANCEIROS DO USUÁRIO ---\n${financialContext}`,
        },
        ...messages.map((m) => ({ role: m.role, content: m.content })),
      ],
    });

    return NextResponse.json({
      message: completion.choices[0]?.message?.content ?? "",
    });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 502 });
  }
}
