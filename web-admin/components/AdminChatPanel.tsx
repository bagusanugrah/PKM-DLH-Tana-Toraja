'use client';

import { useEffect, useRef, useState } from 'react';
import { Send, Loader2, RefreshCw, MessageCircle } from 'lucide-react';

interface ChatMessage {
  id: string;
  sender_role: 'citizen' | 'admin';
  sender_name: string;
  message: string;
  created_at: string;
}

interface AdminChatPanelProps {
  contextType: 'complaint' | 'service_submission';
  refId: string;
  title?: string;
}

export function AdminChatPanel({
  contextType,
  refId,
  title = 'Percakapan dengan Warga',
}: AdminChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const fetchMessages = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch(
        `/api/admin/chat?contextType=${encodeURIComponent(contextType)}&refId=${encodeURIComponent(refId)}`,
        { cache: 'no-store' }
      );
      const json = await res.json();
      if (res.ok) {
        setMessages(json.data || []);
        setError(null);
      } else if (!silent) {
        setError(json.error || 'Gagal memuat chat.');
      }
    } catch {
      if (!silent) setError('Gagal terhubung ke server chat.');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchMessages(false);
    const timer = setInterval(() => fetchMessages(true), 6000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contextType, refId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contextType, refId, message: trimmed }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Gagal mengirim balasan.');
      } else if (json.data) {
        setMessages((prev) => [...prev, json.data]);
        setInput('');
      }
    } catch {
      setError('Gagal mengirim pesan.');
    } finally {
      setSending(false);
    }
  };

  const formatTime = (iso: string) =>
    new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Makassar',
    }).format(new Date(iso));

  return (
    <div className="rounded-xl border border-gray-200 bg-gray-50 overflow-hidden flex flex-col">
      <div className="px-4 py-3 bg-white border-b border-gray-200 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MessageCircle className="w-4 h-4 text-brand" />
          <h3 className="text-sm font-bold text-gray-900">{title}</h3>
        </div>
        <button
          type="button"
          onClick={() => fetchMessages(false)}
          className="inline-flex items-center gap-1 text-xs font-semibold text-gray-600 hover:text-brand px-2 py-1 rounded"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Segarkan</span>
        </button>
      </div>

      <div className="p-4 h-60 overflow-y-auto space-y-3">
        {loading ? (
          <div className="h-full flex items-center justify-center text-xs text-gray-500 gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-brand" />
            <span>Memuat pesan...</span>
          </div>
        ) : messages.length === 0 ? (
          <div className="h-full flex items-center justify-center text-xs text-gray-500 text-center px-4">
            Belum ada pesan chat dengan pendaftar/pelapor ini.
          </div>
        ) : (
          messages.map((m) => {
            const isMine = m.sender_role === 'admin';
            return (
              <div key={m.id} className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm shadow-sm ${
                    isMine
                      ? 'bg-brand text-white rounded-br-sm'
                      : 'bg-white text-gray-900 border border-gray-200 rounded-bl-sm'
                  }`}
                >
                  <p className={`text-[11px] font-bold mb-0.5 ${isMine ? 'text-emerald-100' : 'text-brand'}`}>
                    {isMine ? `${m.sender_name} (Admin)` : `${m.sender_name} (Warga)`}
                  </p>
                  <p className="whitespace-pre-line leading-relaxed">{m.message}</p>
                  <p className={`text-[10px] mt-1 ${isMine ? 'text-emerald-100/80 text-right' : 'text-gray-400'}`}>
                    {formatTime(m.created_at)} WITA
                  </p>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {error && (
        <div className="px-4 py-2 bg-red-50 border-t border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSend} className="p-3 bg-white border-t border-gray-200 flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Balas pesan warga..."
          className="flex-1 min-w-0 px-3.5 py-2 rounded-lg border border-gray-300 text-sm min-h-11"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-brand hover:bg-brand-light disabled:opacity-50 text-white text-sm font-bold min-h-11"
        >
          {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          <span>Kirim</span>
        </button>
      </form>
    </div>
  );
}
