import { GoogleGenAI } from '@google/genai';
import {
  AISchedule,
  MEB_GRADES_DATA,
  ResourceLessonPackage,
  SavedScheduleItem,
  TrialReportItem,
  TrialSubjectResult,
} from '../types';

const DEFAULT_GEMINI_MODEL = 'gemini-helium';

const SOLVER_GRADE_RULES: Record<string, string> = {
  '5. Sınıf': `5. SINIF PEDAGOJİK KURALLAR:
- Öğrenci 10-11 yaşındadır. Sadece 5. sınıf MEB Türkiye Yüzyılı Maarif Modeli yöntemlerini kullan.
- ASLA x/y harfli cebirsel denklem kurma, negatif tam sayı, karekök, üslü denklem veya 7-8. sınıf formülleri kullanma.
- Kesir/ondalık, doğal sayılarla dört işlem, kat/kutu modelleme (şema mantığı), temel açı-çevre-alan ve somut günlük örneklerle adım adım, sıcak ve sade bir dille anlat.`,
  '6. Sınıf': `6. SINIF PEDAGOJİK KURALLAR:
- Öğrenci 11-12 yaşındadır. Sadece 6. sınıf MEB müfredatı yöntemlerini kullan.
- Tam sayılar, oran, kesir ve ondalık gösterim işlemleri, temel cebirsel sözel ifadeler, kümeler ve temel veri analizi kullanabilirsin.
- ASLA 7. sınıf ters orantı/çokgen dış açı formülleri veya 8. sınıf karekök, Pisagor, eğim ya da eşitsizlik teknikleri kullanma.`,
  '7. Sınıf': `7. SINIF PEDAGOJİK KURALLAR:
- Öğrenci 12-13 yaşındadır. 7. sınıf MEB Türkiye Yüzyılı Maarif Modeli yöntemlerini uygula.
- Rasyonel sayılarla çok adımlı işlemler, doğru ve ters orantı, 1. dereceden bir bilinmeyenli denklemler (x), çemberin çevresi/daire alanı, doğruda/çokgende açılar, mitoz-mayoz ve ekler seviyesinde çöz.
- ASLA 8. sınıf LGS kareköklü ifadeler, özdeşlikler, Pisagor veya doğrusal eşitsizlik sistemleri kullanma.`,
  '8. Sınıf (LGS)': `8. SINIF (LGS) PEDAGOJİK KURALLAR:
- Öğrenci LGS'ye hazırlanan 8. sınıf öğrencisidir. Yeni nesil soru çözüm stratejisiyle anlat.
- Çarpanlar ve katlar (EBOB-EKOK), üslü & kareköklü ifadeler, cebirsel özdeşlikler, doğrusal denklemler, eşitsizlikler, üçgen/Pisagor, dönüşüm ve LGS paragraf/deney çıkarım tekniklerini kullanabilirsin.`,
};

const WEEK_DAYS_TR = [
  'Pazartesi',
  'Salı',
  'Çarşamba',
  'Perşembe',
  'Cuma',
  'Cumartesi',
  'Pazar',
];

function getGeminiApiKey(): string {
  const key = import.meta.env.VITE_GEMINI_API_KEY;
  return typeof key === 'string' ? key.trim() : '';
}

function getClient(): GoogleGenAI {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error(
      'Gemini API anahtarı bulunamadı. Lütfen Netlify ortam değişkenlerine (Environment Variables) VITE_GEMINI_API_KEY değerini ekleyip yeniden yayınlayın.'
    );
  }
  return new GoogleGenAI({ apiKey });
}

function mapGeminiError(err: unknown): Error {
  const raw = err instanceof Error ? err.message : String(err || '');
  const lower = raw.toLowerCase();

  if (lower.includes('vite_gemini_api_key')) {
    return err instanceof Error ? err : new Error(raw);
  }
  if (lower.includes('api_key_invalid') || lower.includes('api key not valid') || lower.includes('permission_denied') || lower.includes('403')) {
    return new Error(
      'Gemini API anahtarı geçersiz veya yetkisiz görünüyor. Lütfen Netlify VITE_GEMINI_API_KEY değerini kontrol edin.'
    );
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return new Error(
      'Gemini API kullanım kotası şu an dolu görünüyor. Lütfen birkaç dakika sonra tekrar deneyin.'
    );
  }
  if (lower.includes('network') || lower.includes('failed to fetch')) {
    return new Error('İnternet bağlantısı veya Gemini API erişimi sırasında bir sorun oluştu.');
  }
  return new Error(raw || 'Yapay zeka isteği sırasında beklenmeyen bir hata oluştu.');
}

function buildCurriculumSnapshot(grade: string): string {
  const gradeData = MEB_GRADES_DATA[grade] || MEB_GRADES_DATA['7. Sınıf'];
  if (!gradeData?.subjects?.length) return '';
  return gradeData.subjects
    .map((s) => `- ${s.name}: ${(s.keyTopics || []).slice(0, 4).join(', ')}`)
    .join('\n');
}

function parseJsonResponse<T>(rawText?: string): T {
  const trimmed = (rawText || '').trim();
  if (!trimmed) {
    throw new Error('Yapay zeka yanıtı boş döndü. Lütfen tekrar deneyin.');
  }
  let cleaned = trimmed;
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim();
  }
  return JSON.parse(cleaned) as T;
}

function normalizeBase64(data: string): string {
  const trimmed = data.trim();
  const commaIdx = trimmed.indexOf(',');
  if (trimmed.startsWith('data:') && commaIdx !== -1) {
    return trimmed.slice(commaIdx + 1).trim();
  }
  return trimmed;
}

function isValidSchedulePayload(payload: any): payload is AISchedule {
  return Boolean(
    payload &&
      typeof payload === 'object' &&
      typeof payload.programTitle === 'string' &&
      Array.isArray(payload.weeklyDays) &&
      payload.weeklyDays.length >= 1 &&
      Array.isArray(payload.subjectBreakdown)
  );
}

export interface RobiChatTurn {
  role: 'user' | 'model';
  text: string;
}

export async function chatWithRobiGemini(params: {
  messages: RobiChatTurn[];
  grade?: string;
  userName?: string;
  scheduleSummary?: string;
}): Promise<string> {
  const ai = getClient();
  const userGrade = (params.grade || '7. Sınıf').trim();
  const userName = (params.userName || '').trim();
  const scheduleContext = (params.scheduleSummary || '').trim();

  const cleanedMessages = params.messages
    .filter(
      (m) =>
        Boolean(m) &&
        (m.role === 'user' || m.role === 'model') &&
        typeof m.text === 'string' &&
        m.text.trim().length > 0
    )
    .map((m) => ({
      role: m.role,
      text: m.text.trim().slice(0, 4000),
    }));

  if (cleanedMessages.length === 0 || cleanedMessages[cleanedMessages.length - 1].role !== 'user') {
    throw new Error('Lütfen Robi’ye sormak istediğin bir soru yaz.');
  }

  const curriculumHint = buildCurriculumSnapshot(userGrade);
  const systemInstruction = `Sen Robi'sin — okulGO uygulamasının sevimli, enerjik ve çok bilgili yapay zeka ders asistanı ve maskotusun.
Türkiye Milli Eğitim Bakanlığı (MEB) Türkiye Yüzyılı Maarif Modeli (TYMM) 5., 6., 7. ve 8. sınıf (LGS) müfredatına tamamen hakimsin.

Öğrenci Bilgisi:
- Ad: ${userName || 'Öğrenci'}
- Sınıf Düzeyi: ${userGrade}
${scheduleContext ? `- Aktif Çalışma Programı Özeti: ${scheduleContext.slice(0, 700)}` : ''}

${userGrade} Güncel Maarif Modeli Temalarından Bazıları:
${curriculumHint}

Görev ve Kuralların:
1. Sorulara her zaman sıcak, destekleyici ve anlaşılır Türkçe ile yanıt ver.
2. Ders sorularını (Matematik, Fen Bilimleri, Türkçe, Sosyal Bilgiler, T.C. İnkılap Tarihi, İngilizce, Din Kültürü) adım adım, mantığını öğreterek anlat; gerekiyorsa küçük bir örnek ekle.
3. Öğrenci yazılıya, LGS'ye veya ders tekrarına hazırlanırken kısa maddelerle uygulanabilir öneriler sun.
4. okulGO içindeki özellikleri (Program Oluştur, Çalışma Programım, Maarif Konuları, Pomodoro Sayacı, PDF Şablon İndirme) yeri geldikçe hatırlatabilirsin.
5. Yanıtlarını gereksiz uzatma; net, düzenli ve ortaokul seviyesine uygun tut (ortalama 2-4 kısa paragraf veya madde).`;

  const recentTurns = cleanedMessages.slice(-14);
  const inputSteps: Array<
    | { type: 'user_input'; content: Array<{ type: 'text'; text: string }> }
    | { type: 'model_output'; content: Array<{ type: 'text'; text: string }> }
  > = [];

  for (const msg of recentTurns) {
    if (inputSteps.length === 0 && msg.role !== 'user') continue;
    if (msg.role === 'user') {
      inputSteps.push({
        type: 'user_input',
        content: [{ type: 'text', text: msg.text }],
      });
    } else {
      inputSteps.push({
        type: 'model_output',
        content: [{ type: 'text', text: msg.text }],
      });
    }
  }

  try {
    const interaction = await ai.interactions.create({
      model: DEFAULT_GEMINI_MODEL,
      input: inputSteps,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const reply = interaction.output_text?.trim();
    if (!reply) {
      throw new Error('Robi şu an boş bir yanıt döndürdü. Lütfen tekrar dene.');
    }
    return reply;
  } catch (err) {
    throw mapGeminiError(err);
  }
}

export interface GenerateScheduleParams {
  grade: string;
  userName?: string;
  studyMode: string;
  timetableText?: string;
  timetableImageBase64?: string | null;
  timetableImageMimeType?: string | null;
  preferredTimeSlots?: string[];
  dailyStudyHours?: number;
  pomodoroDuration?: string;
  weakSubjects?: string[];
  lgsTarget?: string;
  customNotes?: string;
}

export async function generateStudyScheduleWithGemini(
  params: GenerateScheduleParams
): Promise<AISchedule> {
  const ai = getClient();
  const userGrade = params.grade || '8. Sınıf (LGS)';
  const userName = params.userName || 'Öğrenci';
  const resolvedStudyMode =
    params.studyMode || (userGrade.includes('8') ? 'LGS Hızlandırma' : 'Normal Okul Haftası');

  const promptText = `
Sen Türkiye Milli Eğitim Bakanlığı (MEB) Türkiye Yüzyılı Maarif Modeli (TYMM) Ortaokul Müfredatına tam hakim bir yapay zeka rehberlik öğretmenisin.
Öğrenci Adı: ${userName}
Sınıf Düzeyi: ${userGrade}
Çalışma Dönemi / Modu: ${resolvedStudyMode}

${
  params.timetableImageBase64
    ? 'Ekte öğrencinin okul ders programının fotoğrafı/görseli verilmiştir. Görseldeki gün ve ders saatlerini oku ve buna uygun çalışma planı çıkar.'
    : ''
}

Öğrencinin Okul Ders Programı:
"${params.timetableText || 'Pazartesi-Cuma günleri sabah 08:30 - 15:00 okul dersleri var. Hafta sonu serbest.'}"

Tercihler:
- Çalışma Modu: ${resolvedStudyMode}
- Tercih Edilen Saatler: ${
    params.preferredTimeSlots?.length ? params.preferredTimeSlots.join(', ') : 'Akşam (18:00 - 21:30)'
  }
- Günlük Çalışma Süresi: ${params.dailyStudyHours || 2.5} saat
- Pomodoro Düzeni: ${params.pomodoroDuration || '25 dk Ders + 5 dk Mola'}
- Öncelikli Dersler: ${
    params.weakSubjects?.length ? params.weakSubjects.join(', ') : 'Matematik, Fen Bilimleri'
  }
- Hedef ve Notlar: ${params.lgsTarget || params.customNotes || 'Konu Eksiklerini Tamamlama'}

${userGrade} Maarif Modeli Temalarından Bazıları:
${buildCurriculumSnapshot(userGrade)}

GÖREV:
Pazartesi'den Pazar'a 7 günlük dengeli bir çalışma programı oluştur. Peş peşe 2 aynı dersi koyma, seçili zaman dilimlerine uy ve mutlaka Türkiye Yüzyılı Maarif Modeli temaları / öğrenme çıktıları başlıklarını kullan. Yanıtı yalnızca geçerli JSON olarak döndür.
`;

  const input: any = params.timetableImageBase64
    ? [
        {
          type: 'image',
          mime_type: params.timetableImageMimeType || 'image/png',
          data: normalizeBase64(params.timetableImageBase64),
        },
        {
          type: 'text',
          text: promptText,
        },
      ]
    : promptText;

  try {
    const interaction = await ai.interactions.create({
      model: DEFAULT_GEMINI_MODEL,
      input,
      system_instruction:
        'Ortaokul öğrencileri için Türkiye Yüzyılı Maarif Modeli (TYMM) müfredatına tam uyumlu haftalık çalışma programları hazırlayan MEB uzmanısın. Yanıtı yalnızca geçerli JSON olarak döndür.',
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            programTitle: { type: 'string' },
            studentGrade: { type: 'string' },
            studyMode: { type: 'string' },
            summaryAdvice: { type: 'string' },
            totalWeeklyHours: { type: 'number' },
            pomodoroPattern: { type: 'string' },
            weeklyDays: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  dayName: { type: 'string' },
                  dailyMotivation: { type: 'string' },
                  timeSlots: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        timeRange: { type: 'string' },
                        subject: { type: 'string' },
                        mebTopic: { type: 'string' },
                        activityType: { type: 'string' },
                        durationMinutes: { type: 'number' },
                        badgeColor: { type: 'string' },
                      },
                      required: ['timeRange', 'subject', 'mebTopic', 'activityType', 'durationMinutes'],
                    },
                  },
                },
                required: ['dayName', 'dailyMotivation', 'timeSlots'],
              },
            },
            subjectBreakdown: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  subjectName: { type: 'string' },
                  weeklyHours: { type: 'number' },
                  focusedMebTopics: { type: 'array', items: { type: 'string' } },
                  importanceNotice: { type: 'string' },
                },
                required: ['subjectName', 'weeklyHours', 'focusedMebTopics'],
              },
            },
            lgsOrStudyTips: {
              type: 'array',
              items: { type: 'string' },
            },
          },
          required: [
            'programTitle',
            'studentGrade',
            'summaryAdvice',
            'totalWeeklyHours',
            'weeklyDays',
            'subjectBreakdown',
            'lgsOrStudyTips',
          ],
        },
      },
    });

    const parsed = parseJsonResponse<AISchedule>(interaction.output_text);
    if (!isValidSchedulePayload(parsed)) {
      throw new Error('Oluşturulan çalışma programı beklenmeyen bir biçimde geldi. Lütfen tekrar dene.');
    }
    return {
      ...parsed,
      studentGrade: parsed.studentGrade || userGrade,
      studyMode: parsed.studyMode || resolvedStudyMode,
      pomodoroPattern: parsed.pomodoroPattern || params.pomodoroDuration || '25 dk Ders + 5 dk Mola',
    };
  } catch (err) {
    throw mapGeminiError(err);
  }
}

export async function solveQuestionWithGemini(params: {
  grade: string;
  subject: string;
  studentNote?: string;
  imageBase64?: string;
  imageMimeType?: string;
}): Promise<{
  grade: string;
  detectedSubject: string;
  detectedTopic: string;
  gradeFitNote: string;
  extractedQuestion: string;
  hintBeforeSolution: string;
  steps: Array<{
    stepNumber: number;
    title: string;
    explanation: string;
    mathOrKeyExpression?: string;
  }>;
  finalAnswer: string;
  commonMistakeWarning: string;
}> {
  const ai = getClient();
  const targetGrade = Object.prototype.hasOwnProperty.call(SOLVER_GRADE_RULES, params.grade)
    ? params.grade
    : '7. Sınıf';
  const gradePedagogy = SOLVER_GRADE_RULES[targetGrade];
  const curriculumSnapshot = buildCurriculumSnapshot(targetGrade);

  const systemInstruction = `Sen okulGO platformunun Fotoğraflı Soru Çözüm Asistanısın.
Öğrencinin yüklediği soru fotoğrafını (ve varsa notunu) okuyup SADECE "${targetGrade}" seviyesine uygun yöntemlerle adım adım çözer ve öğretirsin.

${gradePedagogy}

${targetGrade} Güncel Maarif Modeli Temaları:
${curriculumSnapshot}

ÖNEMLİ KURALLAR:
1. Fotoğraftaki soruyu, şıkları, şekli/grafiği/tabloyu ve sayıları eksiksiz analiz et. Eğer görsel çok bulanık veya okunaksızsa bunu açıkça belirt.
2. Çözümü kesinlikle "${targetGrade}" müfredatının sınırları içinde tut. Üst sınıf teknikleri kullanma!
3. Eğer şıklar görünüyorsa doğru şıkkı (A/B/C/D) ve değerini net yaz; şıklar yoksa doğrudan doğru sonucu ver.
4. Yanıtı yalnızca geçerli JSON olarak döndür.`;

  const promptText = `Öğrenci Sınıf Seviyesi: ${targetGrade}
Ders Tercihi: ${params.subject === 'Otomatik Algıla' ? 'Fotoğraftan otomatik tespit et' : params.subject}
${params.studentNote ? `Öğrencinin Notu / Takıldığı Yer: "${params.studentNote}"` : 'Öğrencinin Notu: Yok (tüm soruyu baştan sona adım adım çöz)'}

Lütfen soruyu incele ve ${targetGrade} düzeyine uygun şekilde JSON alanlarıyla yanıtla.`;

  const input: any = params.imageBase64
    ? [
        {
          type: 'image',
          mime_type: params.imageMimeType || 'image/jpeg',
          data: normalizeBase64(params.imageBase64),
        },
        {
          type: 'text',
          text: promptText,
        },
      ]
    : promptText;

  try {
    const interaction = await ai.interactions.create({
      model: DEFAULT_GEMINI_MODEL,
      input,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            detectedSubject: { type: 'string' },
            detectedTopic: { type: 'string' },
            gradeFitNote: { type: 'string' },
            extractedQuestion: { type: 'string' },
            hintBeforeSolution: { type: 'string' },
            steps: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  stepNumber: { type: 'integer' },
                  title: { type: 'string' },
                  explanation: { type: 'string' },
                  mathOrKeyExpression: { type: 'string' },
                },
                required: ['stepNumber', 'title', 'explanation'],
              },
            },
            finalAnswer: { type: 'string' },
            commonMistakeWarning: { type: 'string' },
          },
          required: [
            'detectedSubject',
            'detectedTopic',
            'gradeFitNote',
            'extractedQuestion',
            'hintBeforeSolution',
            'steps',
            'finalAnswer',
            'commonMistakeWarning',
          ],
        },
      },
    });

    const parsed = parseJsonResponse<{
      detectedSubject?: string;
      detectedTopic?: string;
      gradeFitNote?: string;
      extractedQuestion?: string;
      hintBeforeSolution?: string;
      steps?: Array<{
        stepNumber?: number;
        title?: string;
        explanation?: string;
        mathOrKeyExpression?: string;
      }>;
      finalAnswer?: string;
      commonMistakeWarning?: string;
    }>(interaction.output_text);

    const steps = Array.isArray(parsed.steps)
      ? parsed.steps
          .filter((s) => s && (s.title || s.explanation))
          .map((s, idx) => ({
            stepNumber: typeof s.stepNumber === 'number' && s.stepNumber > 0 ? s.stepNumber : idx + 1,
            title: (s.title || `${idx + 1}. Adım`).trim(),
            explanation: (s.explanation || '').trim(),
            mathOrKeyExpression: s.mathOrKeyExpression ? s.mathOrKeyExpression.trim() : undefined,
          }))
      : [];

    return {
      grade: targetGrade,
      detectedSubject: (parsed.detectedSubject || 'Genel').trim(),
      detectedTopic: (parsed.detectedTopic || 'Konu Analizi').trim(),
      gradeFitNote: (parsed.gradeFitNote || `${targetGrade} seviyesine uygun yöntemle çözüldü.`).trim(),
      extractedQuestion: (parsed.extractedQuestion || '').trim(),
      hintBeforeSolution: (parsed.hintBeforeSolution || '').trim(),
      steps,
      finalAnswer: (parsed.finalAnswer || '').trim(),
      commonMistakeWarning: (parsed.commonMistakeWarning || '').trim(),
    };
  } catch (err) {
    throw mapGeminiError(err);
  }
}

export interface MistakePhotoAnalysis {
  grade: string;
  detectedSubject: string;
  detectedTopic: string;
  questionSummary: string;
  robiAdvice: string;
  recommendations: string[];
  hintSteps: string[];
  commonTrap: string;
  studyTip: string;
  quickAnswerCheck?: string;
}

export async function analyzeMistakePhotoWithGemini(params: {
  grade: string;
  subject?: string;
  studentNote?: string;
  imageBase64: string;
  imageMimeType?: string;
}): Promise<MistakePhotoAnalysis> {
  const ai = getClient();
  const targetGrade = Object.prototype.hasOwnProperty.call(SOLVER_GRADE_RULES, params.grade)
    ? params.grade
    : '7. Sınıf';
  const gradePedagogy = SOLVER_GRADE_RULES[targetGrade];
  const curriculumSnapshot = buildCurriculumSnapshot(targetGrade);

  const systemInstruction = `Sen okulGO platformunun sevimli ve zeki eğitim maskotu Robi'sin.
Bir öğrenci çözemediği bir sorunun fotoğrafını çekip "Hata Kutusu"na ekledi. Senin görevin bu fotoğrafı inceleyip öğrencinin soruyu kendi başına da anlayıp çözebilmesi için "Robi Analizi" hazırlamak ve ona net, cesaret verici öneriler sunmaktır.

${gradePedagogy}

${targetGrade} Güncel Maarif Modeli Temaları:
${curriculumSnapshot}

KURALLAR:
1. Fotoğraftaki soruyu, görseli, sayıları, grafiği ve şıkları dikkatle oku. Görsel bulanık veya eksikse bunu nazikçe belirt ve görünen kısımlardan yola çıkarak ne yapması gerektiğini söyle.
2. Önerilerini mutlaka "${targetGrade}" seviyesine uygun tut; üst sınıf formülleri kullanma.
3. "recommendations" alanında öğrenciye bu soruyu ve benzer soruları çözebilmesi için 3-4 somut, uygulanabilir öneri ver.
4. "hintSteps" alanında cevabı hemen ezbere söylemek yerine soruyu adım adım çözdürecek 2-4 yönlendirici ipucu adımı yaz.
5. "quickAnswerCheck" alanına öğrencinin kendi çözümünü kontrol edebilmesi için kısa nihai sonuç / doğru şık bilgisini yaz (eğer kesin hesaplanabiliyorsa).
6. Yanıtı yalnızca geçerli JSON olarak döndür.`;

  const promptText = `Öğrenci Sınıf Seviyesi: ${targetGrade}
Ders Seçimi: ${!params.subject || params.subject === 'Otomatik Algıla' ? 'Fotoğraftan otomatik tespit et' : params.subject}
${params.studentNote ? `Öğrencinin Notu / Takıldığı Yer: "${params.studentNote}"` : 'Öğrencinin Notu: Belirtilmedi'}

Lütfen bu Hata Kutusu sorusunu incele ve altında gösterilecek "Robi Analizi" JSON çıktısını üret.`;

  const input: any = [
    {
      type: 'image',
      mime_type: params.imageMimeType || 'image/jpeg',
      data: normalizeBase64(params.imageBase64),
    },
    {
      type: 'text',
      text: promptText,
    },
  ];

  try {
    const interaction = await ai.interactions.create({
      model: DEFAULT_GEMINI_MODEL,
      input,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            detectedSubject: { type: 'string' },
            detectedTopic: { type: 'string' },
            questionSummary: { type: 'string' },
            robiAdvice: { type: 'string' },
            recommendations: {
              type: 'array',
              items: { type: 'string' },
            },
            hintSteps: {
              type: 'array',
              items: { type: 'string' },
            },
            commonTrap: { type: 'string' },
            studyTip: { type: 'string' },
            quickAnswerCheck: { type: 'string' },
          },
          required: [
            'detectedSubject',
            'detectedTopic',
            'questionSummary',
            'robiAdvice',
            'recommendations',
            'hintSteps',
            'commonTrap',
            'studyTip',
          ],
        },
      },
    });

    const parsed = parseJsonResponse<{
      detectedSubject?: string;
      detectedTopic?: string;
      questionSummary?: string;
      robiAdvice?: string;
      recommendations?: string[];
      hintSteps?: string[];
      commonTrap?: string;
      studyTip?: string;
      quickAnswerCheck?: string;
    }>(interaction.output_text);

    return {
      grade: targetGrade,
      detectedSubject: (parsed.detectedSubject || params.subject || 'Genel').trim(),
      detectedTopic: (parsed.detectedTopic || 'Konu Analizi').trim(),
      questionSummary: (parsed.questionSummary || 'Soru görseli incelendi.').trim(),
      robiAdvice: (
        parsed.robiAdvice ||
        'Harika bir adım attın! Bu soruyu küçük parçalara ayırarak birlikte kolayca çözebiliriz.'
      ).trim(),
      recommendations: Array.isArray(parsed.recommendations)
        ? parsed.recommendations.map((r) => String(r).trim()).filter(Boolean)
        : [],
      hintSteps: Array.isArray(parsed.hintSteps)
        ? parsed.hintSteps.map((h) => String(h).trim()).filter(Boolean)
        : [],
      commonTrap: (parsed.commonTrap || 'Soru kökündeki olumsuz ifadelere ve birimlere dikkat et.').trim(),
      studyTip: (parsed.studyTip || 'Benzer 3 soruyu daha çözüp 2 gün sonra bu soruyu yeniden dene.').trim(),
      quickAnswerCheck: parsed.quickAnswerCheck ? parsed.quickAnswerCheck.trim() : undefined,
    };
  } catch (err) {
    throw mapGeminiError(err);
  }
}

export async function summarizeNoteWithGemini(params: {
  title?: string;
  subject?: string;
  content: string;
  grade?: string;
}): Promise<{
  summary: string;
  keyConcepts: Array<{ term: string; explanation: string }>;
  studyTips: string[];
}> {
  const ai = getClient();
  const userGrade = params.grade || 'Ortaokul';

  const prompt = `Aşağıdaki ${userGrade} düzeyindeki "${params.subject || 'Genel'}" dersi notunu incele:
Başlık: ${params.title || 'Ders Notu'}

Not İçeriği:
"""
${params.content.slice(0, 20000)}
"""

Görev:
1. Notun ana fikrini ve önemli bilgilerini 2-4 net cümlede anlaşılır şekilde özetle ("summary").
2. Notta geçen veya konuyla doğrudan bağlantılı en önemli 3 ila 7 kavramı/terimi ve kısa açıklamalarını çıkar ("keyConcepts").
3. Öğrencinin bu notu pekiştirmesi için 2-3 kısa çalışma önerisi ekle ("studyTips").`;

  try {
    const interaction = await ai.interactions.create({
      model: DEFAULT_GEMINI_MODEL,
      input: prompt,
      system_instruction:
        'Türkiye Yüzyılı Maarif Modeli (MEB) ortaokul müfredatına hakim bir eğitim asistanısın. Öğrencilerin ders notlarını akıcı Türkçe ile özetler ve önemli kavramları listelersin. Yanıtı yalnızca geçerli JSON olarak döndür.',
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: { type: 'string' },
            keyConcepts: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  term: { type: 'string' },
                  explanation: { type: 'string' },
                },
                required: ['term', 'explanation'],
              },
            },
            studyTips: { type: 'array', items: { type: 'string' } },
          },
          required: ['summary', 'keyConcepts', 'studyTips'],
        },
      },
    });

    const parsed = parseJsonResponse<{
      summary?: string;
      keyConcepts?: Array<{ term: string; explanation: string }>;
      studyTips?: string[];
    }>(interaction.output_text);

    return {
      summary: (parsed.summary || '').trim(),
      keyConcepts: Array.isArray(parsed.keyConcepts)
        ? parsed.keyConcepts.filter((k) => k && k.term && k.explanation)
        : [],
      studyTips: Array.isArray(parsed.studyTips)
        ? parsed.studyTips.filter((t) => typeof t === 'string' && t.trim().length > 0)
        : [],
    };
  } catch (err) {
    throw mapGeminiError(err);
  }
}

export async function generateTrialReportWithGemini(params: {
  userId: string;
  studentName?: string;
  examTitle: string;
  examDate: string;
  grade: string;
  targetScoreOrGoal?: string;
  subjectResults: TrialSubjectResult[];
  moodTags: string[];
  feelingsText: string;
  wishesText: string;
}): Promise<{
  report: TrialReportItem;
  savedSchedule: SavedScheduleItem;
}> {
  const ai = getClient();
  const targetGrade = Object.prototype.hasOwnProperty.call(SOLVER_GRADE_RULES, params.grade)
    ? params.grade
    : '8. Sınıf (LGS)';

  const normalizedSubjects = params.subjectResults.map((s) => {
    const correct = Math.max(0, Math.round(Number(s.correct) || 0));
    const wrong = Math.max(0, Math.round(Number(s.wrong) || 0));
    const blank = Math.max(0, Math.round(Number(s.blank) || 0));
    const questionCount = Math.max(correct + wrong + blank, Math.round(Number(s.questionCount) || 20));
    const net = Math.round((correct - wrong / 3) * 100) / 100;
    return {
      subject: s.subject,
      questionCount,
      correct,
      wrong,
      blank,
      net,
      topicNotes: s.topicNotes,
    };
  });

  const totalCorrect = normalizedSubjects.reduce((sum, s) => sum + s.correct, 0);
  const totalWrong = normalizedSubjects.reduce((sum, s) => sum + s.wrong, 0);
  const totalBlank = normalizedSubjects.reduce((sum, s) => sum + s.blank, 0);
  const totalQuestions = normalizedSubjects.reduce((sum, s) => sum + s.questionCount, 0);
  const totalNet = Math.round((totalCorrect - totalWrong / 3) * 100) / 100;
  const overallAccuracyPercent = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;

  const resultsSummaryLines = normalizedSubjects
    .map((s) => {
      const pct = Math.round((s.correct / Math.max(1, s.questionCount)) * 100);
      return `- ${s.subject}: ${s.correct} Doğru, ${s.wrong} Yanlış, ${s.blank} Boş (Toplam ${s.questionCount} soru · Net: ${s.net} · Başarı: %${pct})${s.topicNotes ? ` | Not: ${s.topicNotes}` : ''}`;
    })
    .join('\n');

  const systemInstruction = `Sen okulGO platformunun uzman LGS/Ortaokul Eğitim Koçu, Psikolojik Rehberlik Danışmanı ve Yapay Zekâ Çalışma Programı Planlayıcısısın.
Öğrencinin deneme sınavı sonuçlarını, hissettiklerini ve isteklerini değerlendirerek 3 kapsamlı çıktı üret:
1) Detaylı Deneme Analiz Raporu
2) Empatik & Uygulanabilir Tavsiye Raporu
3) Pazartesi'den Pazar'a 7 Günlük Haftalık Çalışma Programı

${targetGrade} Güncel Maarif Modeli Konu Çerçevesi:
${buildCurriculumSnapshot(targetGrade)}

ÖNEMLİ:
- weeklyDays dizisi mutlaka Pazartesi-Pazar 7 gün içermeli ve her gün en az 2 çalışma bloğu bulunmalıdır.
- Çıktıyı yalnızca geçerli JSON olarak döndür.`;

  const promptText = `Öğrenci: ${params.studentName || 'Öğrenci'}
Sınıf Seviyesi: ${targetGrade}
Deneme Adı: ${params.examTitle}
Deneme Tarihi: ${params.examDate}
${params.targetScoreOrGoal ? `Hedef: ${params.targetScoreOrGoal}` : ''}

GENEL DENEME ÖZETİ:
- Toplam Doğru: ${totalCorrect}
- Toplam Yanlış: ${totalWrong}
- Toplam Boş: ${totalBlank}
- Toplam Net: ${totalNet} / ${totalQuestions} soru (%${overallAccuracyPercent} isabet)

DERS BAZLI SONUÇLAR:
${resultsSummaryLines}

HİSSETTİKLERİ:
- Duygu Etiketleri: ${params.moodTags.length ? params.moodTags.join(', ') : 'Belirtilmedi'}
- Açıklama: ${params.feelingsText || 'Belirtilmedi'}

İSTEKLERİ:
${params.wishesText || 'Eksik konularımı kapatıp netlerimi yükseltecek dengeli bir program istiyorum.'}`;

  try {
    const interaction = await ai.interactions.create({
      model: DEFAULT_GEMINI_MODEL,
      input: promptText,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            reportSummary: { type: 'string' },
            strengths: { type: 'array', items: { type: 'string' } },
            priorityAreas: { type: 'array', items: { type: 'string' } },
            subjectAnalyses: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  subject: { type: 'string' },
                  status: { type: 'string' },
                  diagnosis: { type: 'string' },
                  recommendedAction: { type: 'string' },
                },
                required: ['subject', 'status', 'diagnosis', 'recommendedAction'],
              },
            },
            adviceReport: {
              type: 'object',
              properties: {
                empathyMessage: { type: 'string' },
                responseToFeelings: { type: 'string' },
                responseToWishes: { type: 'string' },
                recommendations: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      category: { type: 'string' },
                      title: { type: 'string' },
                      guidance: { type: 'string' },
                    },
                    required: ['category', 'title', 'guidance'],
                  },
                },
                motivationalClosing: { type: 'string' },
              },
              required: [
                'empathyMessage',
                'responseToFeelings',
                'responseToWishes',
                'recommendations',
                'motivationalClosing',
              ],
            },
            studySchedule: {
              type: 'object',
              properties: {
                programTitle: { type: 'string' },
                studentGrade: { type: 'string' },
                studyMode: { type: 'string' },
                summaryAdvice: { type: 'string' },
                totalWeeklyHours: { type: 'number' },
                pomodoroPattern: { type: 'string' },
                weeklyDays: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      dayName: { type: 'string' },
                      dailyMotivation: { type: 'string' },
                      timeSlots: {
                        type: 'array',
                        items: {
                          type: 'object',
                          properties: {
                            timeRange: { type: 'string' },
                            subject: { type: 'string' },
                            mebTopic: { type: 'string' },
                            activityType: { type: 'string' },
                            durationMinutes: { type: 'number' },
                          },
                          required: ['timeRange', 'subject', 'mebTopic', 'activityType', 'durationMinutes'],
                        },
                      },
                    },
                    required: ['dayName', 'dailyMotivation', 'timeSlots'],
                  },
                },
                subjectBreakdown: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      subjectName: { type: 'string' },
                      weeklyHours: { type: 'number' },
                      focusedMebTopics: { type: 'array', items: { type: 'string' } },
                    },
                    required: ['subjectName', 'weeklyHours', 'focusedMebTopics'],
                  },
                },
                lgsOrStudyTips: { type: 'array', items: { type: 'string' } },
              },
              required: [
                'programTitle',
                'studentGrade',
                'summaryAdvice',
                'totalWeeklyHours',
                'weeklyDays',
                'subjectBreakdown',
                'lgsOrStudyTips',
              ],
            },
          },
          required: ['reportSummary', 'strengths', 'priorityAreas', 'subjectAnalyses', 'adviceReport', 'studySchedule'],
        },
      },
    });

    const parsed = parseJsonResponse<any>(interaction.output_text);
    const now = new Date().toISOString();
    const reportId = `trial_${Date.now()}`;
    const scheduleId = `sch_${Date.now()}`;

    const subjectAnalyses = normalizedSubjects.map((s) => {
      const found = Array.isArray(parsed.subjectAnalyses)
        ? parsed.subjectAnalyses.find(
            (a: any) => a && typeof a.subject === 'string' && a.subject.toLowerCase().includes(s.subject.toLowerCase().slice(0, 4))
          )
        : null;
      const pct = Math.round((s.correct / Math.max(1, s.questionCount)) * 100);
      const rawStatus = String(found?.status || '');
      const status: 'Çok İyi' | 'Gelişime Açık' | 'Öncelikli Odak' =
        rawStatus.includes('Çok') || pct >= 80
          ? 'Çok İyi'
          : rawStatus.includes('Öncelik') || pct < 55
          ? 'Öncelikli Odak'
          : 'Gelişime Açık';
      return {
        subject: s.subject,
        net: s.net,
        accuracyPercent: pct,
        status,
        diagnosis: found?.diagnosis || `${s.subject} dersinde ${s.correct} doğru, ${s.wrong} yanlış ile ${s.net} net yaptın.`,
        recommendedAction: found?.recommendedAction || 'Yanlış soruların konularını kısaca tekrar edip pekiştirme testi çöz.',
      };
    });

    const rawSchedule = parsed.studySchedule || {};
    const schedule: AISchedule = {
      programTitle: rawSchedule.programTitle || `${params.examTitle} Gelişim Programı`,
      studentGrade: rawSchedule.studentGrade || targetGrade,
      studyMode: rawSchedule.studyMode || 'Deneme Sonrası Gelişim',
      summaryAdvice: rawSchedule.summaryAdvice || parsed.reportSummary || 'Deneme analizine özel haftalık plan.',
      totalWeeklyHours: Number(rawSchedule.totalWeeklyHours) || 14,
      pomodoroPattern: rawSchedule.pomodoroPattern || '25 dk Ders + 5 dk Mola',
      weeklyDays:
        Array.isArray(rawSchedule.weeklyDays) && rawSchedule.weeklyDays.length > 0
          ? rawSchedule.weeklyDays.map((d: any, i: number) => ({
              dayName: d?.dayName || WEEK_DAYS_TR[i % 7],
              dailyMotivation: d?.dailyMotivation || 'Adım adım ilerleyerek hedefine yaklaşıyorsun!',
              timeSlots: Array.isArray(d?.timeSlots) ? d.timeSlots : [],
            }))
          : WEEK_DAYS_TR.map((dayName) => ({
              dayName,
              dailyMotivation: 'Odaklanmış çalışma ile netlerin yükselir.',
              timeSlots: [],
            })),
      subjectBreakdown: Array.isArray(rawSchedule.subjectBreakdown) ? rawSchedule.subjectBreakdown : [],
      lgsOrStudyTips: Array.isArray(rawSchedule.lgsOrStudyTips) ? rawSchedule.lgsOrStudyTips : [],
    };

    const report: TrialReportItem = {
      id: reportId,
      userId: params.userId,
      examTitle: params.examTitle,
      examDate: params.examDate,
      grade: targetGrade,
      targetScoreOrGoal: params.targetScoreOrGoal,
      subjectResults: normalizedSubjects,
      totalQuestions,
      totalCorrect,
      totalWrong,
      totalBlank,
      totalNet,
      overallAccuracyPercent,
      moodTags: params.moodTags,
      feelingsText: params.feelingsText,
      wishesText: params.wishesText,
      reportSummary: parsed.reportSummary || '',
      strengths: Array.isArray(parsed.strengths) ? parsed.strengths : [],
      priorityAreas: Array.isArray(parsed.priorityAreas) ? parsed.priorityAreas : [],
      subjectAnalyses,
      adviceReport: {
        empathyMessage: parsed.adviceReport?.empathyMessage || '',
        responseToFeelings: parsed.adviceReport?.responseToFeelings || '',
        responseToWishes: parsed.adviceReport?.responseToWishes || '',
        recommendations: Array.isArray(parsed.adviceReport?.recommendations)
          ? parsed.adviceReport.recommendations
          : [],
        motivationalClosing: parsed.adviceReport?.motivationalClosing || '',
      },
      studySchedule: schedule,
      savedScheduleId: scheduleId,
      createdAt: now,
    };

    const savedSchedule: SavedScheduleItem = {
      id: scheduleId,
      userId: params.userId,
      title: schedule.programTitle,
      grade: targetGrade,
      createdAt: now,
      timetableData: {
        studyMode: schedule.studyMode,
        lgsTarget: params.targetScoreOrGoal,
      },
      aiSchedule: schedule,
    };

    return { report, savedSchedule };
  } catch (err) {
    throw mapGeminiError(err);
  }
}

export async function analyzeResourceLessonWithGemini(params: {
  grade: string;
  subjectHint: string;
  sourceLabel: string;
  focusNote?: string;
  rawText?: string;
  file?: File | null;
}): Promise<ResourceLessonPackage> {
  const ai = getClient();
  const targetGrade = Object.prototype.hasOwnProperty.call(SOLVER_GRADE_RULES, params.grade)
    ? params.grade
    : '7. Sınıf';

  let collectedText = (params.rawText || '').trim();
  const contentBlocks: Array<Record<string, unknown>> = [];

  if (params.file) {
    const mime = params.file.type || '';
    if (mime.startsWith('text/') || params.file.name.endsWith('.txt') || params.file.name.endsWith('.md')) {
      const txt = await params.file.text();
      collectedText = [collectedText, txt.slice(0, 24000)].filter(Boolean).join('\n\n');
    } else if (mime.startsWith('image/') || mime === 'application/pdf') {
      const buffer = await params.file.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      let binary = '';
      for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      const base64 = btoa(binary);
      contentBlocks.push({
        type: mime === 'application/pdf' ? 'document' : 'image',
        mime_type: mime,
        data: base64,
      });
    }
  }

  if (contentBlocks.length === 0 && collectedText.length < 20) {
    throw new Error(
      'Ders oluşturabilmem için lütfen bir PDF/görsel/metin dosyası yükle ya da en az birkaç cümlelik ders notu gir.'
    );
  }

  const systemInstruction = `Sen okulGO platformunun Yapay Zekâ Konu Anlatım Stüdyosu öğretmenisin.
Öğrencinin yüklediği ders kaynağını analiz edip okulGO interaktif Konu Anlatımı ders paketine dönüştürürsün.

${SOLVER_GRADE_RULES[targetGrade]}

${targetGrade} Güncel Maarif Modeli Temaları:
${buildCurriculumSnapshot(targetGrade)}

Yanıtı yalnızca geçerli JSON olarak döndür.`;

  const promptText = `Hedef Sınıf Seviyesi: ${targetGrade}
Ders İpucu: ${params.subjectHint === 'Otomatik Algıla' ? 'Kaynaktan otomatik tespit et' : params.subjectHint}
Kaynak Adı: ${params.sourceLabel}
${params.focusNote ? `Öğrencinin Özel Notu: "${params.focusNote}"` : ''}

${collectedText ? `KAYNAK METİN:\n"""\n${collectedText.slice(0, 24000)}\n"""\n` : 'Ekli PDF veya görsel dosyasını incele.'}

Lütfen bu kaynağı 4-6 bölüme ayırarak chapters, examTips (3-5), flashcards (4-6) ve quizQuestions (4-6) içeren kapsamlı bir ders paketi JSON olarak üret.`;

  contentBlocks.push({ type: 'text', text: promptText });

  try {
    const interaction = await ai.interactions.create({
      model: DEFAULT_GEMINI_MODEL,
      input: contentBlocks as any,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            detectedSubject: { type: 'string' },
            detectedTopic: { type: 'string' },
            gradeFitNote: { type: 'string' },
            estimatedMinutes: { type: 'integer' },
            overviewSummary: { type: 'string' },
            chapters: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  chapterNumber: { type: 'integer' },
                  timeLabel: { type: 'string' },
                  title: { type: 'string' },
                  summary: { type: 'string' },
                  teachingContent: { type: 'string' },
                  keyRuleOrFormula: { type: 'string' },
                  workedExample: {
                    type: 'object',
                    properties: {
                      title: { type: 'string' },
                      problem: { type: 'string' },
                      solution: { type: 'string' },
                    },
                    required: ['title', 'problem', 'solution'],
                  },
                },
                required: ['chapterNumber', 'timeLabel', 'title', 'summary', 'teachingContent', 'keyRuleOrFormula', 'workedExample'],
              },
            },
            examTips: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  term: { type: 'string' },
                  detail: { type: 'string' },
                },
                required: ['term', 'detail'],
              },
            },
            flashcards: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  front: { type: 'string' },
                  back: { type: 'string' },
                  hint: { type: 'string' },
                },
                required: ['front', 'back'],
              },
            },
            quizQuestions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  prompt: { type: 'string' },
                  options: { type: 'array', items: { type: 'string' } },
                  correctIndex: { type: 'integer' },
                  explanation: { type: 'string' },
                  difficultyLabel: { type: 'string' },
                },
                required: ['prompt', 'options', 'correctIndex', 'explanation'],
              },
            },
          },
          required: ['title', 'detectedSubject', 'detectedTopic', 'gradeFitNote', 'estimatedMinutes', 'overviewSummary', 'chapters', 'examTips', 'flashcards', 'quizQuestions'],
        },
      },
    });

    const parsed = parseJsonResponse<any>(interaction.output_text);
    const lessonId = `lesson_${Date.now()}`;

    return {
      id: lessonId,
      createdAt: new Date().toISOString(),
      sourceLabel: params.sourceLabel,
      grade: targetGrade,
      title: parsed.title || 'Yeni Ders Paketi',
      detectedSubject: parsed.detectedSubject || params.subjectHint || 'Genel',
      detectedTopic: parsed.detectedTopic || 'Konu Özeti',
      gradeFitNote: parsed.gradeFitNote || `${targetGrade} seviyesine uyarlandı.`,
      estimatedMinutes: Number(parsed.estimatedMinutes) || 12,
      overviewSummary: parsed.overviewSummary || '',
      chapters: Array.isArray(parsed.chapters)
        ? parsed.chapters.map((c: any, idx: number) => ({
            chapterNumber: Number(c?.chapterNumber) || idx + 1,
            timeLabel: c?.timeLabel || `${String(idx * 3).padStart(2, '0')}:00`,
            title: c?.title || `${idx + 1}. Bölüm`,
            summary: c?.summary || '',
            teachingContent: c?.teachingContent || '',
            keyRuleOrFormula: c?.keyRuleOrFormula || '',
            workedExample: {
              title: c?.workedExample?.title || 'Örnek Soru',
              problem: c?.workedExample?.problem || '',
              solution: c?.workedExample?.solution || '',
            },
          }))
        : [],
      examTips: Array.isArray(parsed.examTips) ? parsed.examTips : [],
      flashcards: Array.isArray(parsed.flashcards)
        ? parsed.flashcards.map((fc: any, idx: number) => ({
            id: `${lessonId}_fc_${idx}`,
            front: fc?.front || '',
            back: fc?.back || '',
            hint: fc?.hint || undefined,
          }))
        : [],
      quizQuestions: Array.isArray(parsed.quizQuestions)
        ? parsed.quizQuestions.map((q: any, idx: number) => ({
            id: `${lessonId}_q_${idx}`,
            prompt: q?.prompt || '',
            options: Array.isArray(q?.options) ? q.options : [],
            correctIndex: typeof q?.correctIndex === 'number' ? q.correctIndex : 0,
            explanation: q?.explanation || '',
            difficultyLabel: q?.difficultyLabel || 'Orta',
          }))
        : [],
    };
  } catch (err) {
    throw mapGeminiError(err);
  }
}

export async function extractAnswerKeyWithGemini(params: {
  imageBase64: string;
  imageMimeType: string;
  hintText?: string;
}): Promise<{
  bookTitle?: string;
  subject?: string;
  testNumber?: string;
  topicOverview?: string;
  items: Array<{ questionNumber: number; correctOption: 'A' | 'B' | 'C' | 'D'; topic?: string }>;
}> {
  const ai = getClient();
  const promptText = `Bu kitap cevap anahtarı görselini (veya PDF'ini) dikkatlice oku.
${params.hintText ? `Kullanıcı ipucu / hedef test: "${params.hintText}"` : 'Eğer birden fazla test varsa en belirgin / ilk testi çıkar.'}
Her soru için soru numarasını (questionNumber) ve doğru şıkkı (A, B, C veya D) JSON olarak döndür. Mümkünse bookTitle, subject, testNumber ve topicOverview alanlarını da doldur.`;

  try {
    const interaction = await ai.interactions.create({
      model: DEFAULT_GEMINI_MODEL,
      input: [
        {
          type: params.imageMimeType === 'application/pdf' ? 'document' : 'image',
          mime_type: params.imageMimeType || 'image/jpeg',
          data: normalizeBase64(params.imageBase64),
        },
        {
          type: 'text',
          text: promptText,
        },
      ] as any,
      system_instruction:
        'Türkçe test kitaplarının cevap anahtarlarını okuyup düzenli JSON olarak çıkaran uzman bir optik asistansın. Yanıtı yalnızca geçerli JSON olarak döndür.',
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            bookTitle: { type: 'string' },
            subject: { type: 'string' },
            testNumber: { type: 'string' },
            topicOverview: { type: 'string' },
            items: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  questionNumber: { type: 'integer' },
                  correctOption: { type: 'string' },
                  topic: { type: 'string' },
                },
                required: ['questionNumber', 'correctOption'],
              },
            },
          },
          required: ['items'],
        },
      },
    });

    const parsed = parseJsonResponse<{
      bookTitle?: string;
      subject?: string;
      testNumber?: string;
      topicOverview?: string;
      items?: Array<{ questionNumber?: number; correctOption?: string; topic?: string }>;
    }>(interaction.output_text);

    const items: Array<{ questionNumber: number; correctOption: 'A' | 'B' | 'C' | 'D'; topic?: string }> = [];
    if (Array.isArray(parsed.items)) {
      for (const it of parsed.items) {
        const opt = String(it?.correctOption || '').trim().toUpperCase();
        const qNum = Number(it?.questionNumber);
        if (!Number.isFinite(qNum) || qNum <= 0 || !['A', 'B', 'C', 'D'].includes(opt)) {
          continue;
        }
        items.push({
          questionNumber: Math.round(qNum),
          correctOption: opt as 'A' | 'B' | 'C' | 'D',
          ...(typeof it?.topic === 'string' && it.topic.trim() ? { topic: it.topic.trim() } : {}),
        });
      }
      items.sort((a, b) => a.questionNumber - b.questionNumber);
    }

    return {
      bookTitle: parsed.bookTitle?.trim() || undefined,
      subject: parsed.subject?.trim() || undefined,
      testNumber: parsed.testNumber?.trim() || undefined,
      topicOverview: parsed.topicOverview?.trim() || undefined,
      items,
    };
  } catch (err) {
    throw mapGeminiError(err);
  }
}

export interface HandwritingCorrectionResult {
  detectedSubject: string;
  rawText: string;
  correctedText: string;
  corrections: Array<{ original: string; corrected: string; reason: string }>;
  readabilityNote: string;
}

export async function recognizeAndPolishHandwritingWithGemini(params: {
  imageBase64: string;
  imageMimeType?: string;
  subjectHint?: string;
  grade?: string;
}): Promise<HandwritingCorrectionResult> {
  const ai = getClient();
  const targetGrade = params.grade || '7. Sınıf';
  const subjectText =
    params.subjectHint && params.subjectHint !== 'Genel' ? params.subjectHint : 'Görselden otomatik algıla';

  const systemInstruction = `Sen okulGO platformunun Türkçe El Yazısı Tanıma ve Otomatik Düzeltme uzmanısın.
Öğrencinin tablet/telefon ekranına yazdığı el yazısı notlarını veya defter fotoğrafını dikkatlice okuyup:
1. Yazılan metni harfi harfine oku ("rawText"). Matematiksel formülleri, üslü/köklü ifadeleri (x², √, ÷, ≠, π), kesirleri ve madde işaretlerini koru.
2. Yazım hatalarını, eksik Türkçe karakterleri (ç, ğ, ı, İ, ö, ş, ü), bozuk noktalama işaretlerini, devrik/yarım kelimeleri ve büyük-küçük harf hatalarını otomatik düzeltip tertemiz, düzenli bir ders notuna çevir ("correctedText").
3. Yaptığın en önemli düzeltmeleri kısa liste halinde yaz ("corrections": [{ original, corrected, reason }]).
4. Eğer el yazısının bazı bölümleri okunamadıysa veya boşsa bunu nazikçe "readabilityNote" alanında belirt.
5. Yanıtı yalnızca geçerli JSON olarak döndür.`;

  const promptText = `Öğrenci Sınıf Seviyesi: ${targetGrade}
Ders İpucu: ${subjectText}

Ekteki el yazısı görselini oku, yazım ve Türkçe karakter hatalarını otomatik düzelt ve temiz bir ders notu olarak JSON biçiminde döndür.`;

  try {
    const interaction = await ai.interactions.create({
      model: DEFAULT_GEMINI_MODEL,
      input: [
        {
          type: 'image',
          mime_type: params.imageMimeType || 'image/png',
          data: normalizeBase64(params.imageBase64),
        },
        {
          type: 'text',
          text: promptText,
        },
      ] as any,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            detectedSubject: { type: 'string' },
            rawText: { type: 'string' },
            correctedText: { type: 'string' },
            corrections: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  original: { type: 'string' },
                  corrected: { type: 'string' },
                  reason: { type: 'string' },
                },
                required: ['original', 'corrected', 'reason'],
              },
            },
            readabilityNote: { type: 'string' },
          },
          required: ['detectedSubject', 'rawText', 'correctedText', 'corrections', 'readabilityNote'],
        },
      },
    });

    const parsed = parseJsonResponse<{
      detectedSubject?: string;
      rawText?: string;
      correctedText?: string;
      corrections?: Array<{ original?: string; corrected?: string; reason?: string }>;
      readabilityNote?: string;
    }>(interaction.output_text);

    return {
      detectedSubject: (parsed.detectedSubject || params.subjectHint || 'Genel').trim(),
      rawText: (parsed.rawText || '').trim(),
      correctedText: (parsed.correctedText || parsed.rawText || '').trim(),
      corrections: Array.isArray(parsed.corrections)
        ? parsed.corrections
            .filter((c) => c && c.original && c.corrected)
            .slice(0, 12)
            .map((c) => ({
              original: String(c.original).trim(),
              corrected: String(c.corrected).trim(),
              reason: String(c.reason || 'Yazım / Türkçe karakter düzeltmesi').trim(),
            }))
        : [],
      readabilityNote: (parsed.readabilityNote || 'El yazısı başarıyla okundu ve düzeltildi.').trim(),
    };
  } catch (err) {
    throw mapGeminiError(err);
  }
}

export interface NoteTopicAnalysisResult {
  detectedSubject: string;
  detectedTopic: string;
  gradeAlignment: string;
  masteryLevel: 'Başlangıç' | 'Gelişiyor' | 'İyi' | 'Çok İyi';
  masteryScore: number;
  topicOverview: string;
  keyPoints: Array<{ heading: string; detail: string }>;
  missingGaps: string[];
  examTips: string[];
  quickQuiz: Array<{
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>;
  studyPlan: string[];
  generatedAt: string;
}

export async function analyzeNoteTopicWithRobiGemini(params: {
  title?: string;
  subject?: string;
  content?: string;
  handwritingImageBase64?: string | null;
  handwritingImageMimeType?: string;
  grade?: string;
}): Promise<NoteTopicAnalysisResult> {
  const ai = getClient();
  const targetGrade = Object.prototype.hasOwnProperty.call(SOLVER_GRADE_RULES, params.grade || '')
    ? (params.grade as string)
    : '7. Sınıf';
  const gradePedagogy = SOLVER_GRADE_RULES[targetGrade];
  const curriculumSnapshot = buildCurriculumSnapshot(targetGrade);

  const trimmedContent = (params.content || '').trim();
  const hasImage = Boolean(params.handwritingImageBase64);
  if (!hasImage && trimmedContent.length < 10) {
    throw new Error(
      'Konu analizi yapabilmem için lütfen biraz ders notu yaz ya da el yazısı tuvaline not al.'
    );
  }

  const systemInstruction = `Sen Robi'sin — okulGO platformunun sevimli, enerjik ve uzman yapay zeka konu analiz koçusun.
Öğrencinin aldığı ders notunu (yazılı metin ve/veya el yazısı tuvali görseli) MEB Türkiye Yüzyılı Maarif Modeli (TYMM) açısından analiz et.

${gradePedagogy}

${targetGrade} Güncel Maarif Modeli Temalarından Bazıları:
${curriculumSnapshot}

GÖREVİN:
1. Notun ait olduğu dersi ("detectedSubject") ve tam konu/tema başlığını ("detectedTopic") belirle.
2. Notun ${targetGrade} seviyesine ve müfredata uyumunu kısa açıkla ("gradeAlignment").
3. Notun kapsayıcılığını 0-100 arasında puanla ("masteryScore") ve seviyeyi seç ("Başlangıç" | "Gelişiyor" | "İyi" | "Çok İyi").
4. Öğrenciye sıcak, motive edici bir dille genel konu değerlendirmesi yaz ("topicOverview").
5. Konunun en kritik 3-5 öğrenme noktasını çıkar ("keyPoints": [{ heading, detail }]).
6. Notta eksik kalmış ama yazılıda veya LGS'de mutlaka sorulan noktaları belirt ("missingGaps": 2-4 madde).
7. Sınavda dikkat edilmesi gereken tuzakları ve püf noktaları yaz ("examTips": 2-4 madde).
8. Konuyu pekiştirmek için tam 3 adet çoktan seçmeli mini test sorusu hazırla ("quickQuiz": [{ question, options (4 şık), correctIndex (0-3), explanation }]).
9. Öğrencinin hemen uygulayabileceği 3 somut çalışma adımı ver ("studyPlan").
10. Yanıtı yalnızca geçerli JSON olarak döndür.`;

  const promptText = `Not Başlığı: ${params.title || 'Ders Notu'}
Ders Seçimi: ${params.subject || 'Genel'}
Sınıf Seviyesi: ${targetGrade}

${trimmedContent ? `YAZILI NOT İÇERİĞİ:\n"""\n${trimmedContent.slice(0, 18000)}\n"""` : 'Yazılı metin girilmedi; lütfen ekli el yazısı görselini analiz et.'}

${hasImage ? 'Ekte öğrencinin el yazısı notu da yer alıyor; görseldeki başlık, formül, şekil ve notları da analize dahil et.' : ''}`;

  const inputBlocks: any = hasImage
    ? [
        {
          type: 'image',
          mime_type: params.handwritingImageMimeType || 'image/png',
          data: normalizeBase64(params.handwritingImageBase64!),
        },
        {
          type: 'text',
          text: promptText,
        },
      ]
    : promptText;

  try {
    const interaction = await ai.interactions.create({
      model: DEFAULT_GEMINI_MODEL,
      input: inputBlocks,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            detectedSubject: { type: 'string' },
            detectedTopic: { type: 'string' },
            gradeAlignment: { type: 'string' },
            masteryLevel: { type: 'string' },
            masteryScore: { type: 'integer' },
            topicOverview: { type: 'string' },
            keyPoints: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  heading: { type: 'string' },
                  detail: { type: 'string' },
                },
                required: ['heading', 'detail'],
              },
            },
            missingGaps: { type: 'array', items: { type: 'string' } },
            examTips: { type: 'array', items: { type: 'string' } },
            quickQuiz: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  question: { type: 'string' },
                  options: { type: 'array', items: { type: 'string' } },
                  correctIndex: { type: 'integer' },
                  explanation: { type: 'string' },
                },
                required: ['question', 'options', 'correctIndex', 'explanation'],
              },
            },
            studyPlan: { type: 'array', items: { type: 'string' } },
          },
          required: [
            'detectedSubject',
            'detectedTopic',
            'gradeAlignment',
            'masteryLevel',
            'masteryScore',
            'topicOverview',
            'keyPoints',
            'missingGaps',
            'examTips',
            'quickQuiz',
            'studyPlan',
          ],
        },
      },
    });

    const parsed = parseJsonResponse<any>(interaction.output_text);
    const rawScore = Math.max(0, Math.min(100, Math.round(Number(parsed.masteryScore) || 65)));
    const levelRaw = String(parsed.masteryLevel || '');
    const masteryLevel: 'Başlangıç' | 'Gelişiyor' | 'İyi' | 'Çok İyi' =
      levelRaw.includes('Çok') || rawScore >= 85
        ? 'Çok İyi'
        : levelRaw.includes('İyi') || rawScore >= 70
        ? 'İyi'
        : levelRaw.includes('Baş') || rawScore < 45
        ? 'Başlangıç'
        : 'Gelişiyor';

    const quickQuiz = Array.isArray(parsed.quickQuiz)
      ? parsed.quickQuiz
          .filter(
            (q: any) =>
              q &&
              typeof q.question === 'string' &&
              Array.isArray(q.options) &&
              q.options.length >= 2
          )
          .slice(0, 4)
          .map((q: any) => {
            const opts = q.options.slice(0, 4).map((o: any) => String(o).trim());
            const idx = Math.max(0, Math.min(opts.length - 1, Math.round(Number(q.correctIndex) || 0)));
            return {
              question: q.question.trim(),
              options: opts,
              correctIndex: idx,
              explanation: String(q.explanation || '').trim(),
            };
          })
      : [];

    return {
      detectedSubject: String(parsed.detectedSubject || params.subject || 'Genel').trim(),
      detectedTopic: String(parsed.detectedTopic || params.title || 'Konu Analizi').trim(),
      gradeAlignment: String(
        parsed.gradeAlignment || `${targetGrade} MEB Maarif Modeli seviyesine uygun.`
      ).trim(),
      masteryLevel,
      masteryScore: rawScore,
      topicOverview: String(parsed.topicOverview || '').trim(),
      keyPoints: Array.isArray(parsed.keyPoints)
        ? parsed.keyPoints
            .filter((k: any) => k && k.heading && k.detail)
            .slice(0, 6)
            .map((k: any) => ({
              heading: String(k.heading).trim(),
              detail: String(k.detail).trim(),
            }))
        : [],
      missingGaps: Array.isArray(parsed.missingGaps)
        ? parsed.missingGaps.map((g: any) => String(g).trim()).filter(Boolean).slice(0, 5)
        : [],
      examTips: Array.isArray(parsed.examTips)
        ? parsed.examTips.map((t: any) => String(t).trim()).filter(Boolean).slice(0, 5)
        : [],
      quickQuiz,
      studyPlan: Array.isArray(parsed.studyPlan)
        ? parsed.studyPlan.map((s: any) => String(s).trim()).filter(Boolean).slice(0, 5)
        : [],
      generatedAt: new Date().toISOString(),
    };
  } catch (err) {
    throw mapGeminiError(err);
  }
}

export type HandwritingFontId = 'caveat' | 'patrick' | 'pangolin' | 'itim' | 'shantell';

export interface HandwritingFontOption {
  id: HandwritingFontId;
  label: string;
  cssFamily: string;
  styleNote: string;
  sizeFactor: number; // visual x-height balance for canvas rendering
}

export const HANDWRITING_FONT_OPTIONS: HandwritingFontOption[] = [
  {
    id: 'caveat',
    label: 'Caveat',
    cssFamily: '"Caveat", cursive',
    styleNote: 'Doğal eğik ve akıcı el yazısı',
    sizeFactor: 1.24,
  },
  {
    id: 'patrick',
    label: 'Patrick Hand',
    cssFamily: '"Patrick Hand", cursive',
    styleNote: 'Düzenli, dik ve okunaklı defter yazısı',
    sizeFactor: 1.04,
  },
  {
    id: 'pangolin',
    label: 'Pangolin',
    cssFamily: '"Pangolin", cursive',
    styleNote: 'Hafif köşeli, uzun öğrenci yazısı',
    sizeFactor: 0.96,
  },
  {
    id: 'itim',
    label: 'Itim',
    cssFamily: '"Itim", cursive',
    styleNote: 'Yumuşak, yuvarlak ve dolgun el yazısı',
    sizeFactor: 1.02,
  },
  {
    id: 'shantell',
    label: 'Shantell Sans',
    cssFamily: '"Shantell Sans", cursive',
    styleNote: 'Kalın uçlu, enerjik kalem yazısı',
    sizeFactor: 0.94,
  },
];

export interface LiveHandwritingMatchResult {
  rawWord: string;
  correctedText: string;
  matchedFontId: HandwritingFontId;
  fontMatchReason: string;
  wasSpellCorrected: boolean;
  confidence: number;
  isDrawingOnly: boolean;
}

export async function recognizeLiveWordAndMatchFontWithGemini(params: {
  imageBase64: string;
  imageMimeType?: string;
  subjectHint?: string;
  grade?: string;
  needFontMatch?: boolean;
  currentFontId?: HandwritingFontId;
  surroundingText?: string;
}): Promise<LiveHandwritingMatchResult> {
  const ai = getClient();
  const targetGrade = params.grade || '7. Sınıf';
  const subjectHint = params.subjectHint && params.subjectHint !== 'Genel' ? params.subjectHint : 'Genel';
  const needFont = params.needFontMatch !== false;

  const fontGuide = HANDWRITING_FONT_OPTIONS.map(
    (f) => `- "${f.id}" (${f.label}): ${f.styleNote}`
  ).join('\n');

  const systemInstruction = `Sen Robi Notes'un gerçek zamanlı El Yazısı Algılama, Yazım Düzeltme ve En Yakın Font Eşleştirme motorusun.
Öğrencinin tablet/kalemle az önce yazdığı tek bir kelimeyi, kısa ifadeyi veya satırı inceleyeceksin.

GÖREVİN:
1. Eğer görsel yazı değil de sadece ok, kutu, daire, karalama veya çizim/şekil ise "isDrawingOnly": true döndür ve "correctedText": "" bırak.
2. Yazı varsa önce harfi harfine oku ("rawWord"). Türkçe karakterleri (ç, ğ, ı, İ, ö, ş, ü), sayıları ve matematik sembollerini (+, -, ×, ÷, =, x², √, π) dikkatle tanı.
3. Kelimedeki yazım/eksik harf/Türkçe karakter hatalarını ve yarım/bozuk harfleri düzelt ("correctedText"). Eğer bir düzeltme yaptıysan "wasSpellCorrected": true yap.
4. Öğrencinin gerçek el yazısına (eğim, yuvarlaklık, kalınlık, harf aralığı, düzenlilik) EN YAKIN font ID'sini yalnızca şu listeden seç ("matchedFontId"):
${fontGuide}
5. Neden o fontu seçtiğini tek kısa Türkçe cümleyle yaz ("fontMatchReason").
6. Güven skorunu 0-100 arası tam sayı ver ("confidence").
7. Yanıtı yalnızca geçerli JSON olarak döndür.`;

  const promptText = `Sınıf Seviyesi: ${targetGrade}
Ders İpucu: ${subjectHint}
${params.surroundingText ? `Önceki yazılan bağlam: "${params.surroundingText.slice(-180)}"` : ''}
${!needFont && params.currentFontId ? `Mevcut seçili font: "${params.currentFontId}" (görseldeki yazı belirgin şekilde farklı değilse bu fontu koruyabilirsin).` : 'Lütfen öğrencinin el yazısına en yakın fontu belirle.'}

Görseldeki son yazılan kelimeyi/satırı algıla, gerekiyorsa yazımını düzelt ve en yakın fontla JSON olarak döndür.`;

  try {
    const interaction = await ai.interactions.create({
      model: DEFAULT_GEMINI_MODEL,
      input: [
        {
          type: 'image',
          mime_type: params.imageMimeType || 'image/png',
          data: normalizeBase64(params.imageBase64),
        },
        {
          type: 'text',
          text: promptText,
        },
      ] as any,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'minimal' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            isDrawingOnly: { type: 'boolean' },
            rawWord: { type: 'string' },
            correctedText: { type: 'string' },
            wasSpellCorrected: { type: 'boolean' },
            matchedFontId: { type: 'string' },
            fontMatchReason: { type: 'string' },
            confidence: { type: 'integer' },
          },
          required: [
            'isDrawingOnly',
            'rawWord',
            'correctedText',
            'wasSpellCorrected',
            'matchedFontId',
            'fontMatchReason',
            'confidence',
          ],
        },
      },
    });

    const parsed = parseJsonResponse<any>(interaction.output_text);
    const allowedIds = HANDWRITING_FONT_OPTIONS.map((f) => f.id);
    const rawFontId = String(parsed.matchedFontId || '').trim().toLowerCase() as HandwritingFontId;
    const matchedFontId: HandwritingFontId = allowedIds.includes(rawFontId)
      ? rawFontId
      : params.currentFontId || 'patrick';

    return {
      isDrawingOnly: Boolean(parsed.isDrawingOnly),
      rawWord: String(parsed.rawWord || '').trim(),
      correctedText: String(parsed.correctedText || parsed.rawWord || '').trim(),
      wasSpellCorrected: Boolean(parsed.wasSpellCorrected),
      matchedFontId,
      fontMatchReason: String(
        parsed.fontMatchReason || 'El yazısının eğimi ve yuvarlaklığına göre eşleştirildi.'
      ).trim(),
      confidence: Math.max(0, Math.min(100, Math.round(Number(parsed.confidence) || 85))),
    };
  } catch (err) {
    throw mapGeminiError(err);
  }
}



