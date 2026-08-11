"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from "recharts";
import { supabase } from "@/lib/supabase";
import { useIsDark } from "@/hooks/use-color-scheme";
import { categoricalColor, chrome, sequentialBlueLight, sequentialBlueDark } from "@/lib/palette";
import NavTabs from "@/components/NavTabs";

type Transaction = {
  id: string;
  description: string;
  amount: number;
  category: string | null;
  date: string;
};

const MONTH_LABELS = [
  "jan", "fev", "mar", "abr", "mai", "jun",
  "jul", "ago", "set", "out", "nov", "dez",
];

export default function DashboardPage() {
  const router = useRouter();
  const isDark = useIsDark();
  const ink = isDark ? chrome.dark : chrome.light;

  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [showTable, setShowTable] = useState(false);

  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(
    new Date(now.getFullYear(), now.getMonth(), 1),
  );
  const selectedMonthKey = `${selectedMonth.getFullYear()}-${String(selectedMonth.getMonth() + 1).padStart(2, "0")}`;
  const selectedMonthLabelRaw = selectedMonth.toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
  });
  const selectedMonthLabel =
    selectedMonthLabelRaw.charAt(0).toUpperCase() + selectedMonthLabelRaw.slice(1);

  function shiftMonth(delta: number) {
    setSelectedMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  }

  useEffect(() => {
    async function load() {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) {
        router.push("/login");
        return;
      }

      const { data, error } = await supabase
        .from("transactions")
        .select("id, description, amount, category, date")
        .order("date", { ascending: false })
        .limit(1000);

      if (!error && data) {
        setTransactions(data as Transaction[]);
      }
      setLoading(false);
    }
    load();
  }, [router]);

  const categoryTotals = useMemo(() => {
    const totals = new Map<string, number>();
    for (const t of transactions) {
      if (t.amount >= 0) continue;
      if (!t.date.startsWith(selectedMonthKey)) continue;
      const key = t.category ?? "Sem categoria";
      totals.set(key, (totals.get(key) ?? 0) + Math.abs(t.amount));
    }
    return totals;
  }, [transactions, selectedMonthKey]);

  const categoryColorByName = useMemo(() => {
    const names = [...categoryTotals.keys()].sort((a, b) => a.localeCompare(b));
    const map = new Map<string, number>();
    names.forEach((name, i) => map.set(name, i));
    return map;
  }, [categoryTotals]);

  const categoryChartData = useMemo(() => {
    const sorted = [...categoryTotals.entries()].sort((a, b) => b[1] - a[1]);
    const top = sorted.slice(0, 7);
    const rest = sorted.slice(7);
    const restTotal = rest.reduce((sum, [, v]) => sum + v, 0);
    const rows = top.map(([name, value]) => ({ name, value }));
    if (restTotal > 0) rows.push({ name: "Outros", value: restTotal });
    return rows;
  }, [categoryTotals]);

  const monthlyChartData = useMemo(() => {
    const totals = new Map<string, number>();
    for (const t of transactions) {
      if (t.amount >= 0) continue;
      const key = t.date.slice(0, 7);
      totals.set(key, (totals.get(key) ?? 0) + Math.abs(t.amount));
    }
    const months: string[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() - i, 1);
      months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
    }
    return months.map((key) => ({
      key,
      label: MONTH_LABELS[Number(key.slice(5, 7)) - 1],
      value: totals.get(key) ?? 0,
    }));
  }, [transactions, selectedMonth]);

  const totalThisMonth = categoryChartData.reduce((sum, r) => sum + r.value, 0);
  const formatBRL = (v: number) =>
    v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p>Carregando...</p>
      </main>
    );
  }

  if (transactions.length === 0) {
    return (
      <>
        <NavTabs />
        <main className="mx-auto flex min-h-[80vh] max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
          <p>Nenhuma transação encontrada ainda.</p>
          <button
            onClick={() => router.push("/transactions")}
            className="rounded bg-black px-4 py-2 text-white dark:bg-white dark:text-black"
          >
            Adicionar lançamento
          </button>
        </main>
      </>
    );
  }

  return (
    <>
      <NavTabs />
      <main className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-10">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Dashboard financeiro</h1>
          <p className="mt-1 text-sm opacity-70">
            Gasto total: <span className="font-medium">{formatBRL(totalThisMonth)}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => shiftMonth(-1)}
            aria-label="Mês anterior"
            className="rounded border px-2 py-1 text-sm hover:opacity-70"
          >
            ‹
          </button>
          <span className="min-w-[9rem] text-center text-sm opacity-80">
            {selectedMonthLabel}
          </span>
          <button
            onClick={() => shiftMonth(1)}
            aria-label="Próximo mês"
            className="rounded border px-2 py-1 text-sm hover:opacity-70"
          >
            ›
          </button>
        </div>
      </header>

      <section>
        <h2 className="mb-3 text-sm font-medium uppercase tracking-wide opacity-60">
          Gasto por categoria
        </h2>
        {categoryChartData.length === 0 ? (
          <p className="text-sm opacity-60">Sem gastos registrados nesse mês.</p>
        ) : (
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={categoryChartData} layout="vertical" margin={{ left: 24 }}>
              <CartesianGrid horizontal={false} stroke={ink.gridline} />
              <XAxis
                type="number"
                tickFormatter={(v) => formatBRL(v)}
                stroke={ink.muted}
                fontSize={12}
              />
              <YAxis
                type="category"
                dataKey="name"
                width={110}
                stroke={ink.muted}
                fontSize={12}
              />
              <Tooltip
                formatter={(v) => formatBRL(Number(v))}
                contentStyle={{
                  background: ink.surface,
                  border: `1px solid ${ink.gridline}`,
                  color: ink.textPrimary,
                }}
              />
              <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                {categoryChartData.map((row) => (
                  <Cell
                    key={row.name}
                    fill={categoricalColor(
                      categoryColorByName.get(row.name) ?? 0,
                      isDark,
                    )}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-sm font-medium uppercase tracking-wide opacity-60">
          Gasto por mês (últimos 6 meses)
        </h2>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={monthlyChartData}>
            <CartesianGrid vertical={false} stroke={ink.gridline} />
            <XAxis dataKey="label" stroke={ink.muted} fontSize={12} />
            <YAxis
              tickFormatter={(v) => formatBRL(v)}
              stroke={ink.muted}
              fontSize={12}
              width={80}
            />
            <Tooltip
              formatter={(v) => formatBRL(Number(v))}
              contentStyle={{
                background: ink.surface,
                border: `1px solid ${ink.gridline}`,
                color: ink.textPrimary,
              }}
            />
            <Bar
              dataKey="value"
              radius={[4, 4, 0, 0]}
              fill={isDark ? sequentialBlueDark : sequentialBlueLight}
            />
          </BarChart>
        </ResponsiveContainer>
      </section>

      <section>
        <button
          onClick={() => setShowTable(!showTable)}
          className="text-sm underline"
        >
          {showTable ? "Ocultar" : "Ver"} tabela de transações
        </button>
        {showTable && (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b" style={{ borderColor: ink.gridline }}>
                  <th className="py-2 pr-4">Data</th>
                  <th className="py-2 pr-4">Descrição</th>
                  <th className="py-2 pr-4">Categoria</th>
                  <th className="py-2 text-right">Valor</th>
                </tr>
              </thead>
              <tbody>
                {transactions.slice(0, 200).map((t) => (
                  <tr key={t.id} className="border-b" style={{ borderColor: ink.gridline }}>
                    <td className="py-2 pr-4">{t.date}</td>
                    <td className="py-2 pr-4">{t.description}</td>
                    <td className="py-2 pr-4">{t.category ?? "—"}</td>
                    <td
                      className="py-2 text-right font-medium tabular-nums"
                      style={{ color: t.amount < 0 ? undefined : "#0ca30c" }}
                    >
                      {formatBRL(t.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      </main>
    </>
  );
}
