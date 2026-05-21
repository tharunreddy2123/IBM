import { useState, useRef, useEffect } from 'react';
import { useTheme } from '../context/ThemeContext';
import { Bot, X, Send, Sparkles, AlertCircle } from 'lucide-react';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

const suggestedPrompts = [
  'What is the cluster health status?',
  'Are there any failing pods?',
  'Show deployment rollout issues',
  'Analyze warning events',
  'Which pods have high restarts?',
  'What needs my attention right now?',
];

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

async function askAI(question: string): Promise<string> {
  const url = `${SUPABASE_URL}/functions/v1/ai-assistant`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ question }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(err.error || `API error: ${res.status}`);
  }

  const data = await res.json() as { answer: string };
  return data.answer || 'No response received.';
}

function renderMarkdown(text: string, isDark: boolean) {
  const lines = text.split('\n');
  return lines.map((line, j) => {
    // Headers
    if (line.startsWith('### ')) {
      return <p key={j} className={`font-bold text-sm mt-2 mb-1 ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>{line.replace('### ', '')}</p>;
    }
    if (line.startsWith('## ')) {
      return <p key={j} className={`font-bold text-sm mt-3 mb-1 ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>{line.replace('## ', '')}</p>;
    }
    // Bold lines
    if (line.startsWith('**') && line.endsWith('**') && !line.includes('**', 2)) {
      return <p key={j} className="font-bold mb-1">{renderInline(line.replace(/\*\*/g, ''), isDark)}</p>;
    }
    // Bullet points
    if (line.startsWith('- ')) {
      return <p key={j} className="pl-3 relative before:content-[''] before:absolute before:left-0 before:top-2 before:w-1 before:h-1 before:rounded-full before:bg-current opacity-90">{renderInline(line.substring(2), isDark)}</p>;
    }
    // Numbered items
    if (/^\d+\.\s/.test(line)) {
      return <p key={j} className="pl-3 opacity-90">{renderInline(line, isDark)}</p>;
    }
    // Table rows
    if (line.startsWith('|')) {
      if (line.replace(/[|\-\s]/g, '') === '') return null; // separator
      const cells = line.split('|').filter(c => c.trim());
      return (
        <div key={j} className="flex gap-3 text-xs font-mono opacity-80 py-0.5">
          {cells.map((cell, k) => (
            <span key={k} className={k === 0 ? 'font-medium min-w-[120px]' : 'min-w-[80px]'}>{cell.trim()}</span>
          ))}
        </div>
      );
    }
    // Code blocks (inline backticks)
    if (line.startsWith('```')) return null;
    // Empty lines
    if (!line.trim()) return <div key={j} className="h-1" />;
    // Regular text
    return <p key={j}>{renderInline(line, isDark)}</p>;
  });
}

function renderInline(text: string, isDark: boolean) {
  const parts: React.ReactNode[] = [];
  let remaining = text;
  let key = 0;

  interface MatchInfo { idx: number; len: number; node: React.ReactNode }

  while (remaining) {
    const boldMatch = remaining.match(/\*\*(.+?)\*\*/);
    const codeMatch = remaining.match(/`([^`]+)`/);

    const candidates: MatchInfo[] = [];

    if (boldMatch && boldMatch.index !== undefined) {
      candidates.push({
        idx: boldMatch.index,
        len: boldMatch[0].length,
        node: <strong key={key++} className={isDark ? 'text-blue-400' : 'text-blue-600'}>{boldMatch[1]}</strong>,
      });
    }
    if (codeMatch && codeMatch.index !== undefined) {
      candidates.push({
        idx: codeMatch.index,
        len: codeMatch[0].length,
        node: <code key={key++} className={`px-1 py-0.5 rounded text-xs font-mono ${isDark ? 'bg-white/10 text-cyan-300' : 'bg-gray-200 text-cyan-700'}`}>{codeMatch[1]}</code>,
      });
    }

    if (candidates.length === 0) {
      parts.push(remaining);
      break;
    }

    const best = candidates.reduce((a, b) => a.idx < b.idx ? a : b);

    if (best.idx > 0) {
      parts.push(remaining.substring(0, best.idx));
    }
    parts.push(best.node);
    remaining = remaining.substring(best.idx + best.len);
  }

  return <>{parts}</>;
}

export default function AIChat() {
  const { isDark } = useTheme();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = async (text: string) => {
    if (!text.trim() || streaming) return;
    const userMsg: Message = { role: 'user', content: text, timestamp: new Date() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setStreaming(true);
    setError(null);

    try {
      const response = await askAI(text);
      const aiMsg: Message = { role: 'assistant', content: response, timestamp: new Date() };
      setMessages(prev => [...prev, aiMsg]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to get AI response');
    } finally {
      setStreaming(false);
    }
  };

  return (
    <>
      {/* Floating button */}
      <button
        onClick={() => setOpen(!open)}
        className={`fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full shadow-2xl flex items-center justify-center transition-all duration-300 hover:scale-110 ${
          open
            ? 'bg-gray-600 rotate-0'
            : 'bg-gradient-to-br from-blue-500 to-cyan-400 animate-pulse'
        }`}
      >
        {open ? <X size={24} className="text-white" /> : <Bot size={24} className="text-white" />}
      </button>

      {/* Chat panel */}
      {open && (
        <div
          className={`fixed bottom-24 right-6 z-50 w-[440px] h-[580px] rounded-2xl shadow-2xl border flex flex-col overflow-hidden ${
            isDark
              ? 'bg-[#0d1220] border-white/[0.08]'
              : 'bg-white border-gray-200'
          }`}
        >
          {/* Header */}
          <div className="flex items-center gap-3 px-4 py-3 border-b border-white/[0.06] bg-gradient-to-r from-blue-500/10 to-cyan-400/10">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center">
              <Sparkles size={16} className="text-white" />
            </div>
            <div>
              <h3 className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>IBM AI Assistant</h3>
              <p className={`text-[10px] ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>OpenShift Intelligent Operations</p>
            </div>
            <div className="ml-auto flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-emerald-400" />
              <span className={`text-[10px] ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>Live</span>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.length === 0 && (
              <div className="text-center py-6">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500/20 to-cyan-400/20 flex items-center justify-center mx-auto mb-3">
                  <Bot size={24} className="text-blue-400" />
                </div>
                <p className={`text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                  AI Operations Assistant
                </p>
                <p className={`text-xs mb-4 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                  Connected to your OpenShift cluster. Ask about health, pods, deployments, or events.
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {suggestedPrompts.map((prompt, i) => (
                    <button
                      key={i}
                      onClick={() => send(prompt)}
                      className={`text-left text-xs px-3 py-2 rounded-lg transition-colors ${
                        isDark
                          ? 'bg-white/[0.04] text-gray-400 hover:bg-white/[0.08] hover:text-gray-200'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[90%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-blue-500 text-white'
                      : isDark
                        ? 'bg-white/[0.06] text-gray-200'
                        : 'bg-gray-100 text-gray-800'
                  }`}
                >
                  {msg.role === 'assistant' ? (
                    <div className="whitespace-pre-wrap text-[13px] leading-relaxed">
                      {renderMarkdown(msg.content, isDark)}
                    </div>
                  ) : (
                    msg.content
                  )}
                </div>
              </div>
            ))}

            {streaming && (
              <div className="flex justify-start">
                <div className={`rounded-2xl px-4 py-3 ${isDark ? 'bg-white/[0.06]' : 'bg-gray-100'}`}>
                  <div className="flex gap-1.5">
                    <div className="w-2 h-2 rounded-full bg-blue-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="w-2 h-2 rounded-full bg-blue-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="w-2 h-2 rounded-full bg-blue-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}

            {error && (
              <div className={`flex items-center gap-2 text-xs px-3 py-2 rounded-lg ${isDark ? 'bg-red-500/10 text-red-400' : 'bg-red-50 text-red-600'}`}>
                <AlertCircle size={14} />
                <span>{error}</span>
                <button onClick={() => send(messages[messages.length - 1]?.role === 'user' ? messages[messages.length - 1].content : '')} className="ml-auto underline">
                  Retry
                </button>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div className={`px-4 py-3 border-t ${isDark ? 'border-white/[0.06]' : 'border-gray-200'}`}>
            <div className={`flex items-center gap-2 rounded-xl px-3 py-2 ${isDark ? 'bg-white/[0.04]' : 'bg-gray-100'}`}>
              <input
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && send(input)}
                placeholder="Ask about your cluster..."
                className={`flex-1 bg-transparent text-sm outline-none ${isDark ? 'text-white placeholder-gray-500' : 'text-gray-900 placeholder-gray-400'}`}
              />
              <button
                onClick={() => send(input)}
                disabled={!input.trim() || streaming}
                className={`p-1.5 rounded-lg transition-colors ${
                  input.trim() && !streaming
                    ? 'bg-blue-500 text-white hover:bg-blue-600'
                    : isDark
                      ? 'text-gray-600'
                      : 'text-gray-400'
                }`}
              >
                <Send size={16} />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
