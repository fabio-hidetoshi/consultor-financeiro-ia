"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import NavTabs from "@/components/NavTabs";
import ChatWidget from "@/components/ChatWidget";

type Transaction = {
  id: string;
  description: string;
  amount: number;
  category: string | null;
  date: string;
};

const EXPENSE_CATEGORIES = [
  "Alimentação",
  "Transporte",
  "Moradia",
  "Lazer",
  "Saúde",
  "Compras",
  "Assinaturas",
  "Educação",
  "Outros",
];

const INCOME_CATEGORIES = ["Salário", "Freelance", "Outras receitas"];

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export default function TransactionsPage() {
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  const [type, setType] = useState<"expense" | "income">("expense");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [date, setDate] = useState(todayISO());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) {
        router.push("/login");
        return;
      }
      setUserId(data.session.user.id);
      loadTransactions();
    });
  }, [router]);

  useEffect(() => {
    setCategory(type === "expense" ? EXPENSE_CATEGORIES[0] : INCOME_CATEGORIES[0]);
  }, [type]);

  async function loadTransactions() {
    setLoading(true);
    const { data } = await supabase
      .from("transactions")
      .select("id, description, amount, category, date")
      .order("date", { ascending: false })
      .limit(200);
    setTransactions((data as Transaction[]) ?? []);
    setLoading(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!userId) return;
    setError(null);

    const parsed = Number(amount.replace(",", "."));
    if (!description.trim() || !parsed || parsed <= 0) {
      setError("Preencha a descrição e um valor válido maior que zero.");
      return;
    }

    setSaving(true);
    const { error: insertError } = await supabase.from("transactions").insert({
      user_id: userId,
      description: description.trim(),
      amount: type === "expense" ? -Math.abs(parsed) : Math.abs(parsed),
      category,
      date,
    });
    setSaving(false);

    if (insertError) {
      setError(insertError.message);
      return;
    }

    setDescription("");
    setAmount("");
    setDate(todayISO());
    loadTransactions();
  }

  async function handleDelete(id: string) {
    await supabase.from("transactions").delete().eq("id", id);
    setTransactions((prev) => prev.filter((t) => t.id !== id));
  }

  const formatBRL = (v: number) =>
    v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  return (
    <>
      <NavTabs />
      <main className="mx-auto flex max-w-2xl flex-col gap-8 px-4 py-10">
      <header>
        <h1 className="text-2xl font-semibold">Lançamentos</h1>
        <p className="mt-1 text-sm opacity-70">
          Registre suas receitas e despesas manualmente.
        </p>
      </header>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3 rounded-lg border p-4">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setType("expense")}
            className={`flex-1 rounded px-3 py-2 text-sm ${
              type === "expense"
                ? "bg-black text-white dark:bg-white dark:text-black"
                : "border"
            }`}
          >
            Despesa
          </button>
          <button
            type="button"
            onClick={() => setType("income")}
            className={`flex-1 rounded px-3 py-2 text-sm ${
              type === "income"
                ? "bg-black text-white dark:bg-white dark:text-black"
                : "border"
            }`}
          >
            Receita
          </button>
        </div>

        <input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Descrição (ex: Supermercado, Salário)"
          className="rounded border border-black/10 px-3 py-2 dark:border-white/20"
        />

        <div className="flex gap-3">
          <input
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Valor (R$)"
            inputMode="decimal"
            className="flex-1 rounded border border-black/10 px-3 py-2 dark:border-white/20"
          />
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded border border-black/10 px-3 py-2 dark:border-white/20"
          />
        </div>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded border border-black/10 px-3 py-2 dark:border-white/20"
        >
          {(type === "expense" ? EXPENSE_CATEGORIES : INCOME_CATEGORIES).map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={saving}
          className="rounded bg-black px-4 py-2 text-white disabled:opacity-50 dark:bg-white dark:text-black"
        >
          {saving ? "Salvando..." : "Adicionar"}
        </button>
      </form>

      <section>
        <h2 className="mb-3 text-sm font-medium uppercase tracking-wide opacity-60">
          Últimos lançamentos
        </h2>
        {loading ? (
          <p className="text-sm opacity-60">Carregando...</p>
        ) : transactions.length === 0 ? (
          <p className="text-sm opacity-60">Nenhum lançamento ainda.</p>
        ) : (
          <ul className="divide-y divide-black/10 dark:divide-white/10">
            {transactions.map((t) => (
              <li key={t.id} className="flex items-center justify-between py-2 text-sm">
                <div>
                  <p>{t.description}</p>
                  <p className="opacity-60">
                    {t.date} · {t.category ?? "Sem categoria"}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className="tabular-nums font-medium"
                    style={{ color: t.amount < 0 ? undefined : "#0ca30c" }}
                  >
                    {formatBRL(t.amount)}
                  </span>
                  <button
                    onClick={() => handleDelete(t.id)}
                    className="text-xs underline opacity-60 hover:opacity-100"
                  >
                    remover
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      </main>
      <ChatWidget />
    </>
  );
}
