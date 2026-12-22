import React, { useState } from 'react';
import { AlertCircle, AtSign, KeyRound, Mail, School, UserPlus, X } from 'lucide-react';
import { isValidUsername, normalizeUsername } from '../utils/robiAvatar';
import { maskEmail } from '../utils/maskSensitive';

export interface CreateMemberPayload {
  name: string;
  username?: string;
  email: string;
  password: string;
  role: 'student' | 'teacher' | 'admin';
  grade: string;
  section: string;
  school: string;
  branch?: string;
  subscriptionTier: 'free' | 'plus' | 'pro';
  emailVerified: boolean;
}

interface AddMemberModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateMember: (payload: CreateMemberPayload) => Promise<{ ok: boolean; error?: string }>;
}

const GRADES = ['5. Sınıf', '6. Sınıf', '7. Sınıf', '8. Sınıf (LGS)', 'Tüm Sınıflar'];
const SECTIONS = ['A Şubesi', 'B Şubesi', 'C Şubesi', 'D Şubesi', 'E Şubesi', 'Tüm Şubeler'];

export const AddMemberModal: React.FC<AddMemberModalProps> = ({
  isOpen,
  onClose,
  onCreateMember,
}) => {
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'student' | 'teacher' | 'admin'>('student');
  const [subscriptionTier, setSubscriptionTier] = useState<'free' | 'plus' | 'pro'>('free');
  const [grade, setGrade] = useState('8. Sınıf (LGS)');
  const [section, setSection] = useState('A Şubesi');
  const [school, setSchool] = useState('');
  const [branch, setBranch] = useState('');
  const [emailVerified, setEmailVerified] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    if (name.trim().length < 2) {
      setError('Üye adı en az 2 karakter olmalıdır.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Geçerli bir e-posta adresi giriniz.');
      return;
    }
    if (password.length < 6) {
      setError('Şifre en az 6 karakter olmalıdır.');
      return;
    }

    const normalizedUsername = normalizeUsername(username);
    if (username.trim() && !isValidUsername(normalizedUsername)) {
      setError('Kullanıcı adı 3-24 karakter olmalı ve sadece harf, rakam, . veya _ içermelidir.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await onCreateMember({
        name: name.trim(),
        ...(normalizedUsername ? { username: normalizedUsername } : {}),
        email: email.trim().toLowerCase(),
        password,
        role,
        grade: role === 'teacher' && grade === '8. Sınıf (LGS)' ? 'Tüm Sınıflar' : grade,
        section: role === 'teacher' ? 'Tüm Şubeler' : section,
        school: school.trim(),
        branch: role === 'teacher' ? branch.trim() || 'Genel' : undefined,
        subscriptionTier: role === 'admin' ? 'pro' : subscriptionTier,
        emailVerified,
      });

      if (result.ok) {
        setName('');
        setUsername('');
        setEmail('');
        setPassword('');
        setSchool('');
        setBranch('');
        setRole('student');
        setSubscriptionTier('free');
        setEmailVerified(true);
        onClose();
      } else {
        setError(result.error || 'Üye oluşturulamadı.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070B14]/70 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg ultra-solid-panel rounded-[28px] border shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-200/80 dark:border-[#26354E] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#0D84FF] text-white flex items-center justify-center shrink-0">
              <UserPlus className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white truncate">
                Yeni Üye Ekle
              </h3>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                Eklenen üye anında canlı listeye ve veritabanına düşer.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Kapat"
            className="p-2 rounded-full soft-glass-sub text-slate-500 hover:text-slate-800 dark:text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {error && (
            <div className="p-3 rounded-2xl bg-rose-100 dark:bg-[#3A1624] border border-rose-300 dark:border-rose-700 text-xs font-bold text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Ad Soyad *
              </label>
              <input
                type="text"
                required
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Örn: Zeynep Kaya"
                className="w-full px-3.5 py-2.5 text-sm font-medium soft-glass-sub rounded-2xl text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-[#0D84FF] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Kullanıcı Adı (Opsiyonel)
              </label>
              <div className="relative">
                <AtSign className="w-4 h-4 text-[#0D84FF] absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(normalizeUsername(e.target.value))}
                  placeholder="zeynep.kaya"
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm font-semibold soft-glass-sub rounded-2xl text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-[#0D84FF] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              E-posta Adresi *
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ornek@okulgo.com"
                className="w-full pl-10 pr-3.5 py-2.5 text-sm font-medium soft-glass-sub rounded-2xl text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-[#0D84FF] focus:outline-none masked-email-input"
              />
            </div>
            {email.includes('@') && (
              <p className="mt-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Gizli görünüm: <span className="text-[#0D84FF] dark:text-sky-400">{maskEmail(email)}</span>
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              Giriş Şifresi (En az 6 karakter) *
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-[#0D84FF] absolute left-3.5 top-3" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-3.5 py-2.5 text-sm font-medium soft-glass-sub rounded-2xl text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-[#0D84FF] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Kullanıcı Rolü
              </label>
              <select
                value={role}
                onChange={(e) => {
                  const nextRole = e.target.value as 'student' | 'teacher' | 'admin';
                  setRole(nextRole);
                  if (nextRole === 'teacher') {
                    setGrade('Tüm Sınıflar');
                  } else if (grade === 'Tüm Sınıflar') {
                    setGrade('8. Sınıf (LGS)');
                  }
                }}
                className="w-full px-3.5 py-2.5 text-sm font-semibold soft-glass-sub rounded-2xl text-slate-900 dark:text-white focus:border-[#0D84FF] focus:outline-none cursor-pointer"
              >
                <option value="student">Öğrenci</option>
                <option value="teacher">Öğretmen (Pro Yetkili)</option>
                <option value="admin">Super okulGO (Yönetici)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Abonelik Paketi
              </label>
              <select
                value={role === 'admin' ? 'pro' : subscriptionTier}
                disabled={role === 'admin'}
                onChange={(e) => setSubscriptionTier(e.target.value as 'free' | 'plus' | 'pro')}
                className="w-full px-3.5 py-2.5 text-sm font-semibold soft-glass-sub rounded-2xl text-slate-900 dark:text-white focus:border-[#0D84FF] focus:outline-none cursor-pointer disabled:opacity-60"
              >
                <option value="free">Standart (Free)</option>
                <option value="plus">okulGO Plus</option>
                <option value="pro">okulGO Pro (Sonsuz)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Sınıf Seviyesi
              </label>
              <select
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-semibold soft-glass-sub rounded-2xl text-slate-900 dark:text-white focus:border-[#0D84FF] focus:outline-none cursor-pointer"
              >
                {GRADES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            {role === 'teacher' ? (
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Branş
                </label>
                <input
                  type="text"
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  placeholder="Örn: Matematik"
                  className="w-full px-3.5 py-2.5 text-sm font-medium soft-glass-sub rounded-2xl text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-[#0D84FF] focus:outline-none"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Şube
                </label>
                <select
                  value={section}
                  onChange={(e) => setSection(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm font-semibold soft-glass-sub rounded-2xl text-slate-900 dark:text-white focus:border-[#0D84FF] focus:outline-none cursor-pointer"
                >
                  {SECTIONS.map((sec) => (
                    <option key={sec} value={sec}>
                      {sec}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              Okul (Opsiyonel)
            </label>
            <div className="relative">
              <School className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={school}
                onChange={(e) => setSchool(e.target.value)}
                placeholder="Örn: Atatürk Ortaokulu"
                className="w-full pl-10 pr-3.5 py-2.5 text-sm font-medium soft-glass-sub rounded-2xl text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-[#0D84FF] focus:outline-none"
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 pt-1 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={emailVerified}
              onChange={(e) => setEmailVerified(e.target.checked)}
              className="w-4 h-4 accent-[#0D84FF] rounded"
            />
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              E-posta adresini doğrudan onaylı (doğrulanmış) olarak işaretle
            </span>
          </label>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200/80 dark:border-[#26354E]">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2.5 rounded-full soft-glass-sub text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] disabled:bg-slate-400 dark:disabled:bg-slate-700 text-white text-xs font-bold cursor-pointer shadow-md inline-flex items-center gap-2"
            >
              <UserPlus className="w-4 h-4" />
              <span>{submitting ? 'Ekleniyor...' : 'Üyeyi Oluştur'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
