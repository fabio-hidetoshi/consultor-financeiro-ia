"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { supabase } from "@/lib/supabase";
import type { Session } from "@supabase/supabase-js";

const PluggyConnect = dynamic(
  () => import("react-pluggy-connect").then((mod) => mod.PluggyConnect),
  { ssr: false },
);

export default function ConnectPage() {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [connectToken, setConnectToken] = useState<string | null>(null);
  const [status, setStatus] = useState<
    "idle" | "loading-token" | "connecting" | "syncing" | "done" | "error"
  >("idle");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) {
        router.push("/login");
        return;
      }
      setSession(data.session);
    });
  }, [router]);

  async function startConnection() {
    if (!session) return;
    setStatus("loading-token");
    setMessage(null);

    const res = await fetch("/api/pluggy/connect-token", {
      method: "POST",
      headers: { Authorization: `Bearer ${session.access_token}` },
    });

    if (!res.ok) {
      setStatus("error");
      setMessage("Não foi possível iniciar a conexão. Tente novamente.");
      return;
    }

    const { accessToken } = await res.json();
    setConnectToken(accessToken);
    setStatus("connecting");
  }

  async function handleSuccess(data: { item: { id: string } }) {
    if (!session) return;
    setStatus("syncing");
    setConnectToken(null);

    const res = await fetch("/api/pluggy/sync", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ itemId: data.item.id }),
    });

    if (!res.ok) {
      setStatus("error");
      setMessage("A conta conectou, mas a sincronização falhou. Tente de novo.");
      return;
    }

    const result = await res.json();
    setStatus("done");
    setMessage(
      `Sincronizado: ${result.accounts} conta(s), ${result.transactions} transação(ões).`,
    );
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-6 px-4 text-center">
      <h1 className="text-2xl font-semibold">Conectar conta bancária</h1>
      <p className="text-sm opacity-70">
        Usa o ambiente sandbox do Pluggy (Open Finance) — nenhum dado bancário
        real é acessado.
      </p>

      {status === "idle" && (
        <button
          onClick={startConnection}
          className="rounded bg-black px-4 py-2 text-white dark:bg-white dark:text-black"
        >
          Conectar conta
        </button>
      )}

      {status === "loading-token" && <p>Preparando conexão...</p>}
      {status === "syncing" && <p>Sincronizando transações...</p>}

      {status === "connecting" && connectToken && (
        <PluggyConnect
          connectToken={connectToken}
          includeSandbox
          onSuccess={handleSuccess}
          onError={(err) => {
            setStatus("error");
            setMessage(err.message);
          }}
          onClose={() => setStatus("idle")}
        />
      )}

      {status === "done" && (
        <>
          <p className="text-green-600">{message}</p>
          <button
            onClick={() => router.push("/dashboard")}
            className="rounded bg-black px-4 py-2 text-white dark:bg-white dark:text-black"
          >
            Ver dashboard
          </button>
        </>
      )}

      {status === "error" && <p className="text-red-600">{message}</p>}
    </main>
  );
}
