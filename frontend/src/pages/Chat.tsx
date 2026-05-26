import { useState, useRef, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import api from "../services/api";

interface Msg { role: "user" | "assistant"; content: string; sources?: any[]; }

export default function Chat() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState(""); const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, loading]);

  const send = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const q = input.trim(); if (!q || loading) return;
    setMessages((m) => [...m, { role: "user", content: q }]); setInput(""); setLoading(true);
    try {
      const { data } = await api.post("/chat", { question: q });
      setMessages((m) => [...m, { role: "assistant", content: data.answer, sources: data.sources }]);
    } catch (e: any) {
      setMessages((m) => [...m, { role: "assistant", content: "Error: " + (e.response?.data?.detail || "request failed") }]);
    } finally { setLoading(false); }
  };

  return (
    <div className="h-full flex flex-col max-w-3xl mx-auto">
      <h1 className="text-2xl font-semibold mb-4">Chatbot</h1>
      <div className="flex-1 bg-white border rounded-2xl p-4 overflow-auto space-y-4">
        {messages.length === 0 && <div className="text-slate-400 text-sm">Ask a question about your accessible documents.</div>}
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`rounded-2xl px-4 py-2 max-w-[80%] ${m.role === "user" ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-900"}`}>
              <div className="prose prose-sm max-w-none"><ReactMarkdown>{m.content}</ReactMarkdown></div>
              {m.sources && m.sources.length > 0 && (
                <div className="mt-2 text-xs opacity-70">Sources: {m.sources.map((s) => s.filename).join(", ")}</div>
              )}
            </div>
          </div>
        ))}
        {loading && <div className="text-slate-400 text-sm">Assistant is typing…</div>}
        <div ref={endRef} />
      </div>
      <form onSubmit={send} className="mt-4 flex gap-2">
        <input className="flex-1 border rounded-lg px-3 py-2" placeholder="Ask…" value={input} onChange={(e) => setInput(e.target.value)} />
        <button disabled={loading} className="bg-indigo-600 text-white rounded-lg px-5 disabled:opacity-60">Send</button>
      </form>
    </div>
  );
}
