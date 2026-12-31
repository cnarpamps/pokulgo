import React, { useEffect, useMemo, useState } from 'react';
import {
  Layers,
  RotateCw,
  Check,
  Repeat,
  Plus,
  Sparkles,
  Trash2,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import { FlashcardItem, User } from '../types';
import {
  BUILTIN_FLASHCARDS,
  FlashcardStatus,
  loadCustomFlashcards,
  loadFlashcardStatuses,
  saveCustomFlashcards,
  saveFlashcardStatuses,
} from '../data/flashcardsData';
import { MaarifGradeKey, normalizeGradeKey } from '../data/maarifGamesRegistry';

interface FlashcardsPanelProps {
  user: User | null;
  onStreakTouch?: () => void;
}

const GRADE_LIST: MaarifGradeKey[] = ['5. Sınıf', '6. Sınıf', '7. Sınıf', '8. Sınıf (LGS)'];

export const FlashcardsPanel: React.FC<FlashcardsPanelProps> = ({ user, onStreakTouch }) => {
  const initialGrade = normalizeGradeKey(user?.grade || '7. Sınıf');
  const [selectedGrade, setSelectedGrade] = useState<MaarifGradeKey>(initialGrade);
  const [selectedSubject, setSelectedSubject] = useState<string>('Tümü');
  const [reviewOnly, setReviewOnly] = useState<boolean>(false);

  const [customCards, setCustomCards] = useState<FlashcardItem[]>(() =>
    loadCustomFlashcards(user?.id)
  );
  const [statusMap, setStatusMap] = useState<Record<string, FlashcardStatus>>(() =>
    loadFlashcardStatuses(user?.id)
  );

  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  // Add custom card drawer state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newSubject, setNewSubject] = useState('İngilizce');
  const [newTopic, setNewTopic] = useState('');
  const [newFront, setNewFront] = useState('');
  const [newBack, setNewBack] = useState('');
  const [newExample, setNewExample] = useState('');

  useEffect(() => {
    setSelectedGrade(normalizeGradeKey(user?.grade || '7. Sınıf'));
    setCustomCards(loadCustomFlashcards(user?.id));
    setStatusMap(loadFlashcardStatuses(user?.id));
  }, [user?.id, user?.grade]);

  const allGradeCards = useMemo(() => {
    const merged = [...customCards, ...BUILTIN_FLASHCARDS];
    return merged.filter((c) => normalizeGradeKey(c.grade) === selectedGrade);
  }, [customCards, selectedGrade]);

  const distinctSubjects = useMemo(() => {
    const set: string[] = [];
    allGradeCards.forEach((c) => {
      if (!set.includes(c.subject)) set.push(c.subject);
    });
    return set;
  }, [allGradeCards]);

  const deck = useMemo(() => {
    return allGradeCards.filter((c) => {
      if (selectedSubject !== 'Tümü' && c.subject !== selectedSubject) return false;
      if (reviewOnly && statusMap[c.id] === 'known') return false;
      return true;
    });
  }, [allGradeCards, selectedSubject, reviewOnly, statusMap]);

  useEffect(() => {
    setCardIndex(0);
    setIsFlipped(false);
  }, [selectedGrade, selectedSubject, reviewOnly]);

  const safeIndex = deck.length > 0 ? Math.min(cardIndex, deck.length - 1) : 0;
  const activeCard = deck[safeIndex] || null;

  const knownCount = allGradeCards.filter((c) => statusMap[c.id] === 'known').length;
  const reviewCount = allGradeCards.filter((c) => statusMap[c.id] === 'review').length;

  const markCard = (status: FlashcardStatus) => {
    if (!activeCard) return;
    const nextMap: Record<string, FlashcardStatus> = {
      ...statusMap,
      [activeCard.id]: status,
    };
    setStatusMap(nextMap);
    saveFlashcardStatuses(user?.id, nextMap);
    onStreakTouch?.();

    setIsFlipped(false);
    if (deck.length > 1) {
      setCardIndex((prev) => (prev + 1 >= deck.length ? 0 : prev + 1));
    }
  };

  const handleAddCustomCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFront.trim() || !newBack.trim()) return;
    const item: FlashcardItem = {
      id: 'fc_custom_' + Date.now(),
      grade: selectedGrade,
      subject: newSubject,
      topic: newTopic.trim() || 'Kişisel Kart',
      front: newFront.trim(),
      back: newBack.trim(),
      example: newExample.trim() || undefined,
      isCustom: true,
    };
    const next = [item, ...customCards];
    setCustomCards(next);
    saveCustomFlashcards(user?.id, next);
    setNewFront('');
    setNewBack('');
    setNewTopic('');
    setNewExample('');
    setShowAddForm(false);
    setSelectedSubject('Tümü');
    setCardIndex(0);
    setIsFlipped(false);
  };

  const handleDeleteCustomCard = (id: string) => {
    const next = customCards.filter((c) => c.id !== id);
    setCustomCards(next);
    saveCustomFlashcards(user?.id, next);
    setIsFlipped(false);
  };

  const handleResetDeckProgress = () => {
    const next = { ...statusMap };
    allGradeCards.forEach((c) => {
      delete next[c.id];
    });
    setStatusMap(next);
    saveFlashcardStatuses(user?.id, next);
    setReviewOnly(false);
    setCardIndex(0);
    setIsFlipped(false);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="soft-glass-card rounded-[30px] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-sky-50 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] text-xs font-bold text-[#0D84FF] dark:text-sky-300">
            <Layers className="w-4 h-4" />
            <span>{selectedGrade} · Çevirmeli Bilgi Kartları (Flashcard)</span>
          </div>
          <h1 className="hyper-title text-2xl sm:text-4xl font-bold text-[#0D1B2A] dark:text-white">
            Hızlı Tekrar Kartları
          </h1>
          <p className="text-xs sm:text-sm font-medium text-[#445369] dark:text-[#B4C8E6] leading-relaxed">
            İngilizce kelimeler, Fen kavramları ve İnkılap/Sosyal tarihlerini kartı çevirerek ezberle. Bildiklerini işaretle, zorlandıklarını &ldquo;Tekrar Et&rdquo; kuyruğuna al!
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="px-5 py-3 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] shadow-none text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Kendi Kartını Ekle</span>
          </button>
        </div>
      </div>

      {/* Stats + Filters */}
      <div className="soft-glass-card rounded-[28px] p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {GRADE_LIST.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => {
                  setSelectedGrade(g);
                  setSelectedSubject('Tümü');
                }}
                className={`px-4 py-2 rounded-full text-xs font-bold cursor-pointer transition-all whitespace-nowrap shrink-0 ${
                  selectedGrade === g
                    ? 'bg-[#0B57D0] text-white shadow-sm'
                    : 'soft-glass-sub text-[#283B54] dark:text-[#E2EBFA] hover:border-[#0D84FF]'
                }`}
              >
                {g.replace(' (LGS)', ' LGS')}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
            <span className="px-3.5 py-1.5 rounded-full bg-emerald-50 dark:bg-[#133227] border border-emerald-200 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 font-bold">
              Biliyorum: {knownCount}
            </span>
            <span className="px-3.5 py-1.5 rounded-full bg-orange-50 dark:bg-[#2E1E12] border border-orange-200 dark:border-orange-700 text-orange-600 dark:text-orange-300 font-bold">
              Tekrar Et: {reviewCount}
            </span>
            <button
              type="button"
              onClick={() => setReviewOnly((v) => !v)}
              className={`px-4 py-1.5 rounded-full font-bold cursor-pointer border transition-all ${
                reviewOnly
                  ? 'bg-orange-500 text-white border-orange-500 shadow-sm'
                  : 'soft-glass-sub text-[#283B54] dark:text-[#E2EBFA] hover:border-orange-500'
              }`}
            >
              {reviewOnly ? 'Tüm Kartları Göster' : 'Sadece Bilmediklerim'}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pt-2.5 border-t border-[#C4D1E6] dark:border-[#26354E]">
          <button
            type="button"
            onClick={() => setSelectedSubject('Tümü')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap cursor-pointer border transition-colors ${
              selectedSubject === 'Tümü'
                ? 'bg-sky-50 dark:bg-[#1D2A42] border-[#0D84FF] text-[#0D84FF] dark:text-sky-300'
                : 'border-transparent text-[#445369] dark:text-[#B4C8E6] hover:bg-[#DCE7FA] dark:hover:bg-[#1D2A42]'
            }`}
          >
            Tümü ({allGradeCards.length})
          </button>
          {distinctSubjects.map((subj) => (
            <button
              key={subj}
              type="button"
              onClick={() => setSelectedSubject(subj)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap cursor-pointer border transition-colors ${
                selectedSubject === subj
                  ? 'bg-sky-50 dark:bg-[#1D2A42] border-[#0D84FF] text-[#0D84FF] dark:text-sky-300'
                  : 'border-transparent text-[#445369] dark:text-[#B4C8E6] hover:bg-[#DCE7FA] dark:hover:bg-[#1D2A42]'
              }`}
            >
              {subj}
            </button>
          ))}
        </div>
      </div>

      {/* Custom Flashcard Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddCustomCard}
          className="rounded-[28px] bg-sky-50 dark:bg-[#151F32] border border-sky-200 dark:border-[#26354E] shadow-none p-5 sm:p-6 space-y-3.5"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#0D1B2A] dark:text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#0D84FF]" />
              <span>Yeni Bilgi Kartı Oluştur ({selectedGrade})</span>
            </h3>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-3 py-1 rounded-full soft-glass-sub text-xs font-bold text-[#445369] dark:text-[#B4C8E6] hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Kapat
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={newSubject}
              onChange={(e) => setNewSubject(e.target.value)}
              className="soft-glass-sub rounded-full px-4 py-2.5 text-xs font-bold text-[#0D1B2A] dark:text-white focus:border-[#0D84FF] focus:outline-none"
            >
              {['İngilizce', 'Fen Bilimleri', 'Sosyal Bilgiler', 'T.C. İnkılap Tarihi', 'Matematik', 'Türkçe', 'Din Kültürü ve A.B.'].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <input
              type="text"
              value={newTopic}
              onChange={(e) => setNewTopic(e.target.value)}
              placeholder="Konu / Ünite (ör. Unit 3 Vocabulary)"
              className="soft-glass-sub rounded-full px-4 py-2.5 text-xs font-medium text-[#0D1B2A] dark:text-white focus:border-[#0D84FF] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={newFront}
              onChange={(e) => setNewFront(e.target.value)}
              placeholder="Ön Yüz (Soru / İngilizce Kelime / Tarih)"
              className="soft-glass-sub rounded-full px-4 py-2.5 text-xs font-medium text-[#0D1B2A] dark:text-white focus:border-[#0D84FF] focus:outline-none"
            />
            <input
              type="text"
              required
              value={newBack}
              onChange={(e) => setNewBack(e.target.value)}
              placeholder="Arka Yüz (Türkçe Anlam / Cevap / Formül)"
              className="soft-glass-sub rounded-full px-4 py-2.5 text-xs font-medium text-[#0D1B2A] dark:text-white focus:border-[#0D84FF] focus:outline-none"
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={newExample}
              onChange={(e) => setNewExample(e.target.value)}
              placeholder="Örnek cümle veya ipucu (isteğe bağlı)"
              className="flex-1 soft-glass-sub rounded-full px-4 py-2.5 text-xs font-medium text-[#0D1B2A] dark:text-white focus:border-[#0D84FF] focus:outline-none"
            />
            <button
              type="submit"
              className="px-6 py-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] shadow-none text-white text-xs font-bold cursor-pointer shrink-0 transition-colors"
            >
              Kartı Kaydet
            </button>
          </div>
        </form>
      )}

      {/* Interactive Flip Card Stage */}
      {activeCard ? (
        <div className="space-y-5">
          <div className="flex items-center justify-between text-xs font-bold text-[#5A6D88] dark:text-[#9FB0CC]">
            <span className="tabular-nums">
              Kart {safeIndex + 1} / {deck.length}
            </span>
            <button
              type="button"
              onClick={handleResetDeckProgress}
              className="inline-flex items-center gap-1 hover:text-[#0D84FF] cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>İlerlemeyi Sıfırla</span>
            </button>
          </div>

          {/* Card Surface */}
          <button
            type="button"
            onClick={() => setIsFlipped((f) => !f)}
            aria-label="Kartı çevirmek için tıkla"
            className={`w-full min-h-[280px] sm:min-h-[320px] rounded-[32px] p-7 sm:p-10 text-center flex flex-col items-center justify-between gap-5 transition-all duration-200 cursor-pointer ${
              isFlipped
                ? 'bg-[#0D84FF] border border-sky-400 shadow-none text-white'
                : 'soft-glass-card hover:border-[#0D84FF] text-[#0D1B2A] dark:text-white'
            }`}
          >
            <div className="w-full flex items-center justify-between gap-2 text-xs">
              <span
                className={`px-3.5 py-1 rounded-full font-bold border ${
                  isFlipped
                    ? 'bg-[#006EE6] border-sky-300 text-white'
                    : 'bg-sky-50 dark:bg-[#1D2A42] border-sky-200 dark:border-[#2D4060] text-[#0D84FF] dark:text-sky-300'
                }`}
              >
                {activeCard.subject} · {activeCard.topic}
              </span>

              <span
                className={`inline-flex items-center gap-1 font-bold ${
                  isFlipped ? 'text-white' : 'text-[#5A6D88] dark:text-[#9FB0CC]'
                }`}
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>{isFlipped ? 'Arka Yüz (Cevap)' : 'Ön Yüz · Çevir'}</span>
              </span>
            </div>

            <div className="space-y-3 max-w-2xl my-auto">
              <div className="text-2xl sm:text-3xl font-bold leading-snug">
                {isFlipped ? activeCard.back : activeCard.front}
              </div>
              {isFlipped && activeCard.example && (
                <p className="text-xs sm:text-sm font-medium text-white bg-[#006EE6] border border-sky-300 rounded-3xl px-4 py-2.5 leading-relaxed">
                  {activeCard.example}
                </p>
              )}
              {!isFlipped && (
                <p className="text-xs font-bold text-[#5A6D88] dark:text-[#9FB0CC]">
                  Cevabı görmek için karta tıkla
                </p>
              )}
            </div>

            <div className="w-full flex items-center justify-between text-[11px] font-bold">
              <span className={isFlipped ? 'text-sky-100' : 'text-[#5A6D88] dark:text-[#9FB0CC]'}>
                {statusMap[activeCard.id] === 'known'
                  ? 'Durum: Biliyorum'
                  : statusMap[activeCard.id] === 'review'
                  ? 'Durum: Tekrar Edilecek'
                  : 'Durum: Yeni Kart'}
              </span>
              {activeCard.isCustom && (
                <span
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteCustomCard(activeCard.id);
                  }}
                  className="inline-flex items-center gap-1 text-rose-500 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Sil</span>
                </span>
              )}
            </div>
          </button>

          {/* Controls */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsFlipped(false);
                  setCardIndex((prev) => (prev - 1 < 0 ? deck.length - 1 : prev - 1));
                }}
                className="px-4 py-2.5 rounded-full soft-glass-sub hover:border-[#0D84FF] text-xs font-bold text-[#16263D] dark:text-white inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Önceki</span>
              </button>
              <button
                type="button"
                onClick={() => setIsFlipped((f) => !f)}
                className="px-4 py-2.5 rounded-full bg-sky-50 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] text-[#0D84FF] dark:text-sky-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <RotateCw className="w-4 h-4" />
                <span>Çevir</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsFlipped(false);
                  setCardIndex((prev) => (prev + 1 >= deck.length ? 0 : prev + 1));
                }}
                className="px-4 py-2.5 rounded-full soft-glass-sub hover:border-[#0D84FF] text-xs font-bold text-[#16263D] dark:text-white inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <span>Sonraki</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => markCard('review')}
                className="px-5 py-3 rounded-full bg-orange-500 hover:bg-orange-600 shadow-none text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap shrink-0"
              >
                <Repeat className="w-4 h-4" />
                <span>Tekrar Et</span>
              </button>
              <button
                type="button"
                onClick={() => markCard('known')}
                className="px-6 py-3 rounded-full bg-emerald-600 hover:bg-emerald-700 shadow-none text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap shrink-0"
              >
                <Check className="w-4 h-4" />
                <span>Biliyorum</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="soft-glass-card rounded-[30px] p-10 text-center space-y-4">
          <Check className="w-10 h-10 text-emerald-500 mx-auto" />
          <h3 className="text-xl font-bold text-[#0D1B2A] dark:text-white">
            Bu Destede Tekrar Edilecek Kart Kalmadı!
          </h3>
          <p className="text-xs font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
            Tüm kartları &ldquo;Biliyorum&rdquo; olarak işaretledin. İstersen tüm kartları yeniden görebilir veya kendi kartını ekleyebilirsin.
          </p>
          <button
            type="button"
            onClick={() => setReviewOnly(false)}
            className="px-6 py-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] shadow-none text-white text-xs font-bold cursor-pointer transition-colors"
          >
            Tüm Kartları Göster
          </button>
        </div>
      )}
    </div>
  );
};
