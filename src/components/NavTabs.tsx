"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

const TABS = [
  { href: "/transactions", label: "Lançamentos" },
  { href: "/dashboard", label: "Dashboard" },
];

export default function NavTabs() {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/login");
  }

  return (
    <header className="sticky top-0 z-40 border-b border-black/10 bg-[var(--background)] dark:border-white/10">
      <nav className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4">
        <div className="flex gap-1 rounded-lg border border-black/10 p-1 dark:border-white/20">
          {TABS.map((tab) => {
            const active = pathname === tab.href;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`rounded px-3 py-1.5 text-sm ${
                  active
                    ? "bg-black text-white dark:bg-white dark:text-black"
                    : "opacity-70 hover:opacity-100"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>
        <button
          onClick={handleLogout}
          title="Sair"
          aria-label="Sair"
          className="rounded p-2 text-lg opacity-60 hover:opacity-100"
        >
          🚪
        </button>
      </nav>
    </header>
  );
}
