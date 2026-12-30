export type RobiAvatarColorId =
  | 'azure'
  | 'emerald'
  | 'violet'
  | 'amber'
  | 'rose'
  | 'orange'
  | 'cyan'
  | 'midnight';

export type RobiAvatarAccessoryId =
  | 'none'
  | 'grad_cap'
  | 'crown'
  | 'headphones'
  | 'sunglasses'
  | 'star_glasses'
  | 'beanie'
  | 'newyear_beanie'
  | 'bowtie';

export type RobiAvatarAuraId =
  | 'none'
  | 'sparkle'
  | 'flame'
  | 'star'
  | 'heart'
  | 'rainbow';

export type RobiAvatarFrameId =
  | 'glass'
  | 'aurora'
  | 'gold'
  | 'neon';

export interface RobiAvatarConfig {
  colorPreset: RobiAvatarColorId;
  accessory: RobiAvatarAccessoryId;
  aura: RobiAvatarAuraId;
  frame: RobiAvatarFrameId;
}

export interface User {
  id: string;
  name: string;
  username?: string;
  email: string;
  grade: string;
  section?: string;
  school?: string;
  role?: 'admin' | 'teacher' | 'student';
  branch?: string;
  subscriptionTier?: 'free' | 'plus' | 'pro';
  avatarConfig?: RobiAvatarConfig;
  gamesPlayedCount?: number;
  testsCompletedCount?: number;
  pomodoroCount?: number;
  youtubeSubscribed?: boolean;
  proExpiresAt?: string;
  createdAt?: string;
  lastLoginAt?: string;
  currentStreak?: number;
  longestStreak?: number;
  lastActiveDate?: string;
  streakDates?: string[];
  streakFreezes?: number;
  frozenDates?: string[];
  opticalReportsCount?: number;
  dailyQuestionTarget?: number;
  totalStudyMinutes?: number;
  bio?: string;
  followersCount?: number;
  followingCount?: number;
  isOnline?: boolean;
  lastSeenAt?: string;
  authProvider?: 'password' | 'google';
  emailVerified?: boolean;
  emailVerifiedAt?: string;
  hasPassword?: boolean;
  firebaseUid?: string;
  teacherVerified?: boolean;
  eDevletVerified?: boolean;
  leagueWeekKey?: string;
  activeLeague?: 'bronz' | 'altin' | 'elmas' | 'obsidyen';
  weeklyLeagueScore?: number;
  lastWeekLeagueScore?: number;
  lastWeekLeagueFrom?: 'bronz' | 'altin' | 'elmas' | 'obsidyen';
}

export interface PublicUserCard {
  id: string;
  name: string;
  username?: string;
  grade: string;
  section?: string;
  school?: string;
  role: 'admin' | 'teacher' | 'student';
  branch?: string;
  subscriptionTier: 'free' | 'plus' | 'pro';
  avatarConfig?: RobiAvatarConfig;
  totalScore: number;
  totalStudyMinutes: number;
  bio?: string;
  followersCount: number;
  followingCount: number;
  isFollowing: boolean;
  isFollower: boolean;
  isMutual: boolean;
  isOnline: boolean;
  lastSeenAt?: string;
}

export interface PublicProfileDetail extends PublicUserCard {
  pomodoroCount: number;
  gamesPlayedCount: number;
  testsCompletedCount: number;
  opticalReportsCount: number;
  totalQuestionsSolved: number;
  currentStreak: number;
  longestStreak: number;
  rank: number;
  createdAt?: string;
  achievements: AchievementBadge[];
  postsCount: number;
}

export interface SocialAchievementComment {
  id: string;
  authorId: string;
  authorName: string;
  authorUsername?: string;
  authorAvatarConfig?: RobiAvatarConfig;
  authorTier: 'free' | 'plus' | 'pro';
  text: string;
  createdAt: string;
}

export interface SocialAchievementPost {
  id: string;
  authorId: string;
  author: PublicUserCard;
  achievementId: string;
  achievementTitle: string;
  achievementDescription: string;
  achievementCategory: 'streak' | 'study' | 'exam' | 'league' | 'social';
  statHighlight: string;
  caption: string;
  likesCount: number;
  isLikedByMe: boolean;
  commentsCount: number;
  comments: SocialAchievementComment[];
  createdAt: string;
}

export interface DmContact {
  id: string;
  name: string;
  username?: string;
  grade: string;
  section?: string;
  school?: string;
  role: 'admin' | 'teacher' | 'student';
  branch?: string;
  subscriptionTier: 'free' | 'plus' | 'pro';
  avatarConfig?: RobiAvatarConfig;
  isOnline: boolean;
  lastSeenAt?: string;
}

export interface DmMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderUsername?: string;
  recipientId: string;
  text: string;
  imageUrl?: string;
  imageName?: string;
  imageWidth?: number;
  imageHeight?: number;
  createdAt: string;
  readAt?: string;
}

export interface DmConversationSummary {
  id: string;
  participantIds: [string, string];
  otherUser: DmContact;
  lastMessageText: string;
  lastMessageHasImage: boolean;
  lastMessageSenderId?: string;
  lastMessageAt: string;
  unreadCount: number;
}

export interface ActiveSessionInfo {
  sessionId: string;
  userId?: string;
  name: string;
  email?: string;
  grade: string;
  section?: string;
  school?: string;
  role: 'admin' | 'teacher' | 'student' | 'guest';
  subscriptionTier?: 'free' | 'plus' | 'pro';
  isGuest: boolean;
  lastSeenAt: string;
}

export type TeacherResourceType = 'file' | 'note' | 'homework';

export interface TeacherResourceItem {
  id: string;
  type: TeacherResourceType;
  title: string;
  description: string;
  content?: string;
  subject: string;
  grade: string;
  section?: string;
  school?: string;
  dueDate?: string;
  attachmentUrl?: string;
  attachmentName?: string;
  attachmentMimeType?: string;
  attachmentSize?: number;
  authorId: string;
  authorName: string;
  authorBranch?: string;
  completedBy?: string[];
  completedCount: number;
  completedByMe: boolean;
  createdAt: string;
}

export interface GameReportRoundItem {
  roundNumber: number;
  prompt: string;
  studentAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  explanation: string;
}

export interface GameReportPayload {
  studentName: string;
  grade: string;
  subject: string;
  topicName: string;
  gameTitle: string;
  mechanicLabel: string;
  score: number;
  correctCount: number;
  wrongCount: number;
  totalAttempts: number;
  accuracyPercent: number;
  stars: number;
  completedAt: string;
  itemsLog: GameReportRoundItem[];
}

export interface DailyQuestionLogItem {
  id: string;
  dateKey: string;
  subject: string;
  solvedCount: number;
  correctCount: number;
  wrongCount: number;
  blankCount: number;
  netScore: number;
  source: 'manual' | 'deneme' | 'optik';
  label?: string;
  createdAt: string;
}

export interface ExamReviewTask {
  id: string;
  dayLabel: string;
  task: string;
  completed: boolean;
}

export interface ExamCountdownItem {
  id: string;
  subject: string;
  title: string;
  grade: string;
  examDate: string; // YYYY-MM-DD
  topics: string[];
  reviewPlan: ExamReviewTask[];
  createdAt: string;
}

export type ExamTerm = '1. Dönem' | '2. Dönem';

export type ExamGradeType = '1. Yazılı' | '2. Yazılı' | 'Performans' | 'Proje' | 'Deneme';

export interface ExamGradeRecord {
  id: string;
  userId: string;
  subject: string;
  term: ExamTerm;
  examType: ExamGradeType;
  score: number; // 0-100
  examDate: string; // YYYY-MM-DD
  grade: string;
  note?: string;
  linkedExamId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FlashcardItem {
  id: string;
  grade: string;
  subject: string;
  topic: string;
  front: string;
  back: string;
  hint?: string;
  example?: string;
  isCustom?: boolean;
}

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  progressText: string;
  category: 'streak' | 'study' | 'exam' | 'social';
}

export interface LeaderboardEntry {
  rank: number;
  id: string;
  name: string;
  username?: string;
  grade: string;
  section?: string;
  school?: string;
  role: 'admin' | 'teacher' | 'student';
  subscriptionTier: 'free' | 'plus' | 'pro';
  avatarConfig?: RobiAvatarConfig;
  pomodoroCount: number;
  gamesPlayedCount: number;
  testsCompletedCount: number;
  totalScore: number;
  activeLeague: 'bronz' | 'altin' | 'elmas' | 'obsidyen';
  targetLeague: 'bronz' | 'altin' | 'elmas' | 'obsidyen';
  transitionStatus: 'promote' | 'stay' | 'demote';
  lifetimeScore?: number;
  isMonthlyProWinner: boolean;
}

export type HomeMiniCardId = 'pomodoro' | 'streak' | 'homework' | 'league';

export type WeeklyChallengeMetric = 'pomodoro' | 'score' | 'tests';
export type WeeklyChallengeStatus = 'pending' | 'active' | 'completed' | 'declined';

export interface WeeklyFriendChallenge {
  id: string;
  challengerId: string;
  challengerName: string;
  challengerUsername?: string;
  challengerAvatarConfig?: RobiAvatarConfig;
  opponentId: string;
  opponentName: string;
  opponentUsername?: string;
  opponentAvatarConfig?: RobiAvatarConfig;
  metric: WeeklyChallengeMetric;
  targetAmount: number;
  weekKey: string;
  weekStartIso: string;
  weekEndIso: string;
  challengerBaseline: number;
  opponentBaseline: number;
  challengerCurrent: number;
  opponentCurrent: number;
  status: WeeklyChallengeStatus;
  createdAt: string;
  updatedAt: string;
}

export type FriendActivityType =
  | 'pomodoro'
  | 'streak'
  | 'challenge'
  | 'test'
  | 'game'
  | 'checkin';

export interface FriendActivityEvent {
  id: string;
  userId: string;
  userName: string;
  userUsername?: string;
  userGrade: string;
  userSection?: string;
  userAvatarConfig?: RobiAvatarConfig;
  activityType: FriendActivityType;
  title: string;
  detail: string;
  statBadge?: string;
  createdAt: string;
}

export interface ClassLeagueMember {
  id: string;
  name: string;
  username?: string;
  grade: string;
  section?: string;
  role: 'admin' | 'teacher' | 'student';
  subscriptionTier: 'free' | 'plus' | 'pro';
  avatarConfig?: RobiAvatarConfig;
  totalScore: number;
  pomodoroCount: number;
  gamesPlayedCount: number;
  testsCompletedCount: number;
  isOwner: boolean;
  rank: number;
}

export interface ClassLeague {
  id: string;
  name: string;
  description?: string;
  grade: string;
  section?: string;
  ownerId: string;
  ownerName: string;
  inviteCode: string;
  memberIds: string[];
  invitedUserIds: string[];
  lastJoinCode?: string;
  createdAt: string;
  updatedAt: string;
  members?: ClassLeagueMember[];
}

export interface ClassLeagueInvite {
  code: string;
  leagueId: string;
  leagueName: string;
  ownerId: string;
  ownerName: string;
  grade: string;
  section?: string;
  updatedAt: string;
}

export interface ClassLeagueMessage {
  id: string;
  leagueId: string;
  senderId: string;
  senderName: string;
  senderUsername?: string;
  senderRole?: 'admin' | 'teacher' | 'student';
  senderAvatarConfig?: RobiAvatarConfig;
  text: string;
  createdAt: string;
}

export interface AdminFileItem {
  id: string;
  title: string;
  description: string;
  category: 'Ders Programı' | 'Çalışma Föyü / Not' | 'Ödev' | 'Ders Notu' | 'Deneme Sınavı' | 'MEB Müfredat' | string;
  grade: string;
  originalName: string;
  storedName: string;
  mimeType: string;
  size: number;
  uploadedBy: string;
  uploadedByEmail: string;
  uploadedByUserId?: string;
  uploadedByRole?: 'admin' | 'teacher' | 'student';
  downloadCount: number;
  textPreview?: string;
  createdAt: string;
}

export interface TimeSlot {
  timeRange: string;
  subject: string;
  mebTopic: string;
  activityType: 'Konu Tekrarı' | 'Soru Çözümü' | 'Deneme' | 'Ödev' | 'Dinlenme' | string;
  durationMinutes: number;
  badgeColor?: string;
}

export interface DaySchedule {
  dayName: string;
  dailyMotivation: string;
  timeSlots: TimeSlot[];
}

export interface SubjectBreakdown {
  subjectName: string;
  weeklyHours: number;
  focusedMebTopics: string[];
  importanceNotice?: string;
}

export interface AISchedule {
  programTitle: string;
  studentGrade: string;
  studyMode?: string;
  summaryAdvice: string;
  totalWeeklyHours: number;
  pomodoroPattern: string;
  weeklyDays: DaySchedule[];
  subjectBreakdown: SubjectBreakdown[];
  lgsOrStudyTips: string[];
}

export interface SavedScheduleItem {
  id: string;
  userId: string;
  title: string;
  grade: string;
  createdAt: string;
  timetableData: {
    timetableText?: string;
    preferredTimeSlots?: string[];
    dailyStudyHours?: number;
    pomodoroDuration?: string;
    weakSubjects?: string[];
    studyMode?: string;
    lgsTarget?: string;
  };
  aiSchedule: AISchedule;
}

export type OpticalOption = 'A' | 'B' | 'C' | 'D';
export type StudentOpticalMark = OpticalOption | 'BOS';

export interface BookAnswerKeyItem {
  questionNumber: number;
  correctOption: OpticalOption;
  topic?: string;
}

export interface BookAnswerKeyRecord {
  id: string;
  bookTitle: string;
  subject: string;
  grade: string;
  testNumber: string;
  topicOverview?: string;
  items: BookAnswerKeyItem[];
  createdBy: string;
  userId?: string;
  createdAt: string;
}

export interface OpticalQuestionResult {
  testIndex: 1 | 2;
  testNumber: string;
  questionNumber: number;
  studentAnswer: StudentOpticalMark;
  correctAnswer: OpticalOption;
  status: 'DOGRU' | 'YANLIS' | 'BOS';
  topic: string;
  teachingNote: string;
}

export interface MissingTopicReportItem {
  topicName: string;
  severity: 'Kritik' | 'Orta' | 'Tekrar';
  wrongQuestions: number[];
  blankQuestions: number[];
  explanation: string;
  studyAdvice: string;
}

export interface OpticalAnalysisReport {
  reportId: string;
  analyzedAt: string;
  studentName: string;
  grade: string;
  bookTitle: string;
  subject: string;
  testSummaryLabel: string;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  blankCount: number;
  netScore: number;
  accuracyPercent: number;
  overallSummary: string;
  missingTopics: MissingTopicReportItem[];
  questionResults: OpticalQuestionResult[];
  actionPlan: string[];
}

export interface ResourceLessonChapter {
  id: string;
  chapterNumber: number;
  timeLabel: string;
  title: string;
  summary: string;
  teachingContent: string;
  keyRuleOrFormula: string;
  workedExample: {
    title: string;
    problem: string;
    solution: string;
  };
}

export interface ResourceLessonExamTip {
  term: string;
  detail: string;
}

export interface ResourceLessonFlashcard {
  id: string;
  front: string;
  back: string;
  hint?: string;
}

export interface ResourceLessonQuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  difficultyLabel?: string;
}

export interface ResourceLessonPackage {
  id: string;
  createdAt: string;
  sourceLabel: string;
  grade: string;
  title: string;
  detectedSubject: string;
  detectedTopic: string;
  gradeFitNote: string;
  estimatedMinutes: number;
  overviewSummary: string;
  chapters: ResourceLessonChapter[];
  examTips: ResourceLessonExamTip[];
  flashcards: ResourceLessonFlashcard[];
  quizQuestions: ResourceLessonQuizQuestion[];
}

export interface TrialSubjectResult {
  subject: string;
  questionCount: number;
  correct: number;
  wrong: number;
  blank: number;
  net: number;
  topicNotes?: string;
}

export interface TrialSubjectAnalysis {
  subject: string;
  net: number;
  accuracyPercent: number;
  status: 'Çok İyi' | 'Gelişime Açık' | 'Öncelikli Odak';
  diagnosis: string;
  recommendedAction: string;
}

export interface TrialReportAdviceItem {
  category: string;
  title: string;
  guidance: string;
}

export interface TrialReportItem {
  id: string;
  userId: string;
  examTitle: string;
  examDate: string;
  grade: string;
  targetScoreOrGoal?: string;
  subjectResults: TrialSubjectResult[];
  totalQuestions: number;
  totalCorrect: number;
  totalWrong: number;
  totalBlank: number;
  totalNet: number;
  overallAccuracyPercent: number;
  moodTags: string[];
  feelingsText: string;
  wishesText: string;
  reportSummary: string;
  strengths: string[];
  priorityAreas: string[];
  subjectAnalyses: TrialSubjectAnalysis[];
  adviceReport: {
    empathyMessage: string;
    responseToFeelings: string;
    responseToWishes: string;
    recommendations: TrialReportAdviceItem[];
    motivationalClosing: string;
  };
  studySchedule: AISchedule;
  savedScheduleId?: string;
  createdAt: string;
}

export const TIMETABLE_TEMPLATE_TEXT = `OKULGO DERS PROGRAMI ŞABLONU (8. SINIF ÖRNEĞİ)
--------------------------------------------------
Pazartesi: Matematik (2s), Türkçe (2s), Fen Bilimleri (2s), İngilizce (1s)
Salı: T.C. İnkılap Tarihi (2s), Matematik (2s), Din Kültürü ve A.B. (2s)
Çarşamba: Fen Bilimleri (2s), Türkçe (2s), Matematik (2s)
Perşembe: İngilizce (2s), Görsel/Müzik (2s), T.C. İnkılap Tarihi (1s), Türkçe (1s)
Cuma: Matematik (2s), Fen Bilimleri (2s), Beden Eğitimi (2s), Rehberlik (1s)

NOT: Kendi derslerinize göre ders isimlerini ve saatlerini düzenleyip sisteme yükleyebilirsiniz.`;

export const TIMETABLE_TEMPLATE_CSV = `Gün,1-2. Ders,3-4. Ders,5-6. Ders,7. Ders
Pazartesi,Matematik,Türkçe,Fen Bilimleri,İngilizce
Salı,T.C. İnkılap Tarihi,Matematik,Din Kültürü ve A.B.,Seçmeli Ders
Çarşamba,Fen Bilimleri,Türkçe,Matematik,Bilişim
Perşembe,İngilizce,Görsel/Müzik,T.C. İnkılap Tarihi,Türkçe
Cuma,Matematik,Fen Bilimleri,Beden Eğitimi,Rehberlik`;

// Türkiye Yüzyılı Maarif Modeli (MEB TYMM) Middle School Curriculum Reference (5-8. Sınıf)
export const MEB_GRADES_DATA: Record<
  string,
  {
    subjects: Array<{ name: string; icon: string; color: string; keyTopics: string[] }>;
  }
> = {
  '5. Sınıf': {
    subjects: [
      {
        name: 'Matematik',
        icon: 'Calculator',
        color: 'blue',
        keyTopics: [
          'Geometrik Şekiller (Temel Kavramlar & Çokgenler)',
          'Sayılar ve Nicelikler (1) (Doğal Sayılar & İşlemler)',
          'Geometrik Nicelikler (Çevre & Alan Hesaplama)',
          'Sayılar ve Nicelikler (2) (Kesirler, Ondalık & Yüzdeler)',
          'İstatistiksel Araştırma Süreci (Veri & Grafik)',
          'İşlemlerle Cebirsel Düşünme & Veriden Olasılığa',
        ],
      },
      {
        name: 'Fen Bilimleri',
        icon: 'Atom',
        color: 'emerald',
        keyTopics: [
          'Gökyüzündeki Komşularımız ve Biz (Güneş, Dünya, Ay)',
          'Kuvveti Tanıyalım',
          'Canlıların Yapısına Yolculuk (Hücre & Canlılar)',
          'Işığın Dünyası',
          'Maddenin Doğası (Madde, Isı ve Değişim)',
          'Yaşamımızdaki Elektrik',
          'Sürdürülebilir Yaşam ve Geri Dönüşüm',
        ],
      },
      {
        name: 'Türkçe',
        icon: 'BookOpen',
        color: 'amber',
        keyTopics: [
          '1. Tema: Oyun Dünyası',
          '2. Tema: Atatürk’ü Tanımak (Millî Mücadele)',
          '3. Tema: Duygularımı Tanıyorum',
          '4. Tema: Geleneklerimiz',
          '5. Tema: İletişim ve Sosyal İlişkiler',
          '6. Tema: Sağlıklı Yaşıyorum',
        ],
      },
      {
        name: 'Sosyal Bilgiler',
        icon: 'Compass',
        color: 'rose',
        keyTopics: [
          'Birlikte Yaşamak',
          'Evimiz Dünya',
          'Ortak Mirasımız',
          'Yaşayan Demokrasimiz',
          'Hayatımızdaki Ekonomi',
          'Teknoloji ve Sosyal Bilimler',
        ],
      },
      {
        name: 'İngilizce',
        icon: 'Languages',
        color: 'indigo',
        keyTopics: [
          'Theme 1: School Life & Theme 2: Classroom Life',
          'Theme 3: Personal Life & Theme 4: Family Life',
          'Theme 5: Life in the Neighbourhood & City',
          'Theme 6: Life in the World',
          'Theme 7: Life in Nature',
          'Theme 8: Life in the Universe & Future',
        ],
      },
      {
        name: 'Din Kültürü ve A.B.',
        icon: 'Sparkles',
        color: 'teal',
        keyTopics: [
          'Allah İnancı',
          'Ramazan ve Oruç İbadeti',
          'Hz. Muhammed ve Aile Hayatı',
          'Çevremizde Dinin İzleri',
          'Din ve Temizlik',
        ],
      },
    ],
  },
  '6. Sınıf': {
    subjects: [
      {
        name: 'Matematik',
        icon: 'Calculator',
        color: 'blue',
        keyTopics: [
          'Sayılar ve Nicelikler (1) (Çarpanlar, Katlar & Tam Sayılar)',
          'İstatistiksel Araştırma Süreci (Veri Dağılımları)',
          'Sayılar ve Nicelikler (2) (Kesirler, Ondalık & Oran)',
          'İşlemlerle Cebirsel Düşünme ve Değişimler',
          'Geometrik Şekiller (Açılar & Çokgenler)',
          'Geometrik Nicelikler & Veriden Olasılığa',
        ],
      },
      {
        name: 'Fen Bilimleri',
        icon: 'Atom',
        color: 'emerald',
        keyTopics: [
          'Güneş Sistemi ve Tutulmalar',
          'Kuvvetin Etkisinde Hareket',
          'Canlılarda Sistemler',
          'Işığın Yansıması ve Renkler',
          'Maddenin Ayırt Edici Özellikleri',
          'Elektriğin İletimi ve Direnç',
          'Sürdürülebilir Yaşam ve Etkileşim',
        ],
      },
      {
        name: 'Türkçe',
        icon: 'BookOpen',
        color: 'amber',
        keyTopics: [
          'Okuma ve Dinleme/İzleme Stratejileri',
          'Millî Kültür, Değerler ve Erdemler Teması',
          'Bilim, İnovasyon ve Doğa Teması',
          'Söz Varlığı, Kök-Ek ve Sözcük Türleri',
          'Metin Analizi ve Söz Sanatları',
          'Süreç Odaklı Yazma ve Konuşma Becerileri',
        ],
      },
      {
        name: 'Sosyal Bilgiler',
        icon: 'Compass',
        color: 'rose',
        keyTopics: [
          'Birlikte Yaşamak',
          'Evimiz Dünya',
          'Ortak Mirasımız (İlk Türk & İslam Medeniyetleri)',
          'Yaşayan Demokrasimiz',
          'Hayatımızdaki Ekonomi',
          'Teknoloji ve Sosyal Bilimler',
        ],
      },
      {
        name: 'İngilizce',
        icon: 'Languages',
        color: 'indigo',
        keyTopics: [
          'School & Daily Routines',
          'Yummy Breakfast & Healthy Habits',
          'Downtown & City Life',
          'Weather, Seasons & Emotions',
          'At the Fair & Occupations',
          'Holidays & Cultural Heritage',
        ],
      },
      {
        name: 'Din Kültürü ve A.B.',
        icon: 'Sparkles',
        color: 'teal',
        keyTopics: [
          'Peygamber ve İlahi Kitap İnancı',
          'Ramazan ve Oruç İbadeti',
          'Ahlaki Davranışlar',
          'Peygamberliğinden Önce Hz. Muhammed',
          'Kültürümüzdeki Dinî Motifler',
        ],
      },
    ],
  },
  '7. Sınıf': {
    subjects: [
      {
        name: 'Matematik',
        icon: 'Calculator',
        color: 'blue',
        keyTopics: [
          '1. Tema: Sayılar ve Nicelikler (1)',
          '2. Tema: Geometrik Nicelikler (1)',
          '3. Tema: İstatistiksel Araştırma Süreci',
          '4. Tema: Dönüşüm',
          '5. Tema: Geometrik Şekiller',
          '6. Tema: Sayılar ve Nicelikler (2)',
          '7. Tema: Veriden Olasılığa',
          '8. Tema: İşlemlerle Cebirsel Düşünme ve Değişimler',
          '9. Tema: Geometrik Nicelikler (2)',
        ],
      },
      {
        name: 'Fen Bilimleri',
        icon: 'Atom',
        color: 'emerald',
        keyTopics: [
          '1. Ünite: Uzay Çağı',
          '2. Ünite: Kuvvet ve Enerjiyi Keşfedelim',
          '3. Ünite: Vücudumuzdaki Sistemler',
          '4. Ünite: Işığın Kırılması ve Mercekler',
          '5. Ünite: Maddenin Doğasına Yolculuk',
          '6. Ünite: Elektriklenme',
          '7. Ünite: Sürdürülebilir Yaşam ve Geri Dönüşüm',
        ],
      },
      {
        name: 'Türkçe',
        icon: 'BookOpen',
        color: 'amber',
        keyTopics: [
          '1. Tema: Hayat Boyu Gelişim',
          '2. Tema: Bir Hilal Uğruna',
          '3. Tema: İletişim ve Sosyal İlişkiler',
          '4. Tema: Türk Sanatı',
          '5. Tema: Okuma Kültürü',
          '6. Tema: Hak ve Sorumluluklar',
        ],
      },
      {
        name: 'Sosyal Bilgiler',
        icon: 'Compass',
        color: 'rose',
        keyTopics: [
          'Birlikte Yaşamak',
          'Evimiz Dünya',
          'Ortak Mirasımız',
          'Yaşayan Demokrasimiz',
          'Hayatımızdaki Ekonomi',
          'Teknoloji ve Sosyal Bilimler',
        ],
      },
      {
        name: 'İngilizce',
        icon: 'Languages',
        color: 'indigo',
        keyTopics: [
          'School Life & Education',
          'Classroom Life & Learning',
          'Personal Life & Well-Being',
          'Family Life & Home',
          'Life in the Neighbourhood & City',
          'Life in the World & Culture',
          'Life in Nature',
          'Life in the Universe & Future',
        ],
      },
      {
        name: 'Din Kültürü ve A.B.',
        icon: 'Sparkles',
        color: 'teal',
        keyTopics: [
          '1. Ünite: Melek ve Ahiret İnancı',
          '2. Ünite: Hac ve Kurban',
          '3. Ünite: Ahlaki Tutum ve Davranışlar',
          "4. Ünite: Allah'ın Kulu ve Elçisi: Hz. Muhammed",
          '5. Ünite: İslam Düşüncesinde Yorumlar',
        ],
      },
    ],
  },
  '8. Sınıf (LGS)': {
    subjects: [
      {
        name: 'Matematik',
        icon: 'Calculator',
        color: 'blue',
        keyTopics: [
          'Sayılar ve Nicelikler (Çarpanlar-Katlar, Üslü & Kareköklü İfadeler)',
          'İstatistiksel Araştırma Süreci (Veri Analizi)',
          'Veriden Olasılığa (Basit Olayların Olma Olasılığı)',
          'İşlemlerle Cebirsel Düşünme (Özdeşlikler, Denklemler & Eşitsizlikler)',
          'Geometrik Şekiller (Üçgenler, Eşlik & Benzerlik)',
          'Dönüşüm Geometrisi & Geometrik Cisimler',
        ],
      },
      {
        name: 'Fen Bilimleri',
        icon: 'Atom',
        color: 'emerald',
        keyTopics: [
          'Mevsimler ve İklim',
          'DNA ve Genetik Kod',
          'Basınç (Katı, Sıvı ve Gaz Basıncı)',
          'Madde ve Endüstri (Periyodik Sistem & Tepkimeler)',
          'Basit Makineler',
          'Enerji Dönüşümleri & Sürdürülebilir Çevre',
          'Elektrik Yükleri ve Elektrik Enerjisi',
        ],
      },
      {
        name: 'Türkçe',
        icon: 'BookOpen',
        color: 'amber',
        keyTopics: [
          'Erdemler ve Anlam Bilinci (Sözcükte-Cümlede Anlam)',
          'Okuma Kültürü ve Sözel Mantık (Paragraf Stratejileri)',
          'Dil Yapısı (Fiilimsiler, Cümlenin Ögeleri, Fiilde Çatı)',
          'Cümle Türleri, Yazım Kuralları ve Noktalama',
          'Metin Türleri, Söz Sanatları ve Anlatım Bozuklukları',
        ],
      },
      {
        name: 'T.C. İnkılap Tarihi',
        icon: 'Compass',
        color: 'rose',
        keyTopics: [
          'Bir Kahraman Doğuyor',
          'Birinci Dünya Savaşı ve Millî Uyanış',
          'Millî Bir Destan: Ya İstiklal Ya Ölüm!',
          'Atatürkçülük ve Çağdaşlaşan Türkiye',
          'Demokratikleşme Çabaları',
          'Atatürk Dönemi Türk Dış Politikası ve Atatürk’ün Ölümü',
        ],
      },
      {
        name: 'İngilizce',
        icon: 'Languages',
        color: 'indigo',
        keyTopics: [
          'Friendship & Teen Life',
          'In the Kitchen & On the Phone',
          'The Internet & Adventures',
          'Tourism & Chores',
          'Science & Natural Forces',
        ],
      },
      {
        name: 'Din Kültürü ve A.B.',
        icon: 'Sparkles',
        color: 'teal',
        keyTopics: [
          'Kader İnancı',
          'Zekât ve Sadaka',
          'Din ve Hayat',
          'Hz. Muhammed’in Örnekliği',
          'Kur’an-ı Kerim ve Özellikleri',
        ],
      },
    ],
  },
};
