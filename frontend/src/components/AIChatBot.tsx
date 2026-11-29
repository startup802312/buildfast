import React, { useState, useRef, useEffect } from 'react';
import { Camera, Send, Sparkles, Volume2, X, MessageSquare } from 'lucide-react';
import { ChatMessage } from '../types';
import { api } from '../services/api';

export const AIChatBot = () => {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text: "Hello! I'm BuildFast's Gemini AI site engineer. Ask me for material estimates (cement bags, TMT steel, bricks for your area), product comparisons, or upload a photo of any site material.",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [prevId, setPrevId] = useState<string | undefined>(undefined);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  const send = async () => {
    const trimmed = input.trim();
    if (!trimmed && !imageFile) return;

    const userMsg: ChatMessage = {
      role: 'user',
      text: imageFile ? `Photo: ${imageFile.name}${trimmed ? `\n${trimmed}` : ''}` : trimmed,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);
    setInput('');

    try {
      let responseText = '';
      if (imageFile) {
        const result = await api.recognizeMaterial(imageFile);
        responseText = result.result;
        setImageFile(null);
      } else {
        const result = await api.chat(trimmed, prevId);
        responseText = result.text;
        setPrevId(result.interactionId);
      }
      setMessages((prev) => [...prev, { role: 'assistant', text: responseText, timestamp: new Date() }]);
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Please try again.';
      setMessages((prev) => [...prev, { role: 'assistant', text: `Note: ${errMsg}`, timestamp: new Date() }]);
    }
    setLoading(false);
  };

  const speakMessage = async (text: string) => {
    try {
      const result = await api.tts(text.slice(0, 300));
      if (result.audio) {
        const audio = new Audio(`data:audio/wav;base64,${result.audio}`);
        audio.play().catch(() => {});
      }
    } catch {}
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open BuildFast AI Assistant"
        className="btn-primary-cta fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-full border border-[#e5d4b8] bg-[#762536] px-5 py-3.5 text-sm font-semibold text-white shadow-[0_10px_30px_rgba(118,37,54,0.32)] hover:bg-[#61202e]"
      >
        <Sparkles className="h-4 w-4 text-[#e9d7b9]" />
        <span>Ask Site AI</span>
      </button>
    );
  }

  return (
    <div className="fixed bottom-5 right-5 z-50 flex h-[560px] w-[min(92vw,390px)] flex-col overflow-hidden rounded-2xl border border-[#e3d6c3] bg-[#fffdf9] shadow-[0_18px_48px_rgba(52,45,40,0.22)]">
      {/* Header */}
      <div className="flex items-center justify-between bg-[#241a15] px-4 py-3.5 text-white border-b border-[#3a2c24]">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#762536] text-[#e9d7b9]">
            <MessageSquare className="h-4 w-4" />
          </span>
          <div>
            <div className="bf-serif text-sm font-semibold leading-tight">BuildFast AI Desk</div>
            <div className="text-[11px] text-[#cbb8a4]">Gemini 4 • Estimator &amp; Vision</div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close AI Assistant"
          className="flex h-8 w-8 items-center justify-center rounded-full text-[#cbb8a4] hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#fcfaf6]">
        {messages.map((m, i) => (
          <div
            key={i}
            className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[84%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed whitespace-pre-wrap ${
                m.role === 'user'
                  ? 'rounded-br-sm bg-[#762536] text-white'
                  : 'rounded-bl-sm border border-[#eadfce] bg-white text-[#342d28] shadow-2xs'
              }`}
            >
              {m.text}
            </div>
            {m.role === 'assistant' && (
              <button
                type="button"
                onClick={() => speakMessage(m.text)}
                className="mt-1 inline-flex items-center gap-1 px-1 text-[11px] font-medium text-[#987047] hover:text-[#762536]"
              >
                <Volume2 className="h-3 w-3" />
                <span>Listen</span>
              </button>
            )}
          </div>
        ))}
        {loading && (
          <div className="inline-block rounded-2xl border border-[#eadfce] bg-white px-3.5 py-2 text-xs text-[#80766d]">
            Analyzing site request...
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {imageFile && (
        <div className="flex items-center justify-between bg-[#faf5ed] border-t border-[#eee4d6] px-3.5 py-2 text-xs text-[#483f36]">
          <span className="truncate">Photo: {imageFile.name}</span>
          <button
            type="button"
            onClick={() => setImageFile(null)}
            className="text-[#762536] font-semibold ml-2"
          >
            Remove
          </button>
        </div>
      )}

      {/* Input */}
      <div className="flex items-center gap-2 border-t border-[#eee4d6] bg-white p-3">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          title="Upload material photo for AI recognition"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#e5d8c6] bg-[#faf5ed] text-[#762536] hover:border-[#b88a4e]"
        >
          <Camera className="h-4 w-4" />
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => setImageFile(e.target.files?.[0] || null)}
        />
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && send()}
          placeholder="Ask about cement, steel, BOQ..."
          className="flex-1 h-10 rounded-xl border border-[#e5d8c6] bg-[#fffdf9] px-3 text-[13px] text-[#342d28]"
        />
        <button
          type="button"
          onClick={send}
          disabled={loading}
          className="flex h-10 items-center justify-center gap-1 rounded-xl bg-[#762536] px-3.5 text-xs font-semibold text-white hover:bg-[#61202e] disabled:opacity-50"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
