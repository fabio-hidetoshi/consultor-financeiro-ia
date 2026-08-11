import Link from "next/link";

const FEATURES = [
  {
    title: "Lançamentos manuais",
    desc: "Registre receitas e despesas com poucos cliques, sem burocracia.",
  },
  {
    title: "Dashboard visual",
    desc: "Veja seus gastos por categoria e por mês em gráficos claros.",
  },
  {
    title: "Metas de economia",
    desc: "Defina quanto quer guardar e acompanhe o progresso.",
  },
  {
    title: "Consultor com IA",
    desc: "Converse com uma IA que responde com base nos seus dados reais.",
  },
];

export default function Home() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-16 px-4 py-20">
      <section className="flex flex-col items-center gap-4 text-center">
        <h1 className="text-4xl font-bold tracking-tight">
          Consultor financeiro pessoal
        </h1>
        <p className="max-w-lg text-lg opacity-70">
          Registre seus gastos, acompanhe suas metas e converse com uma IA que
          conhece a sua vida financeira de verdade.
        </p>
        <div className="mt-4 flex gap-3">
          <Link
            href="/login"
            className="rounded bg-black px-5 py-2.5 font-medium text-white dark:bg-white dark:text-black"
          >
            Entrar
          </Link>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {FEATURES.map((f) => (
          <div key={f.title} className="rounded-lg border border-black/10 p-4 dark:border-white/20">
            <h2 className="font-medium">{f.title}</h2>
            <p className="mt-1 text-sm opacity-70">{f.desc}</p>
          </div>
        ))}
      </section>

      <footer className="text-center text-sm opacity-50">
        Projeto pessoal, feito com Next.js, Supabase e Groq.
      </footer>
    </main>
  );
}
