import React, { useState, useRef, useEffect } from 'react';
import { X, Send, RotateCcw, MessageCircleQuestion, AlertCircle, Maximize2, Sparkles } from 'lucide-react';
import { AISchedule, User } from '../types';
import { chatWithRobiGemini } from '../services/geminiClient';
import { RobiMascotIcon } from './RobiMascotIcon';

interface RobiChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  isError?: boolean;
}

interface RobiChatWidgetProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  user: User | null;
  currentSchedule: AISchedule | null;
  onNavigateToRobiPage?: () => void;
}

const QUICK_QUESTIONS_DEFAULT = [
  'Bu haftaki Maarif konularımı özetler misin?',
  'Yazılıya son gün nasıl tekrar yapmalıyım?',
  'Matematik yeni nesil soruları nasıl çözerim?',
  'Verimli Pomodoro çalışma tekniği nedir?',
];

const QUICK_QUESTIONS_LGS = [
  'LGS Matematik yeni nesil sorularda nelere dikkat etmeliyim?',
  'Deneme netlerimi artırmak için nasıl analiz yapmalıyım?',
  'Fen Bilimleri Basınç konusunu kısaca anlatır mısın?',
  'Günlük kaç paragraf sorusu çözmeliyim?',
];

function renderFormattedLine(line: string, keyPrefix: string) {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={`${keyPrefix}-b-${idx}`} className="font-bold text-[#0D84FF] dark:text-sky-400">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={`${keyPrefix}-t-${idx}`}>{part}</React.Fragment>;
  });
}

function FormattedRobiText({ text }: { text: string }) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5 text-[13px] font-medium leading-relaxed break-words">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) {
          return <div key={`sp-${idx}`} className="h-1" />;
        }
        if (line.startsWith('- ') || line.startsWith('* ')) {
          return (
            <div key={`li-${idx}`} className="flex items-start gap-2 pl-1">
              <span className="text-[#0D84FF] dark:text-sky-400 font-bold leading-5">•</span>
              <span className="flex-1">{renderFormattedLine(line.slice(2), `li-${idx}`)}</span>
            </div>
          );
        }
        return <p key={`p-${idx}`}>{renderFormattedLine(rawLine, `p-${idx}`)}</p>;
      })}
    </div>
  );
}

export const RobiChatWidget: React.FC<RobiChatWidgetProps> = ({
  isOpen,
  onOpenChange,
  user,
  currentSchedule,
  onNavigateToRobiPage,
}) => {
  const activeGrade = user?.grade || currentSchedule?.studentGrade || '7. Sınıf';
  const greetingName = user?.name ? ` ${user.name.split(' ')[0]}` : '';

  const buildWelcomeMessage = (): RobiChatMessage => ({
    id: 'robi_welcome',
    role: 'model',
    text: `Merhaba${greetingName}! Ben **Robi**, okulGO yapay zeka ders asistanınım. ${activeGrade} Maarif Modeli konuları, ödevlerin, soru çözümleri veya çalışma planınla ilgili aklına takılan her şeyi bana sorabilirsin!`,
  });

  const [messages, setMessages] = useState<RobiChatMessage[]>(() => [buildWelcomeMessage()]);
  const [inputValue, setInputValue] = useState('');
  const [isSending, setIsSending] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      const t = setTimeout(() => inputRef.current?.focus(), 120);
      return () => clearTimeout(t);
    }
  }, [isOpen, messages.length, isSending]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onOpenChange(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onOpenChange]);

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isSending) return;

    const userMsg: RobiChatMessage = {
      id: `usr_${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextMessages = [...messages.filter((m) => !m.isError), userMsg];
    setMessages(nextMessages);
    setInputValue('');
    setIsSending(true);

    try {
      const scheduleSummary = currentSchedule
        ? `${currentSchedule.programTitle} (${currentSchedule.studyMode || 'Normal'}, Haftalık ${currentSchedule.totalWeeklyHours} saat)`
        : '';

      const reply = await chatWithRobiGemini({
        messages: nextMessages.map((m) => ({ role: m.role, text: m.text })),
        grade: activeGrade,
        userName: user?.name || '',
        scheduleSummary,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `robi_${Date.now()}`,
          role: 'model',
          text: reply,
        },
      ]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'model',
          text: err?.message || 'Bağlantı sırasında bir sorun oluştu. Lütfen tekrar dene.',
          isError: true,
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(inputValue);
  };

  const handleResetChat = () => {
    setMessages([buildWelcomeMessage()]);
    setInputValue('');
  };

  const quickQuestions = activeGrade.includes('8') ? QUICK_QUESTIONS_LGS : QUICK_QUESTIONS_DEFAULT;
  const showQuickPrompts = messages.length <= 1 && !isSending;

  return (
    <div className="print:hidden">
      {/* Floating Robi Launcher Button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => onOpenChange(true)}
          aria-label="Robi Yapay Zeka Botunu Aç"
          className="rounded-full fixed bottom-[82px] right-3 lg:bottom-6 lg:right-6 z-30 group flex items-center justify-center gap-2 p-1.5 sm:pl-2 sm:pr-5 sm:py-1.5 bg-[#0D84FF] hover:bg-[#006EE6] text-white shadow-xl transition-all cursor-pointer border border-[#005ECA]"
        >
          <span className="w-10 h-10 rounded-full bg-white flex items-center justify-center overflow-hidden shrink-0 shadow-sm">
            <RobiMascotIcon className="w-8 h-8 group-hover:scale-105 transition-transform" />
          </span>
          <span className="hidden sm:inline text-xs sm:text-sm font-bold whitespace-nowrap pr-0.5">
            Robi&apos;ye Sor
          </span>
        </button>
      )}

      {/* Open Robi Chat Panel */}
      {isOpen && (
        <section
          role="dialog"
          aria-label="Robi Yapay Zeka Asistanı"
          className="fixed inset-x-2.5 bottom-20 lg:inset-x-auto lg:bottom-6 lg:right-6 z-50 w-auto lg:w-[400px] h-[min(74dvh,580px)] lg:h-[min(78vh,590px)] rounded-[32px] ultra-solid-panel border shadow-2xl flex flex-col overflow-hidden text-slate-900 dark:text-white"
        >
          {/* Header */}
          <div className="bg-[#0D84FF] text-white px-4 py-3.5 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center shrink-0 overflow-hidden shadow-sm">
                <RobiMascotIcon className="w-8 h-8" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-extrabold text-white leading-tight truncate">
                  Robi
                </h2>
                <p className="text-[11px] text-sky-100 truncate font-medium">
                  Yapay Zeka Asistanı · {activeGrade}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {onNavigateToRobiPage && (
                <button
                  type="button"
                  onClick={onNavigateToRobiPage}
                  title="Tam Ekran Robi & Robi Live'a Git"
                  aria-label="Tam Ekran Robi Sayfası"
                  className="w-8 h-8 rounded-full bg-[#005ECA] hover:bg-[#004EB3] flex items-center justify-center text-white transition-colors cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={handleResetChat}
                title="Yeni sohbet başlat"
                aria-label="Sohbeti temizle"
                className="w-8 h-8 rounded-full bg-[#005ECA] hover:bg-[#004EB3] flex items-center justify-center text-white transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                title="Kapat (Esc)"
                aria-label="Robi sohbetini kapat"
                className="w-8 h-8 rounded-full bg-[#005ECA] hover:bg-[#004EB3] flex items-center justify-center text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages Stream */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-white/25 dark:bg-slate-900/30">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex items-end gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <div className="w-8 h-8 rounded-full soft-glass-card flex items-center justify-center shrink-0 overflow-hidden mb-0.5 shadow-sm">
                      <RobiMascotIcon className="w-6 h-6" />
                    </div>
                  )}

                  <div
                    className={`max-w-[82%] px-4 py-2.5 ${
                      isUser
                        ? 'bg-[#0D84FF] text-white rounded-3xl rounded-br-md text-[13px] font-medium leading-relaxed shadow-md'
                        : msg.isError
                        ? 'bg-rose-100 dark:bg-[#3A1624] border border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-300 rounded-3xl rounded-bl-md font-medium'
                        : 'soft-glass-card text-slate-800 dark:text-slate-100 rounded-3xl rounded-bl-md'
                    }`}
                  >
                    {isUser ? (
                      <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                    ) : msg.isError ? (
                      <div className="flex items-start gap-2 text-xs">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                        <span>{msg.text}</span>
                      </div>
                    ) : (
                      <FormattedRobiText text={msg.text} />
                    )}
                  </div>
                </div>
              );
            })}

            {showQuickPrompts && (
              <div className="pt-1 space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5 pl-1">
                  <MessageCircleQuestion className="w-3.5 h-3.5 text-[#0D84FF]" />
                  <span>Hızlı sorular:</span>
                </span>
                <div className="flex flex-col gap-2">
                  {quickQuestions.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendMessage(q)}
                      className="text-left text-xs px-4 py-2.5 rounded-3xl soft-glass-sub hover:border-[#0D84FF] hover:bg-slate-200 dark:hover:bg-[#26354E] text-slate-700 dark:text-slate-200 font-semibold transition-colors cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {isSending && (
              <div className="flex items-end gap-2 justify-start">
                <div className="w-8 h-8 rounded-full soft-glass-card flex items-center justify-center shrink-0 overflow-hidden">
                  <RobiMascotIcon className="w-6 h-6 robi-float" />
                </div>
                <div className="px-4 py-2.5 rounded-3xl rounded-bl-md soft-glass-card text-xs text-slate-500 dark:text-slate-300 font-semibold">
                  Robi düşünüyor...
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Message Input Form */}
          <form
            onSubmit={handleSubmit}
            className="p-3 border-t hyper-glass flex items-center gap-2 shrink-0"
          >
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Robi'ye bir ders veya konu sor..."
              disabled={isSending}
              className="flex-1 px-4 py-2.5 rounded-full soft-glass-sub focus:border-[#0D84FF] text-xs sm:text-[13px] font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none transition-colors"
            />
            <button
              type="submit"
              disabled={!inputValue.trim() || isSending}
              aria-label="Gönder"
              className="rounded-full w-10 h-10 bg-[#0D84FF] hover:bg-[#006EE6] disabled:bg-slate-200 dark:disabled:bg-[#1D2A42] text-white disabled:text-slate-400 flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:cursor-not-allowed shadow-md"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}
    </div>
  );
};
