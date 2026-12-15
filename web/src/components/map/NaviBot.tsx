import { useState, useRef, useEffect } from 'react';
import { Brain, X, Send, Sparkles, Fuel, Hospital, AlertCircle } from 'lucide-react';
import { ogRun } from '@/og/gateway';
import type { ChatMessage } from '@/types/map';

interface NaviBotProps {
  isOpen: boolean;
  onToggle: () => void;
  onSearchPoi: (type: string) => void;
  isMobile: boolean;
}

const SUGGESTION_CHIPS = [
  { label: 'Nearest petrol station?', icon: <Fuel size={14} /> },
  { label: 'Route to nearest hospital?', icon: <Hospital size={14} /> },
  { label: 'Traffic conditions?', icon: <AlertCircle size={14} /> },
];

export default function NaviBot({ isOpen, onToggle, onSearchPoi, isMobile }: NaviBotProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, typing]);

  const addMessage = (role: 'user' | 'ai', content: string) => {
    setMessages((prev) => [...prev, { id: Date.now().toString(), role, content, timestamp: Date.now() }]);
  };

  const handleSend = async (text: string) => {
    if (!text.trim()) return;
    addMessage('user', text);
    setInput('');
    setTyping(true);

    // Route through the governed AI gateway: policy → PII floor → provider → judge → audit.
    const result = await ogRun({ pipelineId: 'navibot-qa', prompt: text });
    addMessage('ai', result.text);
    setTyping(false);

    // Handle POI searches (local map data — no AI egress involved)
    if (result.outcome === 'success') {
      if (text.toLowerCase().includes('petrol') || text.toLowerCase().includes('gas')) {
        onSearchPoi('fuel');
      } else if (text.toLowerCase().includes('hospital') || text.toLowerCase().includes('medical')) {
        onSearchPoi('hospital');
      }
    }
  };

  if (!isOpen) {
    return (
      <button
        onClick={onToggle}
        className="fixed z-[45] w-[52px] h-[52px] rounded-full flex items-center justify-center transition-all duration-200 hover:brightness-110 hover:scale-105 active:scale-95"
        style={{
          right: 16,
          bottom: isMobile ? 200 : 100,
          background: 'linear-gradient(135deg, #38BDF8 0%, #0EA5E9 50%, #38BDF8 100%)',
          boxShadow: '0 0 20px rgba(56,189,248,0.3)',
          animation: 'botEntrance 400ms cubic-bezier(0.34,1.56,0.64,1)',
        }}
      >
        <Brain size={22} className="text-white" />
        <style>{`
          @keyframes botEntrance {
            from { transform: scale(0); opacity: 0; }
            to { transform: scale(1); opacity: 1; }
          }
        `}</style>
      </button>
    );
  }

  const chatStyle: React.CSSProperties = isMobile
    ? {
        position: 'fixed', bottom: 0, left: 0, right: 0,
        height: '90vh', backgroundColor: '#111827',
        borderRadius: '24px 24px 0 0',
        borderTop: '1px solid rgba(255,255,255,0.1)',
        zIndex: 100,
        display: 'flex', flexDirection: 'column',
        animation: 'slideUp 400ms cubic-bezier(0.16,1,0.3,1)',
      }
    : {
        position: 'fixed', right: 16, bottom: 100,
        width: 380, height: 500, backgroundColor: '#111827',
        borderRadius: 16, border: '1px solid rgba(255,255,255,0.1)',
        boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
        zIndex: 100,
        display: 'flex', flexDirection: 'column',
        animation: 'chatExpand 400ms cubic-bezier(0.16,1,0.3,1)',
      };

  return (
    <>
      <div
        className="fixed inset-0 z-[99]"
        style={{ backgroundColor: 'rgba(0,0,0,0.2)' }}
        onClick={onToggle}
      />
      <div style={chatStyle}>
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[rgba(255,255,255,0.06)] shrink-0">
          <div className="flex items-center gap-2">
            <Brain size={18} className="text-[#38BDF8]" />
            <div>
              <h3 className="text-sm font-semibold text-[#F8FAFC]">Navi</h3>
              <p className="text-xs text-[#64748B]">AI Assistant</p>
            </div>
            <span className="flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-[#34D399] opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#34D399]" />
            </span>
          </div>
          <button onClick={onToggle} className="p-1.5 rounded-full hover:bg-[rgba(255,255,255,0.1)] transition-colors">
            <X size={18} className="text-[#94A3B8]" />
          </button>
        </div>

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
          {messages.length === 0 && (
            <div className="text-center py-8">
              <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-[rgba(56,189,248,0.1)] flex items-center justify-center">
                <Sparkles size={24} className="text-[#38BDF8]" />
              </div>
              <p className="text-sm text-[#94A3B8]">
                Hi! I'm Navi, your AI navigation assistant. Ask me anything about your journey.
              </p>
            </div>
          )}

          {messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className="max-w-[85%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed"
                style={{
                  backgroundColor: msg.role === 'user' ? 'rgba(56,189,248,0.15)' : '#1A2235',
                  color: '#F8FAFC',
                  borderBottomRightRadius: msg.role === 'user' ? 4 : 16,
                  borderBottomLeftRadius: msg.role === 'user' ? 16 : 4,
                }}
              >
                {msg.content}
              </div>
            </div>
          ))}

          {typing && (
            <div className="flex justify-start">
              <div className="px-3.5 py-2.5 rounded-2xl bg-[#1A2235]" style={{ borderBottomLeftRadius: 4 }}>
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full bg-[#64748B] animate-bounce" style={{ animationDelay: '0ms' }} />
                  <div className="w-2 h-2 rounded-full bg-[#64748B] animate-bounce" style={{ animationDelay: '150ms' }} />
                  <div className="w-2 h-2 rounded-full bg-[#64748B] animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Suggestion chips */}
        {messages.length === 0 && (
          <div className="px-4 pb-2 shrink-0">
            <div className="flex gap-2 overflow-x-auto pb-1">
              {SUGGESTION_CHIPS.map((chip) => (
                <button
                  key={chip.label}
                  onClick={() => handleSend(chip.label)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all duration-200 hover:brightness-110"
                  style={{
                    backgroundColor: 'rgba(56,189,248,0.1)',
                    border: '1px solid rgba(56,189,248,0.2)',
                    color: '#38BDF8',
                  }}
                >
                  {chip.icon}
                  {chip.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Input */}
        <div className="px-4 py-3 border-t border-[rgba(255,255,255,0.06)] shrink-0">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleSend(input); }}
              placeholder="Ask Navi anything..."
              className="flex-1 h-10 px-3 rounded-full bg-[#1A2235] border border-[rgba(255,255,255,0.1)] text-sm text-[#F8FAFC] placeholder-[#64748B] outline-none focus:border-[#38BDF8] transition-colors"
            />
            <button
              onClick={() => handleSend(input)}
              disabled={!input.trim() || typing}
              className="w-10 h-10 rounded-full flex items-center justify-center transition-all duration-200 disabled:opacity-40"
              style={{
                background: input.trim() && !typing ? 'linear-gradient(135deg, #38BDF8, #0EA5E9)' : '#243049',
              }}
            >
              <Send size={16} className="text-white" />
            </button>
          </div>
        </div>

        <style>{`
          @keyframes slideUp {
            from { transform: translateY(100%); }
            to { transform: translateY(0); }
          }
          @keyframes chatExpand {
            from { opacity: 0; transform: scale(0.9) translateY(10px); }
            to { opacity: 1; transform: scale(1) translateY(0); }
          }
        `}</style>
      </div>
    </>
  );
}
