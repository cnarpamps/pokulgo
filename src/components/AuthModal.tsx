import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Lock,
  Mail,
  User as UserIcon,
  GraduationCap,
  ShieldCheck,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  BookOpenCheck,
  Building2,
  MailCheck,
  Send,
  Sparkles,
  AtSign,
} from 'lucide-react';
import { User } from '../types';
import { getRememberedEmail, isDeviceRemembered, setAuthSession } from '../utils/authStorage';
import { notifyLocalUsersUpdated } from '../utils/liveUsersSync';
import { isValidUsername, normalizeUsername } from '../utils/robiAvatar';
import { maskEmail } from '../utils/maskSensitive';
import { HyperIconTile } from './HyperWidgets';
import { GoogleGLogo } from './GoogleGLogo';
import {
  signInWithGoogleAndSync,
  signInWithEmailFirebase,
  registerWithEmailFirebase,
  syncUserProfileToFirestore,
  mapFirebaseAuthError,
} from '../firebase';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: User, token: string) => void;
  initialRegisterRole?: 'student' | 'teacher';
  initialMode?: 'login' | 'register';
}

const TEACHER_BRANCHES = [
  'Matematik',
  'Fen Bilimleri',
  'Türkçe',
  'Sosyal Bilgiler',
  'T.C. İnkılap Tarihi',
  'İngilizce',
  'Din Kültürü ve A.B.',
  'Rehberlik',
  'Genel',
];

const STUDENT_GRADES = [
  { id: '5. Sınıf', label: '5. Sınıf' },
  { id: '6. Sınıf', label: '6. Sınıf' },
  { id: '7. Sınıf', label: '7. Sınıf' },
  { id: '8. Sınıf (LGS)', label: '8. Sınıf (LGS)' },
];

const SECTION_OPTIONS = [
  'A Şubesi',
  'B Şubesi',
  'C Şubesi',
  'D Şubesi',
  'E Şubesi',
  'F Şubesi',
  'G Şubesi',
  'H Şubesi',
];

const VALID_STUDENT_GRADE_IDS = new Set(STUDENT_GRADES.map((g) => g.id));
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function readStoredString(key: string, fallback: string): string {
  try {
    return localStorage.getItem(key) || fallback;
  } catch {
    return fallback;
  }
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onLoginSuccess,
  initialRegisterRole = 'student',
  initialMode,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>(() =>
    initialMode || (getRememberedEmail() ? 'login' : 'register')
  );
  const [registerRole, setRegisterRole] = useState<'student' | 'teacher'>(initialRegisterRole);
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState(() =>
    (initialMode || (getRememberedEmail() ? 'login' : 'register')) === 'login'
      ? getRememberedEmail()
      : ''
  );
  const [password, setPassword] = useState('');
  const [school, setSchool] = useState(() => readStoredString('okulgo_last_school', ''));
  const [grade, setGrade] = useState(() => {
    if (initialRegisterRole === 'teacher') return 'Tüm Sınıflar';
    const stored = readStoredString('okulgo_last_grade', '8. Sınıf (LGS)');
    return VALID_STUDENT_GRADE_IDS.has(stored) ? stored : '8. Sınıf (LGS)';
  });
  const [section, setSection] = useState(() => {
    if (initialRegisterRole === 'teacher') return 'Tüm Şubeler';
    const stored = readStoredString('okulgo_last_section', 'A Şubesi');
    return SECTION_OPTIONS.includes(stored) ? stored : 'A Şubesi';
  });
  const [branch, setBranch] = useState('Matematik');
  const [rememberMe, setRememberMe] = useState(() => isDeviceRemembered());
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [pendingVerify, setPendingVerify] = useState<{
    user: User;
    token: string;
    previewCode?: string;
    deliveryMode?: string;
  } | null>(null);
  const [verifyCodeInput, setVerifyCodeInput] = useState('');
  const [verifyBusy, setVerifyBusy] = useState(false);
  const isBusy = loading || googleLoading || verifyBusy;

  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Clean up any pending redirect timer on unmount
  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  // Synchronize initial modal state whenever modal opens
  useEffect(() => {
    if (!isOpen) {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
      return;
    }

    const savedEmail = getRememberedEmail();
    const resolvedMode: 'login' | 'register' =
      initialMode
        ? initialMode
        : initialRegisterRole === 'teacher'
        ? 'register'
        : savedEmail
        ? 'login'
        : 'register';

    setMode(resolvedMode);
    setError(null);
    setSuccessMessage(null);
    setPendingVerify(null);
    setVerifyCodeInput('');
    setVerifyBusy(false);
    setLoading(false);
    setGoogleLoading(false);
    setUsername('');
    setPassword('');

    if (initialRegisterRole === 'teacher') {
      setRegisterRole('teacher');
      setGrade('Tüm Sınıflar');
      setSection('Tüm Şubeler');
      setEmail(resolvedMode === 'login' ? savedEmail : '');
    } else {
      setRegisterRole('student');
      const storedGrade = readStoredString('okulgo_last_grade', '8. Sınıf (LGS)');
      const storedSection = readStoredString('okulgo_last_section', 'A Şubesi');
      setGrade(VALID_STUDENT_GRADE_IDS.has(storedGrade) ? storedGrade : '8. Sınıf (LGS)');
      setSection(SECTION_OPTIONS.includes(storedSection) ? storedSection : 'A Şubesi');
      setEmail(resolvedMode === 'login' ? savedEmail : '');
    }
  }, [isOpen, initialRegisterRole, initialMode]);

  // Escape key closes modal
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isBusy) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isBusy, onClose]);

  if (!isOpen) return null;

  const handleSwitchMode = (nextMode: 'login' | 'register') => {
    setMode(nextMode);
    setError(null);
    setSuccessMessage(null);

    if (nextMode === 'login') {
      const savedEmail = getRememberedEmail();
      if (savedEmail && !email.trim()) {
        setEmail(savedEmail);
      }
    } else {
      // Ensure student select defaults remain valid when switching to Register
      if (registerRole === 'student') {
        if (!VALID_STUDENT_GRADE_IDS.has(grade)) {
          setGrade('8. Sınıf (LGS)');
        }
        if (!SECTION_OPTIONS.includes(section)) {
          setSection('A Şubesi');
        }
      }
      const savedEmail = getRememberedEmail();
      if (savedEmail && email.trim().toLowerCase() === savedEmail.toLowerCase()) {
        setEmail('');
      }
    }
  };

  const handleSwitchRole = (role: 'student' | 'teacher') => {
    setRegisterRole(role);
    setError(null);
    setSuccessMessage(null);
    if (role === 'teacher') {
      setGrade('Tüm Sınıflar');
      setSection('Tüm Şubeler');
    } else {
      if (!VALID_STUDENT_GRADE_IDS.has(grade)) {
        const storedGrade = readStoredString('okulgo_last_grade', '8. Sınıf (LGS)');
        setGrade(VALID_STUDENT_GRADE_IDS.has(storedGrade) ? storedGrade : '8. Sınıf (LGS)');
      }
      if (!SECTION_OPTIONS.includes(section)) {
        const storedSection = readStoredString('okulgo_last_section', 'A Şubesi');
        setSection(SECTION_OPTIONS.includes(storedSection) ? storedSection : 'A Şubesi');
      }
    }
  };

  const handleGoogleAuth = async () => {
    if (isBusy) return;
    setError(null);
    setSuccessMessage(null);
    setGoogleLoading(true);

    try {
      const resolvedGrade =
        registerRole === 'student' && !VALID_STUDENT_GRADE_IDS.has(grade)
          ? '8. Sınıf (LGS)'
          : grade;
      const resolvedSection =
        registerRole === 'student' && !SECTION_OPTIONS.includes(section)
          ? 'A Şubesi'
          : section;

      const cleanUsername = normalizeUsername(username);
      const result = await signInWithGoogleAndSync(
        mode === 'register'
          ? {
              role: registerRole,
              grade: resolvedGrade,
              section: resolvedSection,
              ...(school.trim() ? { school: school.trim() } : {}),
              ...(registerRole === 'teacher' ? { branch } : {}),
              ...(cleanUsername && isValidUsername(cleanUsername) ? { username: cleanUsername } : {}),
              rememberMe,
            }
          : { rememberMe }
      );

      setSuccessMessage(
        rememberMe ? `${result.message} Bu cihazda oturumun hatırlandı.` : result.message
      );

      closeTimerRef.current = setTimeout(() => {
        closeTimerRef.current = null;
        onLoginSuccess(result.user, result.token);
        onClose();
      }, 220);
    } catch (err: any) {
      setError(err?.message || 'Google ile giriş sırasında bir hata oluştu.');
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isBusy) return;

    setError(null);
    setSuccessMessage(null);

    const trimmedEmail = email.trim();
    const trimmedName = name.trim();
    const trimmedSchool = school.trim();
    const normalizedHandle = normalizeUsername(username);

    if (mode === 'register') {
      if (trimmedName.length < 2) {
        setError('Lütfen Ad Soyad alanını doldurunuz (en az 2 karakter).');
        return;
      }
      if (username.trim() && !isValidUsername(normalizedHandle)) {
        setError('Kullanıcı adı 3-24 karakter olmalı ve sadece harf, rakam, nokta (.) veya alt çizgi (_) içermelidir.');
        return;
      }
      if (!EMAIL_REGEX.test(trimmedEmail)) {
        setError('Lütfen geçerli bir e-posta adresi giriniz.');
        return;
      }
      if (password.length < 6) {
        setError('Şifreniz en az 6 karakter olmalıdır.');
        return;
      }
    } else {
      if (trimmedEmail.length < 3) {
        setError('Lütfen e-posta adresinizi veya kullanıcı adınızı giriniz.');
        return;
      }
      if (!password) {
        setError('Lütfen şifrenizi giriniz.');
        return;
      }
    }

    setLoading(true);

    try {
      const resolvedGrade =
        registerRole === 'student' && !VALID_STUDENT_GRADE_IDS.has(grade)
          ? '8. Sınıf (LGS)'
          : grade;
      const resolvedSection =
        registerRole === 'student' && !SECTION_OPTIONS.includes(section)
          ? 'A Şubesi'
          : section;

      if (mode === 'register') {
        const result = await registerWithEmailFirebase({
          name: trimmedName,
          username: normalizedHandle || undefined,
          email: trimmedEmail,
          password,
          role: registerRole,
          grade: resolvedGrade,
          section: resolvedSection,
          school: trimmedSchool || undefined,
          branch: registerRole === 'teacher' ? branch : undefined,
          rememberMe,
        });

        try {
          if (trimmedSchool) {
            localStorage.setItem('okulgo_last_school', trimmedSchool);
          }
          if (result.user.grade) {
            localStorage.setItem('okulgo_last_grade', result.user.grade);
          }
          if (result.user.section) {
            localStorage.setItem('okulgo_last_section', result.user.section);
          }
        } catch {
          // ignore storage errors
        }

        setSuccessMessage(
          rememberMe
            ? 'Kayıt başarılı! Bilgileriniz Firebase veritabanına kaydedildi. Bu cihazda oturumunuz hatırlandı.'
            : 'Kayıt başarılı! Bilgileriniz Firebase veritabanına kaydedildi.'
        );

        const confirmedUser = result.user;
        const confirmedToken = result.token;
        closeTimerRef.current = setTimeout(() => {
          closeTimerRef.current = null;
          onLoginSuccess(confirmedUser, confirmedToken);
          onClose();
        }, 250);
      } else {
        const result = await signInWithEmailFirebase(trimmedEmail, password, rememberMe);

        try {
          if (result.user.school) {
            localStorage.setItem('okulgo_last_school', result.user.school);
          }
          if (result.user.grade) {
            localStorage.setItem('okulgo_last_grade', result.user.grade);
          }
          if (result.user.section) {
            localStorage.setItem('okulgo_last_section', result.user.section);
          }
        } catch {
          // ignore storage errors
        }

        setSuccessMessage(
          rememberMe
            ? 'Giriş başarılı! Bilgileriniz Firebase Firestore veritabanından çekildi. Bu cihazda oturumunuz hatırlandı.'
            : 'Giriş başarılı! Bilgileriniz Firebase Firestore veritabanından çekildi.'
        );

        const confirmedUser = result.user;
        const confirmedToken = result.token;
        closeTimerRef.current = setTimeout(() => {
          closeTimerRef.current = null;
          onLoginSuccess(confirmedUser, confirmedToken);
          onClose();
        }, 250);
      }
    } catch (err: any) {
      setError(err?.message || mapFirebaseAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmRegisterVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingVerify || verifyBusy) return;
    setError(null);
    setVerifyBusy(true);
    try {
      const { auth } = await import('../firebase');
      const { reload } = await import('firebase/auth');
      if (auth.currentUser) {
        await reload(auth.currentUser);
      }
      if (!auth.currentUser?.emailVerified) {
        throw new Error('E-posta henüz doğrulanmamış görünüyor. Gelen kutunuzdaki bağlantıya tıklayıp tekrar deneyin.');
      }
      const verifiedUser: User = {
        ...pendingVerify.user,
        emailVerified: true,
        emailVerifiedAt: new Date().toISOString(),
      };
      setAuthSession(pendingVerify.token, verifiedUser, rememberMe);
      notifyLocalUsersUpdated('verify-email');
      void syncUserProfileToFirestore(verifiedUser);
      onLoginSuccess(verifiedUser, pendingVerify.token);
      setSuccessMessage('E-posta adresin doğrulandı! Hoş geldin.');
      closeTimerRef.current = setTimeout(() => {
        closeTimerRef.current = null;
        onClose();
      }, 300);
    } catch (err: any) {
      setError(err?.message || 'Doğrulama sırasında bir hata oluştu.');
    } finally {
      setVerifyBusy(false);
    }
  };

  const handleResendRegisterCode = async () => {
    if (!pendingVerify || verifyBusy) return;
    setError(null);
    setVerifyBusy(true);
    try {
      const { sendFirebaseVerificationEmailIfSignedIn } = await import('../firebase');
      const res = await sendFirebaseVerificationEmailIfSignedIn();
      if (!res.sent && !res.alreadyVerified) {
        throw new Error(res.error || 'Doğrulama e-postası gönderilemedi.');
      }
      setSuccessMessage(
        res.alreadyVerified
          ? 'E-posta adresiniz zaten doğrulanmış!'
          : 'Yeni doğrulama bağlantısı e-posta adresinize gönderildi.'
      );
    } catch (err: any) {
      setError(err?.message || 'Doğrulama e-postası gönderilemedi.');
    } finally {
      setVerifyBusy(false);
    }
  };

  const gradeChoices =
    registerRole === 'teacher'
      ? [
          { id: 'Tüm Sınıflar', label: 'Tüm Sınıflar (5–8)' },
          ...STUDENT_GRADES,
        ]
      : STUDENT_GRADES;

  const sectionChoices =
    registerRole === 'teacher'
      ? ['Tüm Şubeler', ...SECTION_OPTIONS]
      : SECTION_OPTIONS;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isBusy) {
          onClose();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-[#E4EFFC] dark:bg-[#061838] overflow-y-auto transition-colors duration-200"
    >
      <div className="relative w-full max-w-md my-auto max-h-[92dvh] overflow-y-auto ultra-solid-panel rounded-[32px] shadow-none border">
        {/* Header */}
        <div className="p-5 sm:p-6 pb-4 sm:pb-5 border-b border-[#D0E0F7] dark:border-[#1E3B6E] text-center relative bg-[#F5F9FF] dark:bg-[#0D234A]">
          <button
            type="button"
            onClick={onClose}
            disabled={isBusy}
            aria-label="Kapat"
            className="absolute top-3 right-3 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full soft-glass-sub hover:bg-[#D0DFF7] dark:hover:bg-[#26354E] text-[#5A6D88] dark:text-[#B4C8E6] transition-colors cursor-pointer disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400"
          >
            <X className="w-4 h-4" />
          </button>
          <HyperIconTile
            shape="squircle"
            bgClass={
              registerRole === 'teacher' && mode === 'register'
                ? 'bg-emerald-600 text-white'
                : 'bg-[#0B57D0] text-white'
            }
            sizeClass="w-14 h-14 mx-auto mb-3"
          >
            {registerRole === 'teacher' && mode === 'register' ? (
              <BookOpenCheck className="w-7 h-7" />
            ) : (
              <GraduationCap className="w-7 h-7" />
            )}
          </HyperIconTile>
          <h2 id="auth-modal-title" className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#0D1B2A] dark:text-white">
            {pendingVerify
              ? 'E-posta Adresini Doğrula'
              : mode === 'register'
              ? registerRole === 'teacher'
                ? 'Öğretmen Kaydı Oluştur'
                : "okulGO'ya Kayıt Ol!"
              : 'Hesabına Giriş Yap'}
          </h2>
          <p className="text-xs font-medium text-[#445369] dark:text-[#B4C8E6] mt-1">
            {pendingVerify
              ? `${maskEmail(pendingVerify.user.email)} için 6 haneli doğrulama kodunu gir.`
              : mode === 'register'
              ? registerRole === 'teacher'
                ? 'Öğretmen hesabınla dosya, ders notu ve ödev paylaşabilirsin.'
                : 'Kayıt ol, günlük soru/seri takibi yap ve oyunlarda lig atla!'
              : 'E-posta ve şifrenle okulGO hesabına anında bağlan.'}
          </p>
        </div>

        {pendingVerify ? (
          <form onSubmit={handleConfirmRegisterVerify} className="p-6 space-y-4">
            {error && (
              <div
                role="alert"
                className="p-3 bg-rose-100 dark:bg-[#3A1624] border border-rose-300 dark:border-rose-700 rounded-2xl flex items-start gap-2.5 text-xs font-semibold text-rose-700 dark:text-rose-300"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                <span>{error}</span>
              </div>
            )}

            {successMessage && (
              <div
                role="status"
                className="p-3 bg-emerald-100 dark:bg-[#133227] border border-emerald-300 dark:border-emerald-700 rounded-2xl flex items-start gap-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-500" />
                <span>{successMessage}</span>
              </div>
            )}

            {pendingVerify.previewCode && (
              <div className="p-3.5 rounded-3xl bg-sky-50 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] flex items-center justify-between gap-3">
                <div>
                  <span className="text-[10.5px] font-bold text-[#0B57D0] dark:text-sky-300 uppercase tracking-wider flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    <span>Doğrulama Kodun</span>
                  </span>
                  <div className="text-xl font-black tracking-[0.22em] text-[#0D1B2A] dark:text-white mt-0.5 tabular-nums">
                    {pendingVerify.previewCode}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setVerifyCodeInput(pendingVerify.previewCode || '')}
                  className="px-3.5 py-2 rounded-full bg-[#0B57D0] hover:bg-[#0842A0] text-white text-xs font-bold cursor-pointer shrink-0 transition-colors"
                >
                  Kodu Doldur
                </button>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-[#283B54] dark:text-[#B4C8E6] mb-1.5">
                6 Haneli Doğrulama Kodu *
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                autoFocus
                value={verifyCodeInput}
                onChange={(e) => setVerifyCodeInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="Örn: 123456"
                className="w-full px-4 py-3 text-center text-lg font-extrabold tracking-[0.35em] soft-glass-sub rounded-2xl text-[#0D1B2A] dark:text-white placeholder:text-slate-400 placeholder:tracking-normal placeholder:text-sm focus:border-[#0B57D0] focus:outline-none tabular-nums"
              />
            </div>

            <button
              type="submit"
              disabled={verifyBusy || verifyCodeInput.length !== 6}
              className="w-full py-3.5 px-5 rounded-full bg-[#0B57D0] hover:bg-[#0842A0] disabled:bg-slate-400 dark:disabled:bg-slate-700 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-none"
            >
              <MailCheck className="w-4 h-4" />
              <span>{verifyBusy ? 'Doğrulanıyor...' : 'E-postayı Doğrula ve Devam Et'}</span>
            </button>

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={handleResendRegisterCode}
                disabled={verifyBusy}
                className="px-3.5 py-2 rounded-full soft-glass-sub text-xs font-bold text-[#283B54] dark:text-[#E2EBFA] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5 text-[#0B57D0]" />
                <span>Tekrar Kod Gönder</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 rounded-full text-xs font-bold text-[#5A6D88] dark:text-[#9FB0CC] hover:text-slate-800 dark:hover:text-white cursor-pointer"
              >
                Daha Sonra Doğrula
              </button>
            </div>
          </form>
        ) : (
        <>

        {/* Mode Segmented Control */}
        <div className="px-6 pt-4 space-y-3">
          <div className="flex soft-glass-sub rounded-full p-1 gap-1">
            <button
              type="button"
              onClick={() => handleSwitchMode('login')}
              className={`flex-1 py-2 text-xs sm:text-sm font-bold rounded-full transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'bg-[#0B57D0] text-white shadow-sm'
                  : 'text-[#445369] dark:text-[#B4C8E6] hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Giriş Yap
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode('register')}
              className={`flex-1 py-2 text-xs sm:text-sm font-bold rounded-full transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'bg-[#0B57D0] text-white shadow-sm'
                  : 'text-[#445369] dark:text-[#B4C8E6] hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Kayıt Ol
            </button>
          </div>

          {mode === 'register' && (
            <div className="grid grid-cols-2 soft-glass-sub rounded-full p-1 gap-1">
              <button
                type="button"
                onClick={() => handleSwitchRole('student')}
                className={`min-h-[40px] py-2 px-3 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  registerRole === 'student'
                    ? 'bg-[#0B57D0] text-white shadow-sm'
                    : 'text-[#445369] dark:text-[#B4C8E6] hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                <span>Öğrenci</span>
              </button>
              <button
                type="button"
                onClick={() => handleSwitchRole('teacher')}
                className={`min-h-[40px] py-2 px-3 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  registerRole === 'teacher'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-[#445369] dark:text-[#B4C8E6] hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <BookOpenCheck className="w-3.5 h-3.5 shrink-0" />
                <span>Öğretmen</span>
              </button>
            </div>
          )}
        </div>

        {/* Form Content (noValidate so inline Turkish error banner always handles validation cleanly) */}
        <form onSubmit={handleSubmit} noValidate className="p-6 pt-4 space-y-3.5">
          {error && (
            <div
              role="alert"
              className="p-3 bg-rose-100 dark:bg-[#3A1624] border border-rose-300 dark:border-rose-700 rounded-2xl flex items-start gap-2.5 text-xs font-semibold text-rose-700 dark:text-rose-300"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
              <span>{error}</span>
            </div>
          )}

          {successMessage && (
            <div
              role="status"
              className="p-3 bg-emerald-100 dark:bg-[#133227] border border-emerald-300 dark:border-emerald-700 rounded-2xl flex items-start gap-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-500" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* Google Sign-In Button */}
          <button
            type="button"
            onClick={handleGoogleAuth}
            disabled={isBusy}
            className="w-full min-h-[46px] py-3 px-4 rounded-full bg-white dark:bg-[#1D2A42] hover:bg-[#DCE7FA] dark:hover:bg-[#243452] border border-[#A8BBD6] dark:border-[#334666] text-[#0D1B2A] dark:text-white text-sm font-bold flex items-center justify-center gap-2.5 transition-colors cursor-pointer shadow-sm disabled:bg-slate-200 dark:disabled:bg-[#111827] disabled:text-slate-400"
          >
            <GoogleGLogo className="w-4 h-4 shrink-0" />
            <span>
              {googleLoading
                ? 'Google ile Bağlanılıyor...'
                : mode === 'register'
                ? registerRole === 'teacher'
                  ? 'Google ile Öğretmen Kaydı'
                  : 'Google ile Kayıt Ol'
                : 'Google ile Giriş Yap'}
            </span>
          </button>

          <div className="flex items-center gap-3 py-0.5">
            <div className="flex-1 h-px bg-[#DCE7FA] dark:bg-[#26354E]" />
            <span className="text-[11px] font-bold text-[#5A6D88] dark:text-[#9FB0CC]">
              veya e-posta ile devam et
            </span>
            <div className="flex-1 h-px bg-[#DCE7FA] dark:bg-[#26354E]" />
          </div>

          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-bold text-[#283B54] dark:text-[#B4C8E6] mb-1.5">
                  {registerRole === 'teacher' ? 'Öğretmen Adı Soyadı *' : 'Ad Soyad *'}
                </label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    name="name"
                    autoComplete="name"
                    placeholder={
                      registerRole === 'teacher' ? 'Örn: Zeynep Kaya' : 'Örn: Ahmet Yılmaz'
                    }
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm font-medium bg-[#E8F0FE] dark:bg-[#1D2A42] border border-[#C4D1E6] dark:border-[#26354E] rounded-2xl text-[#0D1B2A] dark:text-white placeholder:text-slate-400 focus:border-[#0B57D0] focus:outline-none"
                  />
                </div>
              </div>

              <>
                  <div>
                    <label className="block text-xs font-bold text-[#283B54] dark:text-[#B4C8E6] mb-1.5">
                      Kullanıcı Adı (Opsiyonel · @...)
                    </label>
                    <div className="relative">
                      <AtSign className="w-4 h-4 text-[#0B57D0] absolute left-3.5 top-3" />
                      <input
                        type="text"
                        name="username"
                        autoComplete="username"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        maxLength={24}
                        placeholder="orn: ahmet_lgs8 (boş bırakırsan otomatik oluşur)"
                        value={username}
                        onChange={(e) => setUsername(normalizeUsername(e.target.value))}
                        className="w-full pl-10 pr-3.5 py-2.5 text-sm font-medium bg-[#E8F0FE] dark:bg-[#1D2A42] border border-[#C4D1E6] dark:border-[#26354E] rounded-2xl text-[#0D1B2A] dark:text-white placeholder:text-slate-400 focus:border-[#0B57D0] focus:outline-none"
                      />
                    </div>
                  </div>

                  {registerRole === 'teacher' && (
                    <div>
                      <label className="block text-xs font-bold text-[#283B54] dark:text-[#B4C8E6] mb-1.5">
                        Branş / Ders Alanı
                      </label>
                      <select
                        value={branch}
                        onChange={(e) => setBranch(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm font-medium bg-[#E8F0FE] dark:bg-[#1D2A42] border border-[#C4D1E6] dark:border-[#26354E] rounded-2xl text-[#0D1B2A] dark:text-white focus:border-[#0B57D0] focus:outline-none"
                      >
                        {TEACHER_BRANCHES.map((b) => (
                          <option key={b} value={b} className="bg-white dark:bg-[#151F32]">
                            {b}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Okul, Sınıf ve Şube Seçimi (Yalnızca Kayıt Ekranında) */}
                  <div className="p-3.5 rounded-3xl soft-glass-sub space-y-3">
                    <div>
                      <label className="block text-xs font-bold text-[#283B54] dark:text-[#B4C8E6] mb-1.5">
                        Okul Adı (Opsiyonel)
                      </label>
                      <div className="relative">
                        <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                        <input
                          type="text"
                          name="school"
                          placeholder="Örn: Atatürk Ortaokulu"
                          value={school}
                          onChange={(e) => setSchool(e.target.value)}
                          className="w-full pl-10 pr-3.5 py-2.5 text-sm font-medium bg-white dark:bg-[#151F32] border border-[#C4D1E6] dark:border-[#26354E] rounded-2xl text-[#0D1B2A] dark:text-white placeholder:text-slate-400 focus:border-[#0B57D0] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-xs font-bold text-[#283B54] dark:text-[#B4C8E6] mb-1.5">
                          Sınıf *
                        </label>
                        <select
                          value={grade}
                          onChange={(e) => setGrade(e.target.value)}
                          aria-label="Sınıf seçimi"
                          className="w-full px-3 py-2.5 text-xs sm:text-sm font-medium bg-white dark:bg-[#151F32] border border-[#C4D1E6] dark:border-[#26354E] rounded-2xl text-[#0D1B2A] dark:text-white focus:border-[#0B57D0] focus:outline-none"
                        >
                          {gradeChoices.map((g) => (
                            <option key={g.id} value={g.id} className="bg-white dark:bg-[#151F32]">
                              {g.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#283B54] dark:text-[#B4C8E6] mb-1.5">
                          Şube *
                        </label>
                        <select
                          value={section}
                          onChange={(e) => setSection(e.target.value)}
                          aria-label="Şube seçimi"
                          className="w-full px-3 py-2.5 text-xs sm:text-sm font-medium bg-white dark:bg-[#151F32] border border-[#C4D1E6] dark:border-[#26354E] rounded-2xl text-[#0D1B2A] dark:text-white focus:border-[#0B57D0] focus:outline-none"
                        >
                          {sectionChoices.map((sec) => (
                            <option key={sec} value={sec} className="bg-white dark:bg-[#151F32]">
                              {sec}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                </>
            </>
          )}

          <div>
            <label className="block text-xs font-bold text-[#283B54] dark:text-[#B4C8E6] mb-1.5">
              {mode === 'login' ? 'E-posta veya @Kullanıcı Adı *' : 'E-posta Adresi *'}
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type={mode === 'login' ? 'text' : 'email'}
                name="email"
                autoComplete={mode === 'login' ? 'username' : 'email'}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                placeholder={
                  mode === 'login'
                    ? 'ornek@okul.com veya @kullanici_adi'
                    : registerRole === 'teacher'
                    ? 'ogretmen@okul.com'
                    : 'ogrenci@ornek.com'
                }
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={`w-full pl-10 pr-3.5 py-2.5 text-sm font-medium bg-[#E8F0FE] dark:bg-[#1D2A42] border border-[#C4D1E6] dark:border-[#26354E] rounded-2xl text-[#0D1B2A] dark:text-white placeholder:text-slate-400 focus:border-[#0B57D0] focus:outline-none ${
                  (mode === 'register' || (email.trim() && !email.trim().startsWith('@')))
                    ? 'masked-email-input'
                    : ''
                }`}
              />
            </div>
            {email.includes('@') && !email.trim().startsWith('@') && (
              <p className="mt-1 text-[11px] font-semibold text-[#5A6D88] dark:text-[#9FB0CC]">
                Gizli görünüm: <span className="text-[#0B57D0] dark:text-sky-400">{maskEmail(email)}</span>
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-[#283B54] dark:text-[#B4C8E6] mb-1.5">
              Şifre *
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="password"
                name="password"
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                placeholder={mode === 'register' ? 'En az 6 karakter' : '••••••••'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-3.5 py-2.5 text-sm font-medium bg-[#E8F0FE] dark:bg-[#1D2A42] border border-[#C4D1E6] dark:border-[#26354E] rounded-2xl text-[#0D1B2A] dark:text-white placeholder:text-slate-400 focus:border-[#0B57D0] focus:outline-none"
              />
            </div>
          </div>

          <label className="flex items-start gap-2.5 p-3 rounded-2xl soft-glass-sub cursor-pointer select-none">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded accent-[#0B57D0] cursor-pointer"
            />
            <div className="leading-tight">
              <span className="text-xs font-bold text-[#0D1B2A] dark:text-white block">
                Bu cihazda oturumumu hatırla (Beni Hatırla)
              </span>
              <span className="text-[11px] font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
                Çıkış yapana kadar girişin bu cihazda otomatik açık kalır ve e-postan hatırlanır.
              </span>
            </div>
          </label>

          <div className="p-3 bg-sky-50 dark:bg-[#1D2A42] rounded-2xl border border-sky-200 dark:border-[#2D4060] flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#0B57D0] dark:text-sky-400 shrink-0" />
            <p className="text-[11px] font-medium text-[#283B54] dark:text-[#B4C8E6] leading-tight">
              <span className="font-bold">Güvenlik Garantisi:</span> Şifreniz ve hesap bilgileriniz endüstri standardı <strong>Bcrypt şifrelemesi</strong> ile güvenle korunmaktadır.
            </p>
          </div>

          <button
            type="submit"
            disabled={isBusy}
            className={`rounded-full w-full min-h-[46px] py-3.5 px-4 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors disabled:bg-slate-400 dark:disabled:bg-slate-700 cursor-pointer shadow-none ${
              mode === 'register' && registerRole === 'teacher'
                ? 'bg-emerald-600 hover:bg-emerald-700'
                : 'bg-[#0B57D0] hover:bg-[#0842A0]'
            }`}
          >
            {loading ? (
              <span>İşlem Yapılıyor...</span>
            ) : (
              <>
                <span>
                  {mode === 'register'
                    ? registerRole === 'teacher'
                      ? 'Öğretmen Olarak Kaydol'
                      : 'Kayıt Ol ve Giriş Yap'
                    : 'Giriş Yap'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
        </>
        )}
      </div>
    </div>
  );
};
