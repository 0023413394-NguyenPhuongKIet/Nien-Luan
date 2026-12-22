import { useEffect, useState } from 'react';
import {
  Bot,
  Send,
  Database,
  Sparkles,
  ShieldAlert,
  Zap,
} from 'lucide-react';
import { api } from '../api/client';

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  source?: string;
  matchedQuestion?: string;
  category?: string;
  tokensUsed?: number;
}

export function AiAssistantPage() {
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text: 'Xin chào! Tôi là Trợ lý học tập CNTT. Hệ thống ưu tiên tìm trong Kho tri thức 500+ câu hỏi chuyên ngành trước (0 tốn token), và chỉ dùng AI cho kiến thức CNTT mới mẻ chưa có trong kho.',
      source: 'SYSTEM',
    },
  ]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const loadStats = () => {
    api
      .get('/ai/stats')
      .then((res) => setStats(res.data.data))
      .catch(() => {});
  };

  useEffect(() => {
    loadStats();
  }, []);

  const askQuestion = async (qText: string) => {
    const clean = qText.trim();
    if (clean.length < 3 || loading) return;

    setMessages((prev) => [...prev, { role: 'user', text: clean }]);
    setQuestion('');
    setLoading(true);

    try {
      const res = await api.post('/ai/ask', { question: clean });
      const d = res.data.data;
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: d.answer,
          source: d.source,
          matchedQuestion: d.matchedQuestion,
          category: d.category,
          tokensUsed: d.tokensUsed,
        },
      ]);
      loadStats();
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text:
            err?.response?.data?.message ||
            'Có lỗi xảy ra khi xử lý câu hỏi.',
          source: 'ERROR',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const renderBadge = (m: ChatMessage) => {
    if (m.source === 'KNOWLEDGE_BASE') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <Database className="w-3 h-3" />
          Kho tri thức ({m.category}) • 0 token
        </span>
      );
    }
    if (m.source === 'AI_CACHE') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-ocean-50 text-ocean-700 border border-ocean-200">
          <Zap className="w-3 h-3" />
          Lấy từ Cache quá khứ • 0 token
        </span>
      );
    }
    if (m.source === 'AI_GENERATED') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-ocean-600 text-white">
          <Sparkles className="w-3 h-3" />
          AI kiến thức mới (đã lưu kho) • {m.tokensUsed} tokens
        </span>
      );
    }
    if (m.source === 'OUT_OF_SCOPE') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
          <ShieldAlert className="w-3 h-3" />
          Ngoài phạm vi CNTT
        </span>
      );
    }
    return null;
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-5">
      {/* Header + Stats */}
      <div className="rounded-3xl bg-gradient-to-r from-ocean-700 to-ocean-500 text-white p-6 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-ocean-100 text-xs font-semibold mb-1">
            <Bot className="w-4 h-4" />
            Smart Knowledge Base + AI Guardrail
          </div>
          <h1 className="text-2xl font-bold">Trợ lý Hỏi đáp Kiến thức CNTT</h1>
          <p className="text-ocean-100 text-sm mt-1">
            Tra cứu nhanh kho 500+ câu hỏi chuyên ngành, khống chế token & từ chối câu hỏi ngoài lề.
          </p>
        </div>

        {stats && (
          <div className="flex gap-3 shrink-0">
            <div className="bg-white/15 backdrop-blur rounded-2xl px-4 py-2.5 text-center">
              <div className="text-xl font-bold">{stats.totalQuestions}</div>
              <div className="text-[11px] text-ocean-100">Câu hỏi trong kho</div>
            </div>
            <div className="bg-white/15 backdrop-blur rounded-2xl px-4 py-2.5 text-center">
              <div className="text-xl font-bold">{stats.totalCacheHits}</div>
              <div className="text-[11px] text-ocean-100">Lượt tái sử dụng</div>
            </div>
          </div>
        )}
      </div>

      {/* Khung Chat */}
      <div className="bg-white rounded-3xl border border-ocean-100 shadow-sm flex flex-col h-[500px] overflow-hidden">
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex ${
                m.role === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              <div
                className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm space-y-1.5 ${
                  m.role === 'user'
                    ? 'bg-ocean-600 text-white rounded-br-sm'
                    : 'bg-ocean-50/70 border border-ocean-100 text-slate-800 rounded-bl-sm'
                }`}
              >
                {m.role === 'assistant' && renderBadge(m)}
                <p className="whitespace-pre-wrap leading-relaxed">{m.text}</p>
                {m.matchedQuestion && (
                  <p className="text-[11px] text-slate-500 italic pt-1 border-t border-ocean-100">
                    Khớp câu hỏi trong kho: "{m.matchedQuestion}"
                  </p>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="bg-ocean-50 border border-ocean-100 rounded-2xl px-4 py-3 text-sm text-ocean-700 animate-pulse">
                Đang tra cứu kho tri thức & xử lý...
              </div>
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            askQuestion(question);
          }}
          className="p-3 border-t border-ocean-100 bg-ocean-50/30 flex gap-2"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Nhập câu hỏi kiến thức CNTT (từ 3 đến 500 ký tự)..."
            className="flex-1 px-4 py-2.5 rounded-xl border border-ocean-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-ocean-500"
          />
          <button
            type="submit"
            disabled={loading || question.trim().length < 3}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-ocean-600 hover:bg-ocean-700 disabled:opacity-50 text-white text-sm font-semibold transition"
          >
            <Send className="w-4 h-4" />
            Hỏi
          </button>
        </form>
      </div>
    </div>
  );
}
