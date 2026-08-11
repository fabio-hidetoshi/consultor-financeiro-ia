"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import NavTabs from "@/components/NavTabs";
import { Skeleton } from "@/components/Skeleton";
import { useToast } from "@/components/Toast";
import { savedSince } from "@/lib/finance";

type Goal = {
  id: string;
  name: string;
  target_amount: number;
  target_date: string | null;
  created_at: string;
};

type Transaction = {
  amount: number;
  date: string;
};

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export default function GoalsPage() {
  const router = useRouter();
  const { showError, showSuccess } = useToast();
  const [loading, setLoading] = useState(true);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  const [name, setName] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session) {
      router.push("/login");
      return;
    }

    const [{ data: goalsData }, { data: txData }] = await Promise.all([
      supabase.from("goals").select("id, name, target_amount, target_date, created_at").order("created_at", { ascending: false }),
      supabase.from("transactions").select("amount, date"),
    ]);

    setGoals((goalsData as Goal[]) ?? []);
    setTransactions((txData as Transaction[]) ?? []);
    setLoading(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const parsed = Number(targetAmount.replace(",", "."));
    if (!name.trim() || !parsed || parsed <= 0) {
      showError("Preencha o nome da meta e um valor válido maior que zero.");
      return;
    }

    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session) return;

    setSaving(true);
    const { error: insertError } = await supabase.from("goals").insert({
      user_id: sessionData.session.user.id,
      name: name.trim(),
      target_amount: parsed,
      target_date: targetDate || null,
    });
    setSaving(false);

    if (insertError) {
      showError(insertError.message);
      return;
    }

    showSuccess("Meta criada.");
    setName("");
    setTargetAmount("");
    setTargetDate("");
    load();
  }

  async function handleDelete(id: string) {
    const { error } = await supabase.from("goals").delete().eq("id", id);
    if (error) {
      showError(error.message);
      return;
    }
    setGoals((prev) => prev.filter((g) => g.id !== id));
  }

  const formatBRL = (v: number) =>
    v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  if (loading) {
    return (
      <>
        <NavTabs />
        <main className="mx-auto flex max-w-2xl flex-col gap-8 px-4 py-10">
          <div className="flex flex-col gap-2">
            <Skeleton className="h-8 w-56" />
            <Skeleton className="h-4 w-72" />
          </div>
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-24 w-full" />
        </main>
      </>
    );
  }

  return (
    <>
      <NavTabs />
      <main className="mx-auto flex max-w-2xl flex-col gap-8 px-4 py-10">
        <header>
          <h1 className="text-2xl font-semibold">Metas de economia</h1>
          <p className="mt-1 text-sm opacity-70">
            Defina quanto quer guardar e acompanhe o progresso desde que criou a meta.
          </p>
        </header>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3 rounded-lg border p-4">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nome da meta (ex: Viagem, Reserva de emergência)"
            className="rounded border border-black/10 px-3 py-2 dark:border-white/20"
          />
          <div className="flex gap-3">
            <input
              value={targetAmount}
              onChange={(e) => setTargetAmount(e.target.value)}
              placeholder="Valor alvo (R$)"
              inputMode="decimal"
              className="flex-1 rounded border border-black/10 px-3 py-2 dark:border-white/20"
            />
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              min={todayISO()}
              className="rounded border border-black/10 px-3 py-2 dark:border-white/20"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="rounded bg-black px-4 py-2 text-white disabled:opacity-50 dark:bg-white dark:text-black"
          >
            {saving ? "Salvando..." : "Criar meta"}
          </button>
        </form>

        <section className="flex flex-col gap-4">
          {goals.length === 0 ? (
            <p className="text-sm opacity-60">Nenhuma meta criada ainda.</p>
          ) : (
            goals.map((g) => {
              const saved = savedSince(transactions, g.created_at);
              const pct = Math.max(0, Math.min(100, (saved / g.target_amount) * 100));
              return (
                <div key={g.id} className="rounded-lg border border-black/10 p-4 dark:border-white/20">
                  <div className="flex items-center justify-between">
                    <p className="font-medium">{g.name}</p>
                    <button
                      onClick={() => handleDelete(g.id)}
                      className="text-xs underline opacity-60 hover:opacity-100"
                    >
                      remover
                    </button>
                  </div>
                  <p className="mt-1 text-sm opacity-70">
                    {formatBRL(Math.max(0, saved))} de {formatBRL(g.target_amount)}
                    {g.target_date && ` · até ${g.target_date}`}
                  </p>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                    <div
                      className="h-full rounded-full bg-black dark:bg-white"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="mt-1 text-xs opacity-50">{pct.toFixed(0)}% concluído</p>
                </div>
              );
            })
          )}
        </section>
      </main>
    </>
  );
}
