"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import NavTabs from "@/components/NavTabs";
import ChatWidget from "@/components/ChatWidget";
import { useToast } from "@/components/Toast";
import { Skeleton } from "@/components/Skeleton";
import { addMonthsISO } from "@/lib/finance";

type Transaction = {
  id: string;
  description: string;
  amount: number;
  category: string | null;
  date: string;
  recurring_group_id: string | null;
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
const RECURRING_MONTHS_AHEAD = 11;

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export default function TransactionsPage() {
  const router = useRouter();
  const { showError, showSuccess } = useToast();
  const [userId, setUserId] = useState<string | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [type, setType] = useState<"expense" | "income">("expense");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [date, setDate] = useState(todayISO());
  const [recurring, setRecurring] = useState(false);
  const [saving, setSaving] = useState(false);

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

  async function loadTransactions() {
    setLoading(true);
    const { data } = await supabase
      .from("transactions")
      .select("id, description, amount, category, date, recurring_group_id")
      .order("date", { ascending: false })
      .limit(200);
    setTransactions((data as Transaction[]) ?? []);
    setLoading(false);
  }

  function selectType(newType: "expense" | "income") {
    setType(newType);
    setCategory(newType === "expense" ? EXPENSE_CATEGORIES[0] : INCOME_CATEGORIES[0]);
  }

  function resetForm() {
    setEditingId(null);
    selectType("expense");
    setDescription("");
    setAmount("");
    setDate(todayISO());
    setRecurring(false);
  }

  function startEdit(t: Transaction) {
    setEditingId(t.id);
    setType(t.amount < 0 ? "expense" : "income");
    setDescription(t.description);
    setAmount(String(Math.abs(t.amount)));
    setCategory(t.category ?? EXPENSE_CATEGORIES[0]);
    setDate(t.date);
    setRecurring(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!userId) return;

    const parsed = Number(amount.replace(",", "."));
    if (!description.trim() || !parsed || parsed <= 0) {
      showError("Preencha a descrição e um valor válido maior que zero.");
      return;
    }

    const signedAmount = type === "expense" ? -Math.abs(parsed) : Math.abs(parsed);
    setSaving(true);

    if (editingId) {
      const { error: updateError } = await supabase
        .from("transactions")
        .update({ description: description.trim(), amount: signedAmount, category, date })
        .eq("id", editingId);
      setSaving(false);
      if (updateError) {
        showError(updateError.message);
        return;
      }
      showSuccess("Lançamento atualizado.");
    } else {
      const recurringGroupId = recurring ? crypto.randomUUID() : null;
      const monthCount = recurring ? RECURRING_MONTHS_AHEAD + 1 : 1;
      const rows = Array.from({ length: monthCount }, (_, i) => ({
        user_id: userId,
        description: description.trim(),
        amount: signedAmount,
        category,
        date: addMonthsISO(date, i),
        recurring_group_id: recurringGroupId,
      }));

      const { error: insertError } = await supabase.from("transactions").insert(rows);
      setSaving(false);
      if (insertError) {
        showError(insertError.message);
        return;
      }
      showSuccess(recurring ? "Lançamentos recorrentes adicionados." : "Lançamento adicionado.");
    }

    resetForm();
    loadTransactions();
  }

  async function handleDelete(id: string) {
    const { error } = await supabase.from("transactions").delete().eq("id", id);
    if (error) {
      showError(error.message);
      return;
    }
    setTransactions((prev) => prev.filter((t) => t.id !== id));
    if (editingId === id) resetForm();
  }

  const formatBRL = (v: number) =>
    v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  return (
    <>
      <NavTabs />
      <main className="mx-auto flex max-w-2xl flex-col gap-8 px-4 py-10 pb-28">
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
              onClick={() => selectType("expense")}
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
              onClick={() => selectType("income")}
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

          {!editingId && (
            <label className="flex items-center gap-2 text-sm opacity-80">
              <input
                type="checkbox"
                checked={recurring}
                onChange={(e) => setRecurring(e.target.checked)}
              />
              Repetir todo mês (próximos {RECURRING_MONTHS_AHEAD + 1} meses)
            </label>
          )}

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 rounded bg-black px-4 py-2 text-white disabled:opacity-50 dark:bg-white dark:text-black"
            >
              {saving ? "Salvando..." : editingId ? "Salvar alterações" : "Adicionar"}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded border px-4 py-2 text-sm"
              >
                Cancelar
              </button>
            )}
          </div>
        </form>

        <section>
          <h2 className="mb-3 text-sm font-medium uppercase tracking-wide opacity-60">
            Últimos lançamentos
          </h2>
          {loading ? (
            <div className="flex flex-col gap-2">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : transactions.length === 0 ? (
            <p className="text-sm opacity-60">Nenhum lançamento ainda.</p>
          ) : (
            <ul className="divide-y divide-black/10 dark:divide-white/10">
              {transactions.map((t) => (
                <li key={t.id} className="flex flex-col gap-1 py-2 text-sm sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p>
                      {t.description}
                      {t.recurring_group_id && (
                        <span className="ml-1.5 text-xs opacity-50" title="Recorrente">
                          🔁
                        </span>
                      )}
                    </p>
                    <p className="opacity-60">
                      {t.date} · {t.category ?? "Sem categoria"}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className="tabular-nums font-medium whitespace-nowrap"
                      style={{ color: t.amount < 0 ? undefined : "#0ca30c" }}
                    >
                      {formatBRL(t.amount)}
                    </span>
                    <button
                      onClick={() => startEdit(t)}
                      className="text-xs underline opacity-60 hover:opacity-100"
                    >
                      editar
                    </button>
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
