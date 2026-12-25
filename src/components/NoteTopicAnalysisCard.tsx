import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  Target,
  X,
  Plus,
  BookOpen,
  HelpCircle,
} from 'lucide-react';
import { RobiMascotIcon } from './RobiMascotIcon';
import { NoteTopicAnalysisResult } from '../services/geminiClient';

interface NoteTopicAnalysisCardProps {
  noteId: string;
  analysis: NoteTopicAnalysisResult;
  onClose: () => void;
  onAddStudyPlanToChecklist: (items: string[]) => void;
}

export const NoteTopicAnalysisCard: React.FC<NoteTopicAnalysisCardProps> = ({
  noteId,
  analysis,
  onClose,
  onAddStudyPlanToChecklist,
}) => {
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});

  // Reset quiz selections when switching notes or re-running analysis
  useEffect(() => {
    setSelectedAnswers({});
  }, [noteId, analysis.generatedAt]);

  const scoreTone =
    analysis.masteryScore >= 85
      ? {
          bar: 'bg-emerald-500',
          badge: 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
        }
      : analysis.masteryScore >= 68
      ? {
          bar: 'bg-[#0D84FF]',
          badge: 'bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-300 border-sky-200 dark:border-[#2D4060]',
        }
      : analysis.masteryScore >= 45
      ? {
          bar: 'bg-amber-500',
          badge: 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
        }
      : {
          bar: 'bg-rose-500',
          badge: 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800',
        };

  const answeredCount = Object.keys(selectedAnswers).length;
  const correctCount = analysis.quickQuiz.reduce((sum, q, idx) => {
    return sum + (selectedAnswers[idx] === q.correctIndex ? 1 : 0);
  }, 0);

  return (
    <div className="rounded-[26px] border border-sky-200/90 dark:border-[#2D4060] bg-gradient-to-br from-sky-50/90 via-white/80 to-indigo-50/80 dark:from-[#152238] dark:via-[#111C2E] dark:to-[#1B1E38] p-5 space-y-5 shadow-sm">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-sky-200/70 dark:border-[#2D4060] pb-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-white dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] flex items-center justify-center shrink-0 shadow-sm">
            <RobiMascotIcon className="w-8 h-9" />
          </div>
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#0D84FF] dark:text-sky-300 uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                Robi AI Konu Analizi
              </span>
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${scoreTone.badge}`}>
                {analysis.masteryLevel} · %{analysis.masteryScore}
              </span>
            </div>
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
              {analysis.detectedSubject} — {analysis.detectedTopic}
            </h3>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {analysis.gradeAlignment}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          title="Analizi Kapat"
          className="p-1.5 rounded-full text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-white/70 dark:hover:bg-white/10 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Mastery bar + overview */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 dark:text-slate-300">
          <span>Not Kapsayıcılık Puanı</span>
          <span className="tabular-nums">{analysis.masteryScore} / 100</span>
        </div>
        <div className="h-2.5 w-full rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${scoreTone.bar}`}
            style={{ width: `${analysis.masteryScore}%` }}
          />
        </div>
        {analysis.topicOverview && (
          <p className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 leading-relaxed pt-1">
            {analysis.topicOverview}
          </p>
        )}
      </div>

      {/* Key Points */}
      {analysis.keyPoints.length > 0 && (
        <div className="space-y-2.5">
          <h4 className="text-xs font-extrabold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5 text-[#0D84FF]" />
            Kritik Öğrenme Noktaları
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {analysis.keyPoints.map((kp, idx) => (
              <div key={`${kp.heading}-${idx}`} className="p-3.5 rounded-2xl soft-glass-sub space-y-1">
                <div className="text-xs font-bold text-[#0D84FF] dark:text-sky-300">
                  {kp.heading}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 font-medium leading-snug">
                  {kp.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Gaps & Exam Tips side-by-side */}
      {(analysis.missingGaps.length > 0 || analysis.examTips.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {analysis.missingGaps.length > 0 && (
            <div className="rounded-2xl p-4 bg-amber-50/90 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-800/60 space-y-2">
              <h4 className="text-xs font-extrabold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                Notta Eksik Kalanlar
              </h4>
              <ul className="space-y-1.5 text-xs font-medium text-amber-900 dark:text-amber-100 list-disc list-inside leading-snug">
                {analysis.missingGaps.map((gap, i) => (
                  <li key={i}>{gap}</li>
                ))}
              </ul>
            </div>
          )}

          {analysis.examTips.length > 0 && (
            <div className="rounded-2xl p-4 bg-indigo-50/90 dark:bg-indigo-950/25 border border-indigo-200/80 dark:border-indigo-800/60 space-y-2">
              <h4 className="text-xs font-extrabold text-indigo-800 dark:text-indigo-300 flex items-center gap-1.5">
                <Lightbulb className="w-3.5 h-3.5" />
                Yazılı & LGS Tuzakları
              </h4>
              <ul className="space-y-1.5 text-xs font-medium text-indigo-900 dark:text-indigo-100 list-disc list-inside leading-snug">
                {analysis.examTips.map((tip, i) => (
                  <li key={i}>{tip}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Interactive Mini Quiz */}
      {analysis.quickQuiz.length > 0 && (
        <div className="space-y-3 pt-2 border-t border-sky-200/70 dark:border-[#2D4060]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs font-extrabold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <HelpCircle className="w-3.5 h-3.5 text-[#0D84FF]" />
              Hızlı Pekiştirme Testi ({analysis.quickQuiz.length} Soru)
            </h4>
            {answeredCount > 0 && (
              <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                {correctCount}/{answeredCount} Doğru
              </span>
            )}
          </div>

          <div className="space-y-3">
            {analysis.quickQuiz.map((q, qIdx) => {
              const picked = selectedAnswers[qIdx];
              const isAnswered = picked !== undefined;
              return (
                <div key={qIdx} className="rounded-2xl soft-glass-sub p-4 space-y-2.5">
                  <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-snug">
                    {qIdx + 1}. {q.question}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt, oIdx) => {
                      const isCorrectOpt = oIdx === q.correctIndex;
                      const isPicked = picked === oIdx;
                      let btnClass =
                        'bg-white/75 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-[#0D84FF]';
                      if (isAnswered) {
                        if (isCorrectOpt) {
                          btnClass =
                            'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-800 dark:text-emerald-200';
                        } else if (isPicked && !isCorrectOpt) {
                          btnClass =
                            'bg-rose-50 dark:bg-rose-950/60 border-rose-500 text-rose-800 dark:text-rose-200';
                        } else {
                          btnClass =
                            'bg-white/40 dark:bg-slate-900/40 border-slate-200/60 dark:border-slate-800 text-slate-400';
                        }
                      }
                      return (
                        <button
                          key={oIdx}
                          type="button"
                          onClick={() =>
                            setSelectedAnswers((prev) => ({
                              ...prev,
                              [qIdx]: oIdx,
                            }))
                          }
                          className={`text-left px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors flex items-start gap-2 ${btnClass}`}
                        >
                          <span className="font-extrabold shrink-0">
                            {String.fromCharCode(65 + oIdx)})
                          </span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                  {isAnswered && q.explanation && (
                    <div className="pt-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 flex items-start gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{q.explanation}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Study Plan */}
      {analysis.studyPlan.length > 0 && (
        <div className="rounded-2xl soft-glass-sub p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 text-emerald-500" />
              Robi’nin Sonraki Adım Planı
            </h4>
            <button
              type="button"
              onClick={() => onAddStudyPlanToChecklist(analysis.studyPlan)}
              className="px-3 py-1 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Plus className="w-3 h-3" />
              Görevlere Ekle
            </button>
          </div>
          <ol className="space-y-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 list-decimal list-inside">
            {analysis.studyPlan.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
};
