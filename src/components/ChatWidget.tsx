"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

type ChatMessage = { role: "user" | "assistant"; content: string };

const SUGGESTIONS = [
  "Quanto gastei este mês?",
  "Onde posso cortar gastos?",
  "Dá pra economizar R$1000 em 3 meses?",
];

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setAccessToken(data.session.access_token);
    });
  }, []);

  useEffect(() => {
    if (open) bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading, open]);

  async function send(text: string) {
    if (!text.trim() || !accessToken || loading) return;
    const next = [...messages, { role: "user" as const, content: text }];
    setMessages(next);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ messages: next }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setMessages([
          ...next,
          { role: "assistant", content: `Erro: ${err.error ?? "não foi possível responder."}` },
        ]);
        return;
      }

      const data = await res.json();
      setMessages([...next, { role: "assistant", content: data.message }]);
    } finally {
      setLoading(false);
    }
  }

  if (!accessToken) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end">
      {open && (
        <div className="mb-3 flex h-[28rem] w-80 flex-col rounded-lg border border-black/10 bg-[var(--background)] shadow-xl dark:border-white/20">
          <div className="flex items-center justify-between border-b border-black/10 px-3 py-2 dark:border-white/20">
            <p className="text-sm font-medium">Consultor financeiro</p>
            <button onClick={() => setOpen(false)} className="text-sm opacity-60 hover:opacity-100">
              ✕
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-3">
            {messages.length === 0 && (
              <div className="flex flex-col gap-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="rounded-lg border px-2 py-1.5 text-left text-xs opacity-80 hover:opacity-100"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            {messages.map((m, i) => (
              <div
                key={i}
                className={`max-w-[85%] whitespace-pre-wrap rounded-lg px-2.5 py-1.5 text-xs ${
                  m.role === "user"
                    ? "ml-auto bg-black text-white dark:bg-white dark:text-black"
                    : "bg-black/5 dark:bg-white/10"
                }`}
              >
                {m.content}
              </div>
            ))}

            {loading && <div className="text-xs opacity-50">Pensando...</div>}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="flex gap-2 border-t border-black/10 p-2 dark:border-white/20"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Pergunte algo..."
              className="flex-1 rounded border border-black/10 px-2 py-1.5 text-xs dark:border-white/20"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="rounded bg-black px-3 py-1.5 text-xs text-white disabled:opacity-50 dark:bg-white dark:text-black"
            >
              Enviar
            </button>
          </form>
        </div>
      )}

      <button
        onClick={() => setOpen(!open)}
        className="flex h-14 w-14 items-center justify-center rounded-full bg-black text-white shadow-lg dark:bg-white dark:text-black"
        aria-label="Abrir chat"
      >
        {open ? "✕" : "💬"}
      </button>
    </div>
  );
}
