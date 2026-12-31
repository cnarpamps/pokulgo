import React, { useState, useEffect } from 'react';
import { BookOpen, CheckCircle2, GraduationCap, Gamepad2, Lock, Sparkles } from 'lucide-react';
import { MEB_GRADES_DATA, User } from '../types';
import { findTopicGames, MaarifGradeKey, normalizeGradeKey } from '../data/maarifGamesRegistry';
import { Grade7InteractiveStudio } from './Grade7InteractiveStudio';
import { Grade7StudioSubject } from '../data/grade7MaarifCurriculum';

interface MebCurriculumGuideProps {
  user: User | null;
  onPlayTopicGame?: (gameId: string) => void;
  onOpenAuth?: () => void;
  onChangeGrade?: (grade: MaarifGradeKey) => Promise<boolean> | void;
  changingGrade?: boolean;
}

export const MebCurriculumGuide: React.FC<MebCurriculumGuideProps> = ({
  user,
  onPlayTopicGame,
  onOpenAuth,
  onChangeGrade,
  changingGrade = false,
}) => {
  const userGradeKey = user ? normalizeGradeKey(user.grade) : null;
  const [selectedGrade, setSelectedGrade] = useState<string>(userGradeKey || '7. Sınıf');
  const [studioSubject, setStudioSubject] = useState<Grade7StudioSubject>('Fen Bilimleri');

  useEffect(() => {
    if (userGradeKey) {
      setSelectedGrade(userGradeKey);
    }
  }, [userGradeKey]);

  const gradeData = MEB_GRADES_DATA[selectedGrade] || MEB_GRADES_DATA['7. Sınıf'];
  const canPlaySelectedGrade = Boolean(user && userGradeKey === selectedGrade && onPlayTopicGame);

  const handleOpenStudioSubject = (subjectName: string) => {
    setStudioSubject(subjectName as Grade7StudioSubject);
    if (typeof document !== 'undefined') {
      document.getElementById('grade7-interactive-studio')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div className="rounded-[30px] soft-glass-card p-5 sm:p-6 space-y-2">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full soft-glass-sub text-xs font-bold text-[#0D84FF] dark:text-sky-400 uppercase tracking-wider">
          <BookOpen className="w-4 h-4" />
          <span>Türkiye Yüzyılı Maarif Modeli (TYMM)</span>
        </div>
        <h1 className="hyper-title text-2xl sm:text-4xl font-extrabold text-[#0D1B2A] dark:text-white">
          Maarif Modeli Müfredat Konuları (5–8. Sınıf)
        </h1>
        <p className="text-xs sm:text-sm text-[#445369] dark:text-[#B4C8E6] max-w-2xl font-medium">
          Millî Eğitim Bakanlığı Türkiye Yüzyılı Maarif Modeli güncel tema, öğrenme alanı ve ünite yapısına göre hazırlanmış ders rehberi.
        </p>
      </div>

      {/* Grade Selector Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 soft-glass-card rounded-full overflow-x-auto w-fit max-w-full">
          {['5. Sınıf', '6. Sınıf', '7. Sınıf', '8. Sınıf (LGS)'].map((g) => (
            <button
              type="button"
              key={g}
              onClick={() => setSelectedGrade(g)}
              className={`px-4 py-2 text-xs font-semibold rounded-full transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                selectedGrade === g
                  ? 'bg-[#0D84FF] text-white shadow-none'
                  : 'text-[#283B54] dark:text-[#E2EBFA] hover:bg-[#D0DFF7] dark:hover:bg-[#26354E]'
              }`}
            >
              {g}
            </button>
          ))}
        </div>

        {!user ? (
          <button
            type="button"
            onClick={onOpenAuth}
            className="px-4 py-2 rounded-full soft-glass-sub text-xs font-semibold text-[#0D84FF] dark:text-sky-400 inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#D0DFF7] dark:hover:bg-[#26354E] transition-colors"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Konu oyunlarını sınıfına özel açmak için giriş yap</span>
          </button>
        ) : canPlaySelectedGrade ? (
          <span className="text-xs font-semibold text-white bg-emerald-600 px-4 py-2 rounded-full shadow-none inline-flex items-center gap-1.5">
            <Gamepad2 className="w-4 h-4" />
            <span>{selectedGrade} hesabına özel tüm konu oyunları aktif!</span>
          </span>
        ) : (
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#445369] dark:text-[#B4C8E6]">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" />
              <span>Oyunlar yalnızca kayıtlı olduğun {userGradeKey} için açıktır.</span>
            </span>
            {onChangeGrade && (
              <button
                type="button"
                disabled={changingGrade}
                onClick={() => onChangeGrade(normalizeGradeKey(selectedGrade))}
                className="rounded-full px-4 py-2 bg-[#0D84FF] hover:bg-[#006EE6] shadow-none text-white text-xs font-semibold cursor-pointer disabled:bg-slate-400 dark:disabled:bg-slate-700 disabled:text-slate-100 transition-all"
              >
                {changingGrade ? 'Güncelleniyor...' : `Sınıfımı ${selectedGrade} Yap`}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Subject Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {gradeData.subjects.map((subj) => (
          <div
            key={subj.name}
            className="soft-glass-card p-5 rounded-[28px] space-y-3.5 hover:border-[#0D84FF] transition-colors"
          >
            <div className="flex items-center justify-between border-b border-[#C4D1E6] dark:border-[#26354E] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl soft-glass-sub text-[#0D84FF] dark:text-sky-400 flex items-center justify-center">
                  <BookOpen className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-[#0D1B2A] dark:text-white">
                  {subj.name}
                </h3>
              </div>
              <span className="text-[11px] font-semibold text-[#5A6D88] dark:text-[#9FB0CC] uppercase">
                {selectedGrade}
              </span>
            </div>

            <div>
              <span className="text-[11px] font-semibold text-[#5A6D88] dark:text-[#9FB0CC] uppercase tracking-wider block mb-2.5">
                Maarif Modeli Temaları ve Üniteleri:
              </span>
              <ul className="space-y-2">
                {subj.keyTopics.map((topic, idx) => {
                  const matchedGames = canPlaySelectedGrade
                    ? findTopicGames(selectedGrade, subj.name, topic)
                    : [];

                  return (
                    <li
                      key={idx}
                      className="text-xs font-medium text-[#283B54] dark:text-[#B4C8E6] flex items-start justify-between gap-2 leading-snug"
                    >
                      <div className="flex items-start gap-2 min-w-0">
                        <CheckCircle2 className="w-4 h-4 text-[#0D84FF] shrink-0 mt-0.5" />
                        <span>{topic}</span>
                      </div>
                      {matchedGames.length > 0 && onPlayTopicGame && (
                        <div className="flex items-center gap-1 shrink-0">
                          {matchedGames.map((g, gIdx) => (
                            <button
                              key={g.id}
                              type="button"
                              onClick={() => onPlayTopicGame(g.id)}
                              title={`${g.gameTitle} (${g.mechanicLabel})`}
                              className="px-2.5 py-0.5 rounded-full soft-glass-sub hover:bg-[#0D84FF] text-[#0D84FF] dark:text-sky-400 hover:text-white text-[10.5px] font-bold inline-flex items-center gap-0.5 transition-colors cursor-pointer"
                            >
                              <Gamepad2 className="w-3 h-3" />
                              <span>{gIdx + 1}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>

            {selectedGrade === '7. Sınıf' && (
              <div className="pt-2 border-t border-[#C4D1E6] dark:border-[#26354E]">
                <button
                  type="button"
                  onClick={() => handleOpenStudioSubject(subj.name)}
                  className="w-full py-2 px-3 rounded-full soft-glass-sub hover:bg-[#0D84FF] text-[#0D84FF] dark:text-sky-400 hover:text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Etkileşimli Atölyeyi Aç</span>
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* 7. Sınıf Interactive Pedagogical Studio */}
      {selectedGrade === '7. Sınıf' && (
        <Grade7InteractiveStudio
          activeSubject={studioSubject}
          onSubjectChange={setStudioSubject}
        />
      )}

      {/* Special Note */}
      <div className="bg-amber-50 dark:bg-[#2B2010] text-[#16263D] dark:text-[#E2EBFA] rounded-[28px] p-5 border border-amber-200 dark:border-amber-700 space-y-1.5 shadow-sm">
        <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400">
          <GraduationCap className="w-5 h-5" />
          <h3 className="text-sm sm:text-base font-bold text-[#0D1B2A] dark:text-white">
            {selectedGrade.includes('8')
              ? '8. Sınıf LGS & Maarif Dönüşüm Rehberi'
              : `${selectedGrade} Maarif Modeli Çalışma Notu`}
          </h3>
        </div>
        <p className="text-xs sm:text-sm text-[#445369] dark:text-[#B4C8E6] leading-relaxed font-normal">
          {selectedGrade.includes('8')
            ? 'LGS sınavında Matematik ve Fen Bilimleri katsayısı yüksek derslerdir. Günlük paragraf ve yeni nesil soru çözümünün ardından yapılamayan soruların analiz defterine işlenmesi başarıyı doğrudan artırır.'
            : 'Türkiye Yüzyılı Maarif Modeli kapsamında dersler ezber yerine beceri, tema ve öğrenme çıktısı odaklı işlenir. Okulda işlenen temayı aynı gün kısa bir tekrar ve konu oyunuyla pekiştirmek kalıcı öğrenme sağlar.'}
        </p>
      </div>
    </div>
  );
};
