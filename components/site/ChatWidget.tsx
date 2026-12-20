'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { MessageCircle, Send, X } from 'lucide-react';
import { useI18n } from '@/components/providers/LanguageProvider';
import { PROPERTY_IDS, whatsappUrl, type PropertyId } from '@/lib/constants';
import { estimateRangeByProperty, formatPKR } from '@/lib/pricing';
import { OPEN_CHAT_EVENT } from '@/components/site/useChat';

type Stage = 'idle' | 'panels' | 'property';
type ChatMessage = {
  id: number;
  role: 'user' | 'assistant';
  text: string;
  handoff?: boolean;
};

const PROPERTY_KEYWORDS: Record<PropertyId, string[]> = {
  home: ['home', 'house', 'ghar', 'گھر', 'مکان'],
  shop: ['shop', 'duka', 'store', 'دکان', 'دکانیں'],
  school: ['school', 'college', 'university', 'اسکول', 'کالج', 'یونیورسٹی'],
  factory: ['factory', 'industrial', 'mill', 'فیکٹری', 'کارخانہ'],
  hospital: ['hospital', 'clinic', 'commercial', 'اسپتال', 'ہسپتال', 'کمرشل'],
};

function detectProperty(text: string): PropertyId | null {
  const lower = text.toLowerCase();
  for (const id of PROPERTY_IDS) {
    if (PROPERTY_KEYWORDS[id].some((word) => lower.includes(word))) return id;
  }
  return null;
}

export function ChatWidget() {
  const { c } = useI18n();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [stage, setStage] = useState<Stage>('idle');
  const [panels, setPanels] = useState<number | null>(null);
  const idRef = useRef(1);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Reset the conversation when the language changes so every reply matches the UI language.
  useEffect(() => {
    setMessages([]);
    setStage('idle');
    setPanels(null);
    setInput('');
  }, [c]);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(OPEN_CHAT_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_CHAT_EVENT, onOpen);
  }, []);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 60);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [messages, open, stage]);

  const addAssistant = useCallback((text: string, handoff = false) => {
    setMessages((prev) => [...prev, { id: idRef.current++, role: 'assistant', text, handoff }]);
  }, []);

  const askForProperty = useCallback(
    (count: number) => {
      setPanels(count);
      setStage('property');
      addAssistant(`${count} ${c.common.panels}. ${c.chat.askProperty}`);
    },
    [addAssistant, c],
  );

  const handlePanelCount = useCallback(
    (count: number) => {
      if (!Number.isFinite(count) || count < 1 || count > 200) {
        addAssistant(c.chat.quoteInvalid);
        return;
      }
      if (count > 15) {
        setPanels(null);
        setStage('idle');
        addAssistant(c.chat.quoteLarge, true);
        return;
      }
      askForProperty(count);
    },
    [addAssistant, askForProperty, c],
  );

  const showQuote = useCallback(
    (propertyId: PropertyId) => {
      if (!panels) return;
      const range = estimateRangeByProperty(propertyId, panels);
      setStage('idle');
      if (!range) {
        addAssistant(c.chat.quoteInvalid);
        return;
      }
      const propertyLabel = c.labels.properties[propertyId];
      const rangeText = `${formatPKR(range.low)} – ${formatPKR(range.high)}`;
      addAssistant(
        c.chat.quoteRange
          .replace('{panels}', String(panels))
          .replace('{property}', propertyLabel)
          .replace('{range}', rangeText),
      );
      setPanels(null);
    },
    [addAssistant, c, panels],
  );

  const respond = useCallback(
    (raw: string) => {
      const text = raw.trim();
      if (!text) return;
      setMessages((prev) => [...prev, { id: idRef.current++, role: 'user', text }]);
      const lower = text.toLowerCase();

      if (stage === 'property') {
        const propertyId = detectProperty(text);
        if (propertyId) showQuote(propertyId);
        else addAssistant(c.chat.askProperty);
        return;
      }

      const numberMatch = text.match(/\d+/);
      if (stage === 'panels') {
        if (!numberMatch) {
          addAssistant(c.chat.quoteInvalid);
          return;
        }
        handlePanelCount(Number(numberMatch[0]));
        return;
      }

      if (numberMatch) {
        handlePanelCount(Number(numberMatch[0]));
        return;
      }
      if (/price|cost|package|rate|qeemat|قیمت|پیکج|ریٹ|پلان/.test(lower)) {
        setStage('idle');
        setPanels(null);
        addAssistant(c.chat.pricesReply);
        return;
      }
      if (/book|booking|slot|appoint|بک|بکنگ|وقت/.test(lower)) {
        setStage('idle');
        setPanels(null);
        addAssistant(c.chat.bookingReply);
        return;
      }
      setStage('idle');
      setPanels(null);
      addAssistant(c.chat.otherReply, true);
    },
    [addAssistant, c, handlePanelCount, showQuote, stage],
  );

  const sendQuick = (kind: 'prices' | 'quote' | 'book' | 'other') => {
    if (kind === 'prices') {
      setMessages((prev) => [
        ...prev,
        { id: idRef.current++, role: 'user', text: c.chat.quickPrices },
        { id: idRef.current++, role: 'assistant', text: c.chat.pricesReply },
      ]);
      setStage('idle');
      setPanels(null);
    } else if (kind === 'quote') {
      setMessages((prev) => [
        ...prev,
        { id: idRef.current++, role: 'user', text: c.chat.quickQuote },
        { id: idRef.current++, role: 'assistant', text: c.chat.askPanels },
      ]);
      setStage('panels');
      setPanels(null);
    } else if (kind === 'book') {
      setMessages((prev) => [
        ...prev,
        { id: idRef.current++, role: 'user', text: c.chat.quickBook },
        { id: idRef.current++, role: 'assistant', text: c.chat.bookingReply },
      ]);
      setStage('idle');
    } else {
      setMessages((prev) => [
        ...prev,
        { id: idRef.current++, role: 'user', text: c.chat.quickOther },
        { id: idRef.current++, role: 'assistant', text: c.chat.otherReply, handoff: true },
      ]);
      setStage('idle');
    }
    window.setTimeout(() => inputRef.current?.focus(), 40);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const text = input;
    setInput('');
    respond(text);
  };

  const resetChat = () => {
    setMessages([]);
    setStage('idle');
    setPanels(null);
    setInput('');
    window.setTimeout(() => inputRef.current?.focus(), 30);
  };

  return (
    <>
      {open ? (
        <section
          id="solarcare-chat"
          role="dialog"
          aria-label={c.chat.title}
          className="fixed bottom-[84px] end-4 z-50 flex h-[min(560px,calc(100dvh-10.5rem))] w-[min(390px,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl border border-forest-100 bg-white shadow-2xl xl:bottom-6 xl:h-[min(580px,calc(100dvh-5.5rem))]"
        >
          <div className="flex items-start justify-between gap-3 bg-forest px-4 py-3.5 text-white">
            <div className="min-w-0">
              <p className="font-display text-lg leading-tight">{c.chat.title}</p>
              <p className="mt-0.5 text-xs text-mint-200">{c.chat.online}</p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={resetChat}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full text-white/80 transition hover:bg-white/10 hover:text-white"
                aria-label={c.chat.restart}
                title={c.chat.restart}
              >
                <span aria-hidden="true" className="text-lg leading-none">↺</span>
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full text-white/80 transition hover:bg-white/10 hover:text-white"
                aria-label={c.chat.close}
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div ref={logRef} className="flex-1 space-y-3 overflow-y-auto bg-mist px-4 py-4" aria-live="polite">
            <div className="flex justify-start">
              <p className="max-w-[86%] rounded-2xl rounded-ss-md bg-white px-3.5 py-2.5 text-[15px] leading-relaxed text-ink shadow-sm">
                {c.chat.greeting}
              </p>
            </div>
            {messages.map((message) => (
              <div key={message.id} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[86%] rounded-2xl px-3.5 py-2.5 text-[15px] leading-relaxed shadow-sm ${
                    message.role === 'user'
                      ? 'rounded-se-md bg-forest text-white'
                      : 'rounded-ss-md bg-white text-ink'
                  }`}
                >
                  <p>{message.text}</p>
                  {message.handoff ? (
                    <a
                      href={whatsappUrl(c.chat.handoffPrefill)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2.5 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-forest px-4 text-sm font-semibold text-white transition hover:bg-forest-700"
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      {c.chat.whatsappHandoff}
                    </a>
                  ) : null}
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-forest-100 bg-white px-3 pb-3 pt-2.5">
            {stage === 'property' ? (
              <div className="mb-2 flex flex-wrap gap-1.5" role="group" aria-label={c.chat.askProperty}>
                {PROPERTY_IDS.map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => respond(c.labels.properties[id])}
                    className="inline-flex min-h-[40px] items-center rounded-full border border-forest-200 bg-forest-50 px-3 text-sm font-semibold text-forest transition hover:bg-forest hover:text-white"
                  >
                    {c.chat[`property${id.charAt(0).toUpperCase()}${id.slice(1)}` as 'propertyHome' | 'propertyShop' | 'propertySchool' | 'propertyFactory' | 'propertyHospital']}
                  </button>
                ))}
              </div>
            ) : (
              <div className="mb-2 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label={c.chat.subtitle}>
                <button
                  type="button"
                  onClick={() => sendQuick('prices')}
                  className="inline-flex min-h-[40px] shrink-0 items-center rounded-full border border-forest-200 bg-forest-50 px-3 text-sm font-semibold text-forest transition hover:bg-forest hover:text-white"
                >
                  {c.chat.quickPrices}
                </button>
                <button
                  type="button"
                  onClick={() => sendQuick('quote')}
                  className="inline-flex min-h-[40px] shrink-0 items-center rounded-full border border-forest-200 bg-forest-50 px-3 text-sm font-semibold text-forest transition hover:bg-forest hover:text-white"
                >
                  {c.chat.quickQuote}
                </button>
                <button
                  type="button"
                  onClick={() => sendQuick('book')}
                  className="inline-flex min-h-[40px] shrink-0 items-center rounded-full border border-forest-200 bg-forest-50 px-3 text-sm font-semibold text-forest transition hover:bg-forest hover:text-white"
                >
                  {c.chat.quickBook}
                </button>
                <button
                  type="button"
                  onClick={() => sendQuick('other')}
                  className="inline-flex min-h-[40px] shrink-0 items-center rounded-full border border-forest-200 bg-forest-50 px-3 text-sm font-semibold text-forest transition hover:bg-forest hover:text-white"
                >
                  {c.chat.quickOther}
                </button>
              </div>
            )}

            <form onSubmit={onSubmit} className="flex items-center gap-2">
              <label htmlFor="chat-input" className="sr-only">
                {c.chat.inputLabel}
              </label>
              <input
                ref={inputRef}
                id="chat-input"
                type="text"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder={c.chat.inputPlaceholder}
                autoComplete="off"
                maxLength={300}
                className="min-h-[46px] min-w-0 flex-1 rounded-full border border-forest-100 bg-mist px-4 text-base text-ink outline-none placeholder:text-ink/40 focus:border-forest focus:bg-white"
              />
              <button
                type="submit"
                disabled={!input.trim()}
                aria-label={c.chat.send}
                className="inline-flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-full bg-forest text-white transition hover:bg-forest-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Send className="h-4 w-4 flip-rtl" aria-hidden="true" />
              </button>
            </form>
            <a
              href={whatsappUrl(c.chat.handoffPrefill)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-forest-700 underline decoration-forest-200 underline-offset-2"
            >
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
              {c.chat.whatsappHandoff}
            </a>
          </div>
        </section>
      ) : null}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="solarcare-chat"
        aria-label={open ? c.chat.close : c.chat.open}
        className={`fixed bottom-[84px] end-4 z-50 inline-flex h-14 w-14 items-center justify-center rounded-full bg-forest text-white shadow-lift transition hover:bg-forest-700 active:scale-95 xl:bottom-6 ${
          open ? 'hidden' : ''
        }`}
      >
        <MessageCircle className="h-6 w-6" aria-hidden="true" />
        <span className="absolute -end-0.5 -top-0.5 h-3.5 w-3.5 rounded-full border-2 border-white bg-mint-400" aria-hidden="true" />
      </button>
    </>
  );
}
