import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  AISchedule,
  GameReportPayload,
  OpticalAnalysisReport,
  ResourceLessonPackage,
  TrialReportItem,
  User,
} from '../types';
import { MistakeEntry } from './mistakeBox';

let cachedRegularFontBase64: string | null = null;
let cachedBoldFontBase64: string | null = null;
let cachedRobiPngDataUrl: string | null = null;

const ROBI_ASPECT_RATIO = 443 / 398; // public/assets/robi-mascot.png is 398x443

async function ensureRobiImageDataUrl(): Promise<string | null> {
  if (cachedRobiPngDataUrl) return cachedRobiPngDataUrl;
  try {
    const res = await fetch('/assets/robi-mascot.png');
    if (!res.ok) throw new Error('Robi mascot image fetch failed');
    const b64 = arrayBufferToBase64(await res.arrayBuffer());
    cachedRobiPngDataUrl = `data:image/png;base64,${b64}`;
    return cachedRobiPngDataUrl;
  } catch (err) {
    console.warn('Robi image load failed, falling back to vector mascot:', err);
    return null;
  }
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  const chunks: string[] = [];
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const sub = bytes.subarray(i, i + chunkSize);
    chunks.push(String.fromCharCode.apply(null, Array.from(sub)));
  }
  return btoa(chunks.join(''));
}

async function ensureTurkishFonts(doc: jsPDF): Promise<boolean> {
  try {
    if (!cachedRegularFontBase64) {
      const regRes = await fetch('/fonts/LiberationSans-Regular.ttf');
      if (!regRes.ok) throw new Error('Regular font fetch failed');
      cachedRegularFontBase64 = arrayBufferToBase64(await regRes.arrayBuffer());
    }
    if (!cachedBoldFontBase64) {
      const boldRes = await fetch('/fonts/LiberationSans-Bold.ttf');
      if (!boldRes.ok) throw new Error('Bold font fetch failed');
      cachedBoldFontBase64 = arrayBufferToBase64(await boldRes.arrayBuffer());
    }

    doc.addFileToVFS('LiberationSans-Regular.ttf', cachedRegularFontBase64);
    doc.addFont('LiberationSans-Regular.ttf', 'LiberationSans', 'normal');

    doc.addFileToVFS('LiberationSans-Bold.ttf', cachedBoldFontBase64);
    doc.addFont('LiberationSans-Bold.ttf', 'LiberationSans', 'bold');

    doc.setFont('LiberationSans', 'normal');
    return true;
  } catch (err) {
    console.warn('Turkish TTF font load failed, falling back to helvetica:', err);
    return false;
  }
}

function trToAscii(text: string | undefined | null): string {
  if (!text) return '';
  return String(text)
    .replace(/ğ/g, 'g')
    .replace(/Ğ/g, 'G')
    .replace(/ü/g, 'u')
    .replace(/Ü/g, 'U')
    .replace(/ş/g, 's')
    .replace(/Ş/g, 'S')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'I')
    .replace(/ö/g, 'o')
    .replace(/Ö/g, 'O')
    .replace(/ç/g, 'c')
    .replace(/Ç/g, 'C')
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"');
}

// Google Material 3 Expressive — okulGO Blue Tonal PDF Tokens
const M3_PDF = {
  primary: [13, 132, 255] as [number, number, number],          // #0D84FF
  primaryDark: [0, 53, 117] as [number, number, number],        // #003575
  primaryDeep: [11, 79, 168] as [number, number, number],       // #0B4FA8
  primaryMid: [37, 99, 235] as [number, number, number],        // #2563EB
  primaryContainer: [211, 231, 255] as [number, number, number],// #D3E7FF
  primarySoft: [227, 239, 255] as [number, number, number],     // #E3EFFF
  surfaceLow: [237, 242, 250] as [number, number, number],      // #EDF2FA
  surfaceContainer: [229, 237, 248] as [number, number, number],// #E5EDF8
  outline: [207, 217, 232] as [number, number, number],         // #CFD9E8
  outlineStrong: [168, 199, 238] as [number, number, number],   // #A8C7EE
  ink: [16, 27, 45] as [number, number, number],                // #101B2D
  inkVariant: [68, 82, 104] as [number, number, number],        // #445268
};

// Draws a crisp vector rounded-corner scalloped polygon emblem for PDF exports
function drawM3RoundedPoly(
  doc: jsPDF,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  lobes: number,
  fillRgb: [number, number, number],
  rotationOffset = 0,
  strokeRgb?: [number, number, number],
  strokeWidth = 0.25
) {
  const safeLobes = Math.max(4, Math.round(lobes));
  const totalSteps = safeLobes * 8;
  const midR = (outerR + innerR) / 2;
  const amp = (outerR - innerR) / 2;
  const points: Array<[number, number]> = [];

  for (let i = 0; i < totalSteps; i++) {
    const theta = (i / totalSteps) * Math.PI * 2 + rotationOffset;
    const wave = Math.cos(safeLobes * (theta - rotationOffset));
    const r = midR + amp * wave;
    points.push([cx + Math.cos(theta) * r, cy + Math.sin(theta) * r]);
  }

  const start = points[0];
  const relSegments: Array<[number, number]> = [];
  for (let i = 1; i < points.length; i++) {
    relSegments.push([points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]]);
  }

  doc.setFillColor(fillRgb[0], fillRgb[1], fillRgb[2]);
  if (strokeRgb) {
    doc.setDrawColor(strokeRgb[0], strokeRgb[1], strokeRgb[2]);
    doc.setLineWidth(strokeWidth);
    doc.lines(relSegments, start[0], start[1], [1, 1], 'FD', true);
  } else {
    doc.lines(relSegments, start[0], start[1], [1, 1], 'F', true);
  }
}

// Harmonious okulGO Blue / Azure / Indigo / Cobalt M3 tonal subject accents
function getSubjectRgb(subjectName: string): [number, number, number] {
  const s = (subjectName || '').toLowerCase();
  if (s.includes('matematik')) return [13, 132, 255]; // okulGO Primary Blue
  if (s.includes('fen')) return [2, 132, 199]; // Azure 600
  if (s.includes('türkçe') || s.includes('turkce')) return [37, 99, 235]; // Royal Blue
  if (s.includes('inkılap') || s.includes('sosyal') || s.includes('tarih')) return [29, 78, 216]; // Cobalt
  if (s.includes('ingilizce') || s.includes('dil')) return [14, 165, 233]; // Sky Blue
  if (s.includes('din')) return [59, 130, 246]; // Bright Blue
  return [67, 97, 238]; // Harmonious Periwinkle Indigo
}

// Printer-friendly harmonious okulGO Material 3 Expressive blue-tonal weekday palette
const DAY_THEME_PALETTE: Array<{
  header: [number, number, number];
  tint: [number, number, number];
  border: [number, number, number];
}> = [
  { header: [13, 132, 255], tint: [237, 242, 250], border: [200, 219, 244] }, // Pazartesi - okulGO Blue
  { header: [2, 132, 199], tint: [236, 245, 252], border: [194, 222, 246] },  // Salı - Azure
  { header: [37, 99, 235], tint: [238, 242, 252], border: [199, 216, 245] },  // Çarşamba - Royal Blue
  { header: [14, 116, 179], tint: [235, 244, 250], border: [192, 219, 240] }, // Perşembe - Steel Sky
  { header: [29, 78, 216], tint: [237, 241, 251], border: [197, 212, 244] },  // Cuma - Cobalt
  { header: [59, 130, 246], tint: [238, 244, 252], border: [201, 220, 246] }, // Cumartesi - Bright Blue
  { header: [11, 79, 168], tint: [235, 241, 249], border: [194, 211, 238] },  // Pazar - Deep Azure
];

// Draws a fallback vector Robi mascot if PNG fetch is unavailable offline
function drawVectorRobiFallback(doc: jsPDF, cx: number, cy: number, sizeMm: number) {
  const s = sizeMm / 10;
  // Antennae
  doc.setDrawColor(13, 132, 255);
  doc.setLineWidth(0.75 * s);
  doc.line(cx - 1.4 * s, cy - 2.6 * s, cx - 2.3 * s, cy - 4.3 * s);
  doc.line(cx + 1.4 * s, cy - 2.6 * s, cx + 2.3 * s, cy - 4.3 * s);

  // Body
  doc.setFillColor(0, 53, 117);
  doc.roundedRect(cx - 3.8 * s, cy - 2.8 * s, 7.6 * s, 7.0 * s, 2.6 * s, 2.6 * s, 'F');
  doc.setFillColor(13, 132, 255);
  doc.roundedRect(cx - 3.3 * s, cy - 2.4 * s, 6.6 * s, 6.0 * s, 2.2 * s, 2.2 * s, 'F');

  // Eyes & smile
  doc.setFillColor(255, 255, 255);
  doc.circle(cx - 1.3 * s, cy + 0.3 * s, 0.72 * s, 'F');
  doc.circle(cx + 1.3 * s, cy + 0.3 * s, 0.72 * s, 'F');
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(0.45 * s);
  doc.line(cx - 1.1 * s, cy + 1.9 * s, cx, cy + 2.3 * s);
  doc.line(cx, cy + 2.3 * s, cx + 1.1 * s, cy + 1.9 * s);
}

// Stamps Robi mascot centered at (cx, cy) on a Material 3 Expressive rounded polygon badge
function drawRobiMascotInPdf(
  doc: jsPDF,
  robiDataUrl: string | null,
  cx: number,
  cy: number,
  widthMm: number,
  haloRgb: [number, number, number] | null = M3_PDF.primaryContainer
) {
  const heightMm = widthMm * ROBI_ASPECT_RATIO;
  if (haloRgb) {
    const outerR = Math.max(widthMm, heightMm) * 0.62;
    drawM3RoundedPoly(doc, cx, cy, outerR, outerR * 0.87, 12, haloRgb, -Math.PI / 12);
  }
  if (robiDataUrl) {
    try {
      doc.addImage(robiDataUrl, 'PNG', cx - widthMm / 2, cy - heightMm / 2, widthMm, heightMm, 'robi', 'FAST');
      return;
    } catch {
      // Fallback below
    }
  }
  drawVectorRobiFallback(doc, cx, cy, widthMm);
}

// Draws a crisp vector rocket emblem inside an M3 Expressive rounded polygon backdrop
function drawVectorRocket(doc: jsPDF, cx: number, cy: number, scale = 1) {
  drawM3RoundedPoly(doc, cx, cy, 6.6 * scale, 5.7 * scale, 12, M3_PDF.primaryContainer, -Math.PI / 12);

  // Exhaust Flame (Soft Sky Blue -> Azure for cohesive monochrome-blue harmony)
  doc.setFillColor(125, 211, 252);
  doc.triangle(
    cx - 1.4 * scale,
    cy + 3.2 * scale,
    cx + 1.4 * scale,
    cy + 3.2 * scale,
    cx,
    cy + 6.0 * scale,
    'F'
  );

  // Left & Right Fins (Azure)
  doc.setFillColor(2, 132, 199);
  doc.triangle(
    cx - 2.0 * scale,
    cy + 0.5 * scale,
    cx - 2.0 * scale,
    cy + 3.4 * scale,
    cx - 4.2 * scale,
    cy + 4.0 * scale,
    'F'
  );
  doc.triangle(
    cx + 2.0 * scale,
    cy + 0.5 * scale,
    cx + 2.0 * scale,
    cy + 3.4 * scale,
    cx + 4.2 * scale,
    cy + 4.0 * scale,
    'F'
  );

  // Main Rocket Body (okulGO Blue)
  doc.setFillColor(13, 132, 255);
  doc.roundedRect(cx - 2.1 * scale, cy - 2.4 * scale, 4.2 * scale, 5.8 * scale, 1.5 * scale, 1.5 * scale, 'F');

  // Nose Cone (Deep Blue)
  doc.setFillColor(0, 53, 117);
  doc.triangle(
    cx - 2.1 * scale,
    cy - 1.8 * scale,
    cx + 2.1 * scale,
    cy - 1.8 * scale,
    cx,
    cy - 5.2 * scale,
    'F'
  );

  // Porthole Window
  doc.setFillColor(255, 255, 255);
  doc.circle(cx, cy - 0.3 * scale, 1.25 * scale, 'F');
  doc.setFillColor(56, 189, 248);
  doc.circle(cx, cy - 0.3 * scale, 0.85 * scale, 'F');
}

// Draws Material 3 Expressive printer-friendly tonal header card with rounded-polygon Robi badge
function drawBluePrinterHeader(
  doc: jsPDF,
  pageWidth: number,
  margin: number,
  fontName: string,
  title: string,
  subtitle: string,
  rightTitle: string,
  rightSub: string,
  robiDataUrl?: string | null
) {
  const usableWidth = pageWidth - margin * 2;
  const headerY = 5;
  const headerH = 19.5;

  // Expressive tonal container (low ink usage, crisp print contrast)
  doc.setFillColor(...M3_PDF.surfaceLow);
  doc.setDrawColor(...M3_PDF.outline);
  doc.setLineWidth(0.35);
  doc.roundedRect(margin, headerY, usableWidth, headerH, 4.2, 4.2, 'FD');

  // Subtle decorative rounded polygon emblem on the right side (stays cleanly inside header bounds)
  drawM3RoundedPoly(
    doc,
    pageWidth - margin - 52,
    headerY + headerH / 2,
    6.4,
    5.6,
    8,
    M3_PDF.primarySoft,
    Math.PI / 8
  );

  // Left vertical rounded pill accent strip
  doc.setFillColor(...M3_PDF.primary);
  doc.roundedRect(margin + 1.6, headerY + 3.2, 1.5, headerH - 6.4, 0.75, 0.75, 'F');

  const showRobi = robiDataUrl !== undefined;
  if (showRobi) {
    drawRobiMascotInPdf(doc, robiDataUrl, margin + 10.2, headerY + 9.8, 10.2, M3_PDF.primaryContainer);
  } else {
    drawVectorRocket(doc, margin + 10.0, headerY + 9.8, 1.0);
  }

  // OKULGO full-pill brand badge
  doc.setFillColor(...M3_PDF.primary);
  doc.roundedRect(margin + 19.0, headerY + 3.6, 20.5, 5.6, 2.8, 2.8, 'F');
  doc.setFont(fontName, 'bold');
  doc.setFontSize(7.6);
  doc.setTextColor(255, 255, 255);
  doc.text('OKULGO', margin + 29.25, headerY + 7.4, { align: 'center' });

  // Title
  doc.setFont(fontName, 'bold');
  doc.setFontSize(11.6);
  doc.setTextColor(...M3_PDF.primaryDark);
  const maxChars = pageWidth > 250 ? 60 : 40;
  const clippedTitle = title.length > maxChars ? title.slice(0, maxChars - 3) + '...' : title;
  doc.text(clippedTitle, margin + 42.0, headerY + 8.0);

  // Subtitle
  doc.setFont(fontName, 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...M3_PDF.inkVariant);
  const maxSub = pageWidth > 250 ? 115 : 74;
  const clippedSub = subtitle.length > maxSub ? subtitle.slice(0, maxSub - 3) + '...' : subtitle;
  doc.text(clippedSub, margin + 19.0, headerY + 15.2);

  // Right Tonal Info Pill
  const maxRightLen = Math.max(rightTitle.length, rightSub.length);
  const pillW = Math.min(pageWidth > 250 ? 52 : 43, Math.max(33, maxRightLen * 1.68 + 8));
  const pillX = pageWidth - margin - pillW - 3.0;
  const pillY = headerY + 3.1;
  const pillH = headerH - 6.2;

  doc.setFillColor(...M3_PDF.primaryContainer);
  doc.setDrawColor(...M3_PDF.outlineStrong);
  doc.setLineWidth(0.22);
  doc.roundedRect(pillX, pillY, pillW, pillH, 3.3, 3.3, 'FD');

  const rightCenterX = pillX + pillW / 2;
  doc.setFont(fontName, 'bold');
  doc.setFontSize(7.8);
  doc.setTextColor(...M3_PDF.primaryDark);
  doc.text(rightTitle, rightCenterX, pillY + 5.2, { align: 'center' });

  doc.setFont(fontName, 'normal');
  doc.setFontSize(6.9);
  doc.setTextColor(...M3_PDF.primaryDeep);
  doc.text(rightSub, rightCenterX, pillY + 10.2, { align: 'center' });
}

export async function exportScheduleToPDF(
  schedule: AISchedule,
  user: User
): Promise<void> {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const [hasTurkishFont, robiDataUrl] = await Promise.all([
    ensureTurkishFonts(doc),
    ensureRobiImageDataUrl(),
  ]);
  const fontName = hasTurkishFont ? 'LiberationSans' : 'helvetica';
  const txt = (val: string | undefined | null) => (hasTurkishFont ? String(val || '') : trToAscii(val));

  const pageWidth = doc.internal.pageSize.getWidth(); // 297
  const pageHeight = doc.internal.pageSize.getHeight(); // 210
  const margin = 10;
  const usableWidth = pageWidth - margin * 2; // 277

  // =====================================================================
  // SAYFA 1: ROBİ EŞLİĞİNDE YAZICI DOSTU 7 GÜNLÜK ÇALIŞMA PLANLAYICISI
  // =====================================================================
  drawBluePrinterHeader(
    doc,
    pageWidth,
    margin,
    fontName,
    txt(schedule.programTitle || 'Yeni Nesil Haftalık Çalışma Programı'),
    txt(`Öğrenci: ${user.name || 'Ortaokul Öğrencisi'}  ·  Sınıf: ${schedule.studentGrade || user.grade}`),
    txt(schedule.studyMode || 'Maarif Modeli Plan'),
    txt(`Tarih: ${new Date().toLocaleDateString('tr-TR')}`),
    robiDataUrl
  );

  // 4-Column KPI Bento Row (Each KPI card features a Robi corner badge)
  const kpiY = 27.5;
  const kpiGap = 3;
  const kpiW = (usableWidth - kpiGap * 3) / 4;
  const kpiH = 14.5;

  const topSubjects = (schedule.subjectBreakdown || [])
    .slice(0, 2)
    .map((s) => s.subjectName)
    .join(', ');

  const kpiCards = [
    {
      label: 'HAFTALIK HEDEF',
      value: `${schedule.totalWeeklyHours || 18} Saat`,
      accent: M3_PDF.primary,
      bg: M3_PDF.surfaceLow,
    },
    {
      label: 'POMODORO RİTMİ',
      value: schedule.pomodoroPattern || '25 dk + 5 dk Mola',
      accent: [2, 132, 199] as [number, number, number],
      bg: M3_PDF.primarySoft,
    },
    {
      label: 'ÇALIŞMA MODU',
      value: schedule.studyMode || 'Normal Okul Haftası',
      accent: M3_PDF.primaryMid,
      bg: M3_PDF.surfaceLow,
    },
    {
      label: 'ÖNCELİKLİ DERSLER',
      value: topSubjects || 'Matematik, Fen Bilimleri',
      accent: M3_PDF.primaryDeep,
      bg: M3_PDF.primarySoft,
    },
  ];

  kpiCards.forEach((card, idx) => {
    const cx = margin + idx * (kpiW + kpiGap);
    doc.setFillColor(card.bg[0], card.bg[1], card.bg[2]);
    doc.setDrawColor(...M3_PDF.outline);
    doc.setLineWidth(0.3);
    doc.roundedRect(cx, kpiY, kpiW, kpiH, 3.2, 3.2, 'FD');

    doc.setFillColor(card.accent[0], card.accent[1], card.accent[2]);
    doc.roundedRect(cx + 3.2, kpiY + 2.4, 13, 1.4, 0.7, 0.7, 'F');

    // Mini Robi mascot inside M3 rounded polygon on right of each KPI card
    drawRobiMascotInPdf(doc, robiDataUrl, cx + kpiW - 6.0, kpiY + 7.2, 6.4, M3_PDF.primaryContainer);

    doc.setFont(fontName, 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(card.accent[0], card.accent[1], card.accent[2]);
    doc.text(txt(card.label), cx + 3.2, kpiY + 6.9);

    doc.setFontSize(8.6);
    doc.setTextColor(...M3_PDF.ink);
    const valText = txt(card.value);
    const clippedVal = valText.length > 26 ? valText.slice(0, 23) + '...' : valText;
    doc.text(clippedVal, cx + 3.2, kpiY + 12.1);
  });

  // 7-Day Kanban Grid (y = 45 .. 181.5, leaving generous bottom space for Robi tips)
  const gridY = 45;
  const gridH = 136.5;
  const colGap = 2.5;
  const colW = (usableWidth - colGap * 6) / 7;
  const days = (schedule.weeklyDays || []).slice(0, 7);

  days.forEach((day, dIdx) => {
    const x = margin + dIdx * (colW + colGap);
    const palette = DAY_THEME_PALETTE[dIdx % DAY_THEME_PALETTE.length];

    // Column Frame
    doc.setFillColor(palette.tint[0], palette.tint[1], palette.tint[2]);
    doc.setDrawColor(palette.border[0], palette.border[1], palette.border[2]);
    doc.setLineWidth(0.32);
    doc.roundedRect(x, gridY, colW, gridH, 3.4, 3.4, 'FD');

    // Material 3 Expressive Day Header with rounded polygon Robi emblem
    doc.setFillColor(palette.header[0], palette.header[1], palette.header[2]);
    doc.roundedRect(x, gridY, colW, 8.8, 3.4, 3.4, 'F');
    doc.rect(x, gridY + 5.2, colW, 3.6, 'F');

    drawRobiMascotInPdf(doc, robiDataUrl, x + colW - 4.8, gridY + 4.4, 5.1, M3_PDF.primaryContainer);

    doc.setFont(fontName, 'bold');
    doc.setFontSize(8.1);
    doc.setTextColor(255, 255, 255);
    doc.text(txt(day.dayName), x + (colW - 6.5) / 2, gridY + 5.8, { align: 'center' });

    const slots = (day.timeSlots || []).slice(0, 5);
    const innerPad = 1.8;
    const cardW = colW - innerPad * 2;
    const availH = gridH - 12;
    const slotGap = 2.0;
    const cardH = Math.min(
      26,
      (availH - (Math.max(slots.length, 1) - 1) * slotGap) / Math.max(slots.length, 3)
    );

    slots.forEach((slot, sIdx) => {
      const sy = gridY + 10.4 + sIdx * (cardH + slotGap);
      const sx = x + innerPad;
      const rgb = getSubjectRgb(slot.subject);

      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(...M3_PDF.outline);
      doc.setLineWidth(0.26);
      doc.roundedRect(sx, sy, cardW, cardH, 2.4, 2.4, 'FD');

      // Left Color Accent Pill Strip
      doc.setFillColor(rgb[0], rgb[1], rgb[2]);
      doc.roundedRect(sx + 0.9, sy + 2.0, 1.3, cardH - 4.0, 0.65, 0.65, 'F');

      // Time Range & Checkbox
      doc.setFont(fontName, 'bold');
      doc.setFontSize(6.3);
      doc.setTextColor(...M3_PDF.inkVariant);
      doc.text(txt(slot.timeRange), sx + 3.4, sy + 4.1);

      doc.setDrawColor(...M3_PDF.primary);
      doc.setLineWidth(0.3);
      doc.roundedRect(sx + cardW - 4.5, sy + 1.9, 2.7, 2.7, 0.8, 0.8, 'S');

      // Subject Title
      doc.setFont(fontName, 'bold');
      doc.setFontSize(7.3);
      doc.setTextColor(rgb[0], rgb[1], rgb[2]);
      const subjRaw = txt(slot.subject);
      const subjText = subjRaw.length > 18 ? subjRaw.slice(0, 16) + '..' : subjRaw;
      doc.text(subjText, sx + 3.4, sy + 8.2);

      // MEB Topic
      doc.setFont(fontName, 'normal');
      doc.setFontSize(6.2);
      doc.setTextColor(...M3_PDF.ink);
      const topicLines = doc.splitTextToSize(txt(slot.mebTopic), cardW - 5.2).slice(0, 2);
      doc.text(topicLines, sx + 3.4, sy + 11.9);

      // Bottom Activity & Duration
      doc.setFont(fontName, 'bold');
      doc.setFontSize(5.7);
      doc.setTextColor(...M3_PDF.inkVariant);
      const actRaw = txt(slot.activityType);
      const actText = actRaw.length > 14 ? actRaw.slice(0, 12) + '..' : actRaw;
      doc.text(`${actText} · ${slot.durationMinutes} dk`, sx + 3.4, sy + cardH - 2.0);
    });
  });

  // Page 1 Bottom Tips Strip with single Robi Mascot on M3 rounded polygon (y = 183.5 .. 201.5)
  doc.setFillColor(...M3_PDF.surfaceLow);
  doc.setDrawColor(...M3_PDF.outline);
  doc.setLineWidth(0.35);
  doc.roundedRect(margin, 183.5, usableWidth, 18, 3.6, 3.6, 'FD');

  drawRobiMascotInPdf(doc, robiDataUrl, margin + 10.2, 192.5, 11.0, M3_PDF.primaryContainer);

  doc.setFont(fontName, 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(29, 78, 216);
  doc.text(txt("ROBİ'DEN HAFTALIK BAŞARI VE ÇALIŞMA İPUÇLARI"), margin + 19, 188.4);

  const p1BottomTips = [
    '1) Her blok sonunda 5 dk özet çıkar ve sağ üst kutucuğu işaretle; günlük serini koru!',
    '2) Peş peşe aynı dersi koymak yerine sayısal ve sözel dersleri sırayla çalışarak zihnini dinç tut.',
    '3) Yanlış çözdüğün soruları beklemeden okulGO Hata Kutusu ve Fotoğraflı Soru Çözücü ile incele.',
  ];
  doc.setFont(fontName, 'normal');
  doc.setFontSize(7.1);
  doc.setTextColor(30, 41, 59);
  p1BottomTips.forEach((tipLine, idx) => {
    doc.text(txt(tipLine), margin + 19, 192.6 + idx * 3.6);
  });

  // Page 1 Footer
  doc.setFont(fontName, 'normal');
  doc.setFontSize(7.4);
  doc.setTextColor(59, 130, 246);
  doc.text(
    txt('okulGO AI · Robi Rehberliğinde Haftalık Çalışma Programı · Kutucukları işaretlemeyi unutma!'),
    margin,
    pageHeight - 4.2
  );
  doc.setTextColor(100, 116, 139);
  doc.text('Sayfa 1 / 2', pageWidth - margin, pageHeight - 4.2, { align: 'right' });

  // =====================================================================
  // SAYFA 2: MEB KONU ANALİZİ, SORU TAKİP ÇİZELGESİ & ROBİ STRATEJİLERİ
  // =====================================================================
  doc.addPage('a4', 'landscape');

  drawBluePrinterHeader(
    doc,
    pageWidth,
    margin,
    fontName,
    txt(`${user.name || 'Öğrenci'} · Maarif Modeli Konu Analizi ve Soru Takip Çizelgesi`),
    txt('Yazıcı Dostu Robi Planlayıcı · Haftalık Tema Dağılımı & Soru Çetelesi'),
    txt('HEDEF TAKİP'),
    txt(`${schedule.studentGrade || user.grade}`),
    robiDataUrl
  );

  let p2Y = 27.5;
  const adviceText = txt(
    schedule.summaryAdvice ||
      'Disiplinli tekrar ve düzenli soru çözümü başarıyı garantiler.'
  );
  doc.setFont(fontName, 'normal');
  doc.setFontSize(8.3);
  const adviceLines = doc.splitTextToSize(adviceText, usableWidth - 22).slice(0, 3);
  const adviceH = Math.max(15.5, adviceLines.length * 4.2 + 7.5);

  doc.setFillColor(239, 246, 255);
  doc.setDrawColor(147, 197, 253);
  doc.roundedRect(margin, p2Y, usableWidth, adviceH, 2.5, 2.5, 'FD');

  drawRobiMascotInPdf(doc, robiDataUrl, margin + 8.5, p2Y + adviceH / 2, 9.8, [255, 255, 255]);

  doc.setFont(fontName, 'bold');
  doc.setFontSize(8);
  doc.setTextColor(29, 78, 216);
  doc.text(txt("ROBİ & OKULGO REHBERLİK ÖZETİ"), margin + 17, p2Y + 5.2);

  doc.setFont(fontName, 'normal');
  doc.setFontSize(8.1);
  doc.setTextColor(30, 41, 59);
  doc.text(adviceLines, margin + 17, p2Y + 9.8);

  p2Y += adviceH + 4.5;

  const halfW = (usableWidth - 6) / 2;
  const breakdownBoxH = 77;

  // LEFT CARD: Subject Progress Bars
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(191, 219, 254);
  doc.roundedRect(margin, p2Y, halfW, breakdownBoxH, 2.5, 2.5, 'FD');

  drawRobiMascotInPdf(doc, robiDataUrl, margin + halfW - 6.5, p2Y + 5.2, 6.4, [239, 246, 255]);

  doc.setFont(fontName, 'bold');
  doc.setFontSize(9.2);
  doc.setTextColor(30, 58, 138);
  doc.text(txt('Maarif Modeli Ders Bazlı Haftalık Dağılım'), margin + 4, p2Y + 6.3);

  const breakdownList = (schedule.subjectBreakdown || []).slice(0, 6);
  const maxHours = Math.max(1, ...breakdownList.map((b) => b.weeklyHours || 1));

  breakdownList.forEach((sb, idx) => {
    const ry = p2Y + 11.2 + idx * 10.6;
    const rgb = getSubjectRgb(sb.subjectName);
    const barMaxW = 36;
    const barW = Math.max(4, ((sb.weeklyHours || 1) / maxHours) * barMaxW);

    doc.setFont(fontName, 'bold');
    doc.setFontSize(7.9);
    doc.setTextColor(15, 23, 42);
    doc.text(txt(sb.subjectName), margin + 4, ry + 3);

    doc.setFillColor(241, 245, 249);
    doc.roundedRect(margin + 46, ry + 0.5, barMaxW, 3, 1, 1, 'F');
    doc.setFillColor(rgb[0], rgb[1], rgb[2]);
    doc.roundedRect(margin + 46, ry + 0.5, barW, 3, 1, 1, 'F');

    doc.setFont(fontName, 'bold');
    doc.setFontSize(7.4);
    doc.setTextColor(rgb[0], rgb[1], rgb[2]);
    doc.text(`${sb.weeklyHours} sa`, margin + 84, ry + 3);

    doc.setFont(fontName, 'normal');
    doc.setFontSize(6.7);
    doc.setTextColor(71, 85, 105);
    const topicsStr = txt((sb.focusedMebTopics || []).slice(0, 2).join(' · '));
    const clippedTopics = topicsStr.length > 74 ? topicsStr.slice(0, 71) + '...' : topicsStr;
    doc.text(clippedTopics, margin + 4, ry + 7.2);
  });

  // RIGHT CARD: Question Tracker
  const rightX = margin + halfW + 6;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(191, 219, 254);
  doc.roundedRect(rightX, p2Y, halfW, breakdownBoxH, 2.5, 2.5, 'FD');

  drawRobiMascotInPdf(doc, robiDataUrl, rightX + halfW - 6.5, p2Y + 5.2, 6.4, [239, 246, 255]);

  doc.setFont(fontName, 'bold');
  doc.setFontSize(9.2);
  doc.setTextColor(30, 58, 138);
  doc.text(txt('Günlük Soru & Paragraf Takip Çizelgesi'), rightX + 4, p2Y + 6.3);

  const trackerRows = [
    ['Pazartesi', '____ / 20', '____ soru', '[  ] Evet', ''],
    ['Salı', '____ / 20', '____ soru', '[  ] Evet', ''],
    ['Çarşamba', '____ / 20', '____ soru', '[  ] Evet', ''],
    ['Perşembe', '____ / 20', '____ soru', '[  ] Evet', ''],
    ['Cuma', '____ / 20', '____ soru', '[  ] Evet', ''],
    ['Cumartesi', '____ / 20', '____ soru', '[  ] Evet', ''],
    ['Pazar', '____ / 20', '____ soru', '[  ] Evet', ''],
  ].map((row) => row.map((c) => txt(c)));

  autoTable(doc, {
    startY: p2Y + 9.2,
    margin: { left: rightX + 3.5, right: margin + 3.5 },
    tableWidth: halfW - 7,
    head: [[txt('Gün'), txt('Paragraf'), txt('Sayısal/Diğer'), txt('Tekrar'), txt('Kitap (Sayfa)')]],
    body: trackerRows,
    theme: 'grid',
    headStyles: {
      fillColor: [37, 99, 235],
      textColor: 255,
      fontSize: 7.1,
      fontStyle: 'bold',
      font: fontName,
    },
    styles: {
      fontSize: 7.1,
      cellPadding: 1.6,
      font: fontName,
      textColor: [51, 65, 85],
    },
    alternateRowStyles: {
      fillColor: [240, 249, 255],
    },
    columnStyles: {
      0: { cellWidth: 23, fontStyle: 'bold' },
      1: { cellWidth: 24 },
      2: { cellWidth: 28 },
      3: { cellWidth: 22 },
      4: { cellWidth: 'auto' },
    },
  });

  // Bottom Section: Study Tips Bento (with Robi mascots on every card!)
  const tipsY = p2Y + breakdownBoxH + 4.5;
  const fallbackTips = [
    'Her akşam 20 paragraf sorusu çözerek okuduğunu anlama ve yorumlama hızını kalıcı olarak artır.',
    'Konu çalıştıktan hemen sonra en az 15 pekiştirme sorusu çöz; ertesi gün 10 dakika hızlı tekrar yap.',
    'Yanlış yaptığın soruları kesip deftere veya okulGO Hata Kutusu’na ekle, hafta sonu yeniden çöz.',
    'Pomodoro molalarında ekrandan uzaklaşıp su iç ve esneme hareketi yap; bir sonraki bloğa taze başla.',
  ];
  const rawTips = (schedule.lgsOrStudyTips || []).filter(Boolean);
  const tips = (rawTips.length >= 4 ? rawTips : [...rawTips, ...fallbackTips]).slice(0, 4);

  drawRobiMascotInPdf(doc, robiDataUrl, margin + 4.2, tipsY - 1.2, 6.2, [219, 234, 254]);
  doc.setFont(fontName, 'bold');
  doc.setFontSize(9.2);
  doc.setTextColor(30, 58, 138);
  doc.text(txt("ROBİ'DEN BAŞARI VE SINAV İPUÇLARI"), margin + 9.5, tipsY);

  const tipW = (usableWidth - 5) / 2;
  const tipH = 16.5;
  const tipAccents: [number, number, number][] = [
    [37, 99, 235],
    [14, 165, 233],
    [8, 145, 178],
    [5, 150, 105],
  ];

  tips.forEach((tip, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const tx = margin + col * (tipW + 5);
    const ty = tipsY + 3 + row * (tipH + 2.5);
    const accent = tipAccents[idx % tipAccents.length];

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(191, 219, 254);
    doc.roundedRect(tx, ty, tipW, tipH, 2, 2, 'FD');

    doc.setFillColor(accent[0], accent[1], accent[2]);
    doc.roundedRect(tx + 3, ty + 3.2, 7, 7, 1.5, 1.5, 'F');
    doc.setFont(fontName, 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(255, 255, 255);
    doc.text(`0${idx + 1}`, tx + 6.5, ty + 8.0, { align: 'center' });

    // Robi helper mascot in top-right of each tip card
    drawRobiMascotInPdf(doc, robiDataUrl, tx + tipW - 6.5, ty + 8.2, 7.2, [239, 246, 255]);

    doc.setFont(fontName, 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(30, 41, 59);
    const tipLines = doc.splitTextToSize(txt(tip), tipW - 24).slice(0, 3);
    doc.text(tipLines, tx + 12.2, ty + 5.7);
  });

  // Explicit Bottom Motivational Footer Strip on Page 2
  const p2BottomBarY = Math.min(pageHeight - 17.5, tipsY + 3 + 2 * (tipH + 2.5) + 1.5);
  if (p2BottomBarY < pageHeight - 9) {
    doc.setFillColor(239, 246, 255);
    doc.setDrawColor(147, 197, 253);
    doc.setLineWidth(0.32);
    doc.roundedRect(margin, p2BottomBarY, usableWidth, 10.5, 2, 2, 'FD');
    drawRobiMascotInPdf(doc, robiDataUrl, margin + 7, p2BottomBarY + 5.2, 6.8, [255, 255, 255]);
    doc.setFont(fontName, 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(29, 78, 216);
    doc.text(
      txt("ROBİ'NİN ALTIN KURALI: Kısa ama her gün düzenli çalışmak, haftada bir gün saatlerce çalışmaktan daha kalıcıdır!"),
      pageWidth / 2,
      p2BottomBarY + 6.4,
      { align: 'center' }
    );
  }

  doc.setFont(fontName, 'normal');
  doc.setFontSize(7.4);
  doc.setTextColor(59, 130, 246);
  doc.text(txt('okulGO AI · Robi Rehberliğinde Yazıcı Dostu Yeni Nesil Çalışma Programı'), margin, pageHeight - 4.2);
  doc.setTextColor(100, 116, 139);
  doc.text('Sayfa 2 / 2', pageWidth - margin, pageHeight - 4.2, { align: 'right' });

  const filename = `okulGO_${trToAscii(user.name || 'Ogrenci').replace(/\s+/g, '_')}_YeniNesil_Program.pdf`;
  doc.save(filename);
}

// =========================================================================
// YAZICI DOSTU + RENKLİ PROGRAM ŞABLONU PDF'İ (BOL ROBİ GÖRSELLİ & İPUÇLU)
// =========================================================================
export async function exportTemplateToPDF(selectedGrade = '8. Sınıf (LGS)'): Promise<void> {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const [hasTurkishFont, robiDataUrl] = await Promise.all([
    ensureTurkishFonts(doc),
    ensureRobiImageDataUrl(),
  ]);
  const fontName = hasTurkishFont ? 'LiberationSans' : 'helvetica';
  const txt = (val: string | undefined | null) => (hasTurkishFont ? String(val || '') : trToAscii(val));

  const pageWidth = doc.internal.pageSize.getWidth(); // 297
  const pageHeight = doc.internal.pageSize.getHeight(); // 210
  const margin = 10;
  const usableWidth = pageWidth - margin * 2; // 277

  // SAYFA 1: YAZICI DOSTU HAFTALIK ŞABLON
  drawBluePrinterHeader(
    doc,
    pageWidth,
    margin,
    fontName,
    txt('Yeni Nesil Haftalık Ders & Çalışma Şablonu'),
    txt(`Sınıf: ${selectedGrade}  ·  Ad Soyad: ________________________  ·  Hafta: ___ / ___ / 2026`),
    txt('YAZICI DOSTU ŞABLON'),
    txt('Robi Rehber · A4 Yatay'),
    robiDataUrl
  );

  // 7-Column Colorful & Printer-Friendly Blank Grid
  const gridY = 27.5;
  const gridH = 143;
  const colGap = 2.5;
  const colW = (usableWidth - colGap * 6) / 7;
  const days = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];

  const slotBadges: Array<{
    label: string;
    bg: [number, number, number];
    fg: [number, number, number];
    bar: [number, number, number];
  }> = [
    { label: '1. Etüt / Ders', bg: [211, 231, 255], fg: [0, 53, 117], bar: [13, 132, 255] },
    { label: '2. Etüt / Ders', bg: [220, 237, 255], fg: [3, 85, 150], bar: [2, 132, 199] },
    { label: '3. Etüt / Ders', bg: [227, 239, 255], fg: [29, 78, 216], bar: [37, 99, 235] },
    { label: '4. Etüt / Ders', bg: [229, 237, 248], fg: [11, 79, 168], bar: [59, 130, 246] },
  ];

  days.forEach((dayName, dIdx) => {
    const x = margin + dIdx * (colW + colGap);
    const palette = DAY_THEME_PALETTE[dIdx % DAY_THEME_PALETTE.length];

    // Soft M3 tonal column fill
    doc.setFillColor(palette.tint[0], palette.tint[1], palette.tint[2]);
    doc.setDrawColor(palette.border[0], palette.border[1], palette.border[2]);
    doc.setLineWidth(0.32);
    doc.roundedRect(x, gridY, colW, gridH, 3.4, 3.4, 'FD');

    // okulGO Blue day header with M3 rounded-polygon Robi emblem
    doc.setFillColor(palette.header[0], palette.header[1], palette.header[2]);
    doc.roundedRect(x, gridY, colW, 8.8, 3.4, 3.4, 'F');
    doc.rect(x, gridY + 5.2, colW, 3.6, 'F');

    drawRobiMascotInPdf(doc, robiDataUrl, x + colW - 4.8, gridY + 4.4, 5.1, M3_PDF.primaryContainer);

    doc.setFont(fontName, 'bold');
    doc.setFontSize(8.1);
    doc.setTextColor(255, 255, 255);
    doc.text(txt(dayName), x + (colW - 6.5) / 2, gridY + 5.8, { align: 'center' });

    const cardH = 30.2;
    const cardGap = 2.2;

    slotBadges.forEach((slotStyle, sIdx) => {
      const sy = gridY + 10.6 + sIdx * (cardH + cardGap);
      const sx = x + 1.8;
      const cw = colW - 3.6;

      // Clean white writing surface with softer M3 corner radius
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(...M3_PDF.outline);
      doc.setLineWidth(0.26);
      doc.roundedRect(sx, sy, cw, cardH, 2.4, 2.4, 'FD');

      // Left Pill Accent Strip
      doc.setFillColor(slotStyle.bar[0], slotStyle.bar[1], slotStyle.bar[2]);
      doc.roundedRect(sx + 0.9, sy + 2.0, 1.25, cardH - 4.0, 0.6, 0.6, 'F');

      // Full-pill Slot Title Badge
      doc.setFillColor(slotStyle.bg[0], slotStyle.bg[1], slotStyle.bg[2]);
      doc.roundedRect(sx + 3.0, sy + 2.0, cw - 8.8, 4.3, 2.15, 2.15, 'F');

      doc.setFont(fontName, 'bold');
      doc.setFontSize(6.1);
      doc.setTextColor(slotStyle.fg[0], slotStyle.fg[1], slotStyle.fg[2]);
      doc.text(txt(slotStyle.label), sx + 4.4, sy + 4.9);

      // Printable Rounded Checkbox
      doc.setDrawColor(slotStyle.bar[0], slotStyle.bar[1], slotStyle.bar[2]);
      doc.setLineWidth(0.3);
      doc.roundedRect(sx + cw - 4.6, sy + 2.3, 2.8, 2.8, 0.85, 0.85, 'S');

      // Crisp Light Writing Lines
      doc.setDrawColor(...M3_PDF.primaryContainer);
      doc.setLineWidth(0.25);
      doc.line(sx + 2.8, sy + 11.0, sx + cw - 2.2, sy + 11.0);
      doc.line(sx + 2.8, sy + 17.5, sx + cw - 2.2, sy + 17.5);
      doc.line(sx + 2.8, sy + 24.0, sx + cw - 2.2, sy + 24.0);

      doc.setFont(fontName, 'normal');
      doc.setFontSize(5.4);
      doc.setTextColor(130, 148, 174);
      doc.text(txt('Saat · Ders · Maarif Teması'), sx + 2.8, sy + cardH - 1.8);
    });
  });

  // Bottom Section: Split into Weekly Goals (Left) + Robi Tips (Right)
  const bottomY = 173.5;
  const bottomH = 27.5;
  const leftGoalW = 132;
  const rightTipX = margin + leftGoalW + 5;
  const rightTipW = usableWidth - leftGoalW - 5;

  // Left: Weekly Goals & Notes Box
  doc.setFillColor(...M3_PDF.surfaceLow);
  doc.setDrawColor(...M3_PDF.outline);
  doc.setLineWidth(0.34);
  doc.roundedRect(margin, bottomY, leftGoalW, bottomH, 3.6, 3.6, 'FD');

  drawRobiMascotInPdf(doc, robiDataUrl, margin + 9.2, bottomY + bottomH / 2, 10.2, M3_PDF.primaryContainer);

  doc.setFont(fontName, 'bold');
  doc.setFontSize(8.0);
  doc.setTextColor(...M3_PDF.primaryDark);
  doc.text(txt('HAFTANIN HEDEFLERİ & DENEME NOTLARI'), margin + 17.8, bottomY + 5.6);
  doc.setDrawColor(...M3_PDF.outlineStrong);
  doc.line(margin + 17.8, bottomY + 12.2, margin + leftGoalW - 4, bottomY + 12.2);
  doc.line(margin + 17.8, bottomY + 18.4, margin + leftGoalW - 4, bottomY + 18.4);
  doc.line(margin + 17.8, bottomY + 24.4, margin + leftGoalW - 4, bottomY + 24.4);

  // Right: Robi's Template Filling & Study Tips Box
  doc.setFillColor(...M3_PDF.primarySoft);
  doc.setDrawColor(...M3_PDF.outlineStrong);
  doc.setLineWidth(0.34);
  doc.roundedRect(rightTipX, bottomY, rightTipW, bottomH, 3.6, 3.6, 'FD');

  drawRobiMascotInPdf(doc, robiDataUrl, rightTipX + rightTipW - 9.2, bottomY + bottomH / 2, 10.6, M3_PDF.primaryContainer);

  doc.setFont(fontName, 'bold');
  doc.setFontSize(8.0);
  doc.setTextColor(...M3_PDF.primaryDark);
  doc.text(txt("ROBİ'DEN PROGRAM HAZIRLAMA İPUÇLARI"), rightTipX + 4.5, bottomY + 5.6);

  const tmplTips = [
    '• En verimli olduğun saatlere (genelde ilk 2 blok) Matematik ve Fen gibi dersleri yerleştir.',
    '• Her 25 veya 40 dakikalık bloktan sonra 5–10 dk mola yaz; zihnini taze tut.',
    '• Cumartesi veya Pazar gününe 1 kısa genel tekrar ve eksik kapatma bloğu mutlaka ekle.',
    '• Bitirdiğin kutucukları hemen tikle; akşamları kendini küçük molalarla ödüllendir!',
  ];
  doc.setFont(fontName, 'normal');
  doc.setFontSize(6.9);
  doc.setTextColor(30, 41, 59);
  tmplTips.forEach((line, idx) => {
    doc.text(txt(line), rightTipX + 4.5, bottomY + 10.6 + idx * 4.4);
  });

  doc.setFont(fontName, 'normal');
  doc.setFontSize(7.4);
  doc.setTextColor(59, 130, 246);
  doc.text(txt('okulGO AI · Robi Rehberliğinde Yazıcı Dostu Çalışma Şablonu'), margin, pageHeight - 4.0);
  doc.setTextColor(100, 116, 139);
  doc.text('Sayfa 1 / 2', pageWidth - margin, pageHeight - 4.0, { align: 'right' });

  // SAYFA 2: ÖRNEK OKUL DERS PROGRAMI & KULLANIM REHBERİ
  doc.addPage('a4', 'landscape');

  drawBluePrinterHeader(
    doc,
    pageWidth,
    margin,
    fontName,
    txt(`${selectedGrade} Örnek Okul Ders Programı & Başlangıç Rehberi`),
    txt('Bu tabloyu referans alarak kendi derslerini okulGO sistemine yükleyebilirsin'),
    txt('ÖRNEK ŞABLON'),
    txt('Robi Rehber · A4 Yatay'),
    robiDataUrl
  );

  autoTable(doc, {
    startY: 28.5,
    margin: { left: margin, right: margin },
    head: [[
      txt('Gün'),
      txt('1-2. Ders (08:30-10:00)'),
      txt('3-4. Ders (10:15-11:45)'),
      txt('5-6. Ders (12:30-14:00)'),
      txt('7. Ders (14:10-14:50)'),
      txt('Akşam Önerilen Etüt'),
    ]],
    body: [
      ['Pazartesi', 'Matematik', 'Türkçe', 'Fen Bilimleri', 'İngilizce', 'Matematik + Paragraf'],
      ['Salı', 'T.C. İnkılap / Sosyal', 'Matematik', 'Din Kültürü ve A.B.', 'Seçmeli Ders', 'Fen Bilimleri + Sosyal'],
      ['Çarşamba', 'Fen Bilimleri', 'Türkçe', 'Matematik', 'Bilişim Tek.', 'Matematik + Türkçe'],
      ['Perşembe', 'İngilizce', 'Görsel / Müzik', 'T.C. İnkılap / Sosyal', 'Türkçe', 'İngilizce + Tekrar'],
      ['Cuma', 'Matematik', 'Fen Bilimleri', 'Beden Eğitimi', 'Rehberlik', 'Haftalık Özet + Deneme'],
    ].map((r) => r.map((c) => txt(c))),
    theme: 'grid',
    headStyles: {
      fillColor: [37, 99, 235],
      textColor: 255,
      fontSize: 8.4,
      fontStyle: 'bold',
      font: fontName,
    },
    styles: {
      fontSize: 8.3,
      cellPadding: 3.6,
      font: fontName,
      textColor: [30, 41, 59],
    },
    alternateRowStyles: {
      fillColor: [239, 246, 255],
    },
    columnStyles: {
      0: { cellWidth: 28, fontStyle: 'bold', fillColor: [219, 234, 254], textColor: [30, 58, 138] },
      5: { fontStyle: 'bold', fillColor: [236, 253, 245], textColor: [4, 120, 87] },
    },
  });

  // @ts-ignore
  const afterTableY = doc.lastAutoTable.finalY + 6.5;

  doc.setFillColor(240, 249, 255);
  doc.setDrawColor(125, 211, 252);
  doc.setLineWidth(0.35);
  doc.roundedRect(margin, afterTableY, usableWidth, 40, 2.5, 2.5, 'FD');

  drawRobiMascotInPdf(doc, robiDataUrl, margin + 10.5, afterTableY + 20, 13, [255, 255, 255]);

  doc.setFont(fontName, 'bold');
  doc.setFontSize(9.2);
  doc.setTextColor(3, 105, 161);
  doc.text(txt('ROBİ İLE AKILLI PROGRAM OLUŞTURMA ADIMLARI'), margin + 21, afterTableY + 8.5);

  const guideLines = [
    '1. Yukarıdaki tabloyu kendi okul ders programına göre düzenle veya okul programının fotoğrafını çek.',
    '2. okulGO "Program Kur" sekmesinden Sınıfını ve Çalışma Dönemini (Normal Hafta, Yazılılar, Ara Tatil, LGS) seç.',
    '3. Çalışma saatlerini, Pomodoro düzenini (25+5 / 40+10 / 50+10) ve zorlandığın dersleri işaretle.',
    '4. "Çalışma Programını Oluştur" butonuna tıkla; yazıcı dostu yeni nesil PDF planın saniyeler içinde hazır olsun!',
  ].map((l) => txt(l));

  doc.setFont(fontName, 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(30, 41, 59);
  guideLines.forEach((line, i) => {
    doc.text(line, margin + 21, afterTableY + 15.8 + i * 6.0);
  });

  // Page 2 Bottom Tips Banner
  const p2TmplTipY = afterTableY + 44;
  if (p2TmplTipY < pageHeight - 16) {
    const boxH = Math.min(20, pageHeight - 9 - p2TmplTipY);
    doc.setFillColor(239, 246, 255);
    doc.setDrawColor(147, 197, 253);
    doc.roundedRect(margin, p2TmplTipY, usableWidth, boxH, 2.2, 2.2, 'FD');

    drawRobiMascotInPdf(doc, robiDataUrl, margin + 8.5, p2TmplTipY + boxH / 2, 10, [255, 255, 255]);

    doc.setFont(fontName, 'bold');
    doc.setFontSize(8);
    doc.setTextColor(29, 78, 216);
    doc.text(txt("ROBİ'DEN VERİMLİLİK İPUCU"), margin + 17.5, p2TmplTipY + 6.2);

    doc.setFont(fontName, 'normal');
    doc.setFontSize(7.6);
    doc.setTextColor(30, 41, 59);
    doc.text(
      txt('Okuldan geldikten sonra 45 dakika dinlen, ardından günün ilk etüdüne başla; haftalık programını çalışma masana asarak her gün takip et!'),
      margin + 17.5,
      p2TmplTipY + 12.2
    );
  }

  doc.setFont(fontName, 'normal');
  doc.setFontSize(7.4);
  doc.setTextColor(59, 130, 246);
  doc.text(txt('okulGO AI · Robi Rehberliğinde Yazıcı Dostu Çalışma Şablonu'), margin, pageHeight - 4.0);
  doc.setTextColor(100, 116, 139);
  doc.text('Sayfa 2 / 2', pageWidth - margin, pageHeight - 4.0, { align: 'right' });

  doc.save('okulGO_Mavi_YaziciDostu_Program_Sablonu.pdf');
}

// =========================================================================
// GÜNLÜK TESTLER İÇİN TEK SAYFA OPTİK CEVAP FORMU (2 BAĞIMSIZ 15 SORULUK TEST · 4 ŞIK)
// =========================================================================
export interface OpticalFormOptions {
  studentName?: string;
  grade?: string;
  testTitle?: string;
}

export async function exportOpticalFormToPDF(options?: OpticalFormOptions): Promise<void> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const [hasTurkishFont, robiDataUrl] = await Promise.all([
    ensureTurkishFonts(doc),
    ensureRobiImageDataUrl(),
  ]);
  const fontName = hasTurkishFont ? 'LiberationSans' : 'helvetica';
  const txt = (val: string | undefined | null) => (hasTurkishFont ? String(val || '') : trToAscii(val));

  const pageWidth = doc.internal.pageSize.getWidth(); // 210
  const pageHeight = doc.internal.pageSize.getHeight(); // 297
  const margin = 10;
  const usableWidth = pageWidth - margin * 2; // 190

  // Tek sayfa başlık (A4 Dikey · Tek Robi görselli)
  drawBluePrinterHeader(
    doc,
    pageWidth,
    margin,
    fontName,
    txt('Günlük Test Optik Cevap Formu'),
    txt('Tek Sayfa · 2 Bağımsız Test (15 + 15 Soru) · 4 Şık (A-D)'),
    txt('OPTİK FORM'),
    txt('2 × 15 Soru · A4'),
    robiDataUrl
  );

  // Öğrenci Bilgi Şeridi (y = 27 .. 41) — M3 Expressive tonal strip
  const metaY = 27;
  const metaH = 14;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...M3_PDF.outline);
  doc.setLineWidth(0.35);
  doc.roundedRect(margin, metaY, usableWidth, metaH, 3.2, 3.2, 'FD');

  doc.setFillColor(...M3_PDF.surfaceLow);
  doc.roundedRect(margin, metaY, 39, metaH, 3.2, 3.2, 'F');
  doc.rect(margin + 35, metaY, 4, metaH, 'F');

  // Öğrenci bilgileri kutusunda M3 çokgenli Robi
  drawRobiMascotInPdf(doc, robiDataUrl, margin + 6.9, metaY + 7.0, 7.2, M3_PDF.primaryContainer);

  doc.setFont(fontName, 'bold');
  doc.setFontSize(7.3);
  doc.setTextColor(...M3_PDF.primaryDark);
  doc.text(txt('ÖĞRENCİ'), margin + 24.8, metaY + 6.0, { align: 'center' });
  doc.text(txt('BİLGİLERİ'), margin + 24.8, metaY + 10.2, { align: 'center' });

  const studentName = options?.studentName?.trim();
  const gradeLabel = options?.grade?.trim();
  const testTitle = options?.testTitle?.trim();

  // Adı Soyadı
  doc.setFont(fontName, 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text(txt('Adı Soyadı:'), margin + 42, metaY + 8.8);
  doc.setDrawColor(191, 219, 254);
  doc.setLineWidth(0.25);
  if (studentName) {
    doc.setFont(fontName, 'normal');
    doc.setTextColor(15, 23, 42);
    const clippedName = studentName.length > 24 ? studentName.slice(0, 22) + '..' : studentName;
    doc.text(txt(clippedName), margin + 59.5, metaY + 8.6);
  }
  doc.line(margin + 59, metaY + 9.8, margin + 114, metaY + 9.8);

  // Sınıf
  doc.setFont(fontName, 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text(txt('Sınıf:'), margin + 117.5, metaY + 8.8);
  if (gradeLabel) {
    doc.setFont(fontName, 'normal');
    doc.setTextColor(15, 23, 42);
    const clippedGrade = gradeLabel.length > 14 ? gradeLabel.slice(0, 12) + '..' : gradeLabel;
    doc.text(txt(clippedGrade), margin + 127.5, metaY + 8.6);
  }
  doc.line(margin + 127, metaY + 9.8, margin + 153, metaY + 9.8);

  // Tarih
  doc.setFont(fontName, 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text(txt('Tarih:'), margin + 156, metaY + 8.8);
  doc.setFont(fontName, 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(148, 163, 184);
  doc.text('___/___/202_', margin + 166.5, metaY + 8.6);
  doc.line(margin + 166, metaY + 9.8, margin + usableWidth - 3.5, metaY + 9.8);

  // 2 Bağımsız Sütun: Her Biri 1-15 Soru × 4 Şık + Test No + D/Y/B/Net (y = 44 .. 265)
  const gridY = 44;
  const colHeaderH = 14.0;
  const subHeaderH = 6.0;
  const rowPitch = 12.6; // 15 * 12.6 = 189.0mm
  const colFooterH = 12.0;
  const gridH = colHeaderH + subHeaderH + 15 * rowPitch + colFooterH; // 221.0mm (ends at y = 265.0)
  const colGap = 8;
  const colW = (usableWidth - colGap) / 2; // 91
  const rowsStartY = gridY + colHeaderH + subHeaderH; // 64.0
  const footerStartY = rowsStartY + 15 * rowPitch; // 253.0
  const bubbleRadius = 3.6;
  const optionLetters = ['A', 'B', 'C', 'D'];
  const optionOffsets = [27.5, 45.0, 62.5, 80.0];

  const columns: Array<{
    title: string;
    subtitle: string;
    headerRgb: [number, number, number];
    colX: number;
  }> = [
    {
      title: '1. TEST',
      subtitle: '15 Soru · 4 Şık',
      headerRgb: M3_PDF.primary,
      colX: margin,
    },
    {
      title: '2. TEST',
      subtitle: '15 Soru · 4 Şık',
      headerRgb: [2, 132, 199],
      colX: margin + colW + colGap,
    },
  ];

  columns.forEach((col, colIdx) => {
    const { colX, headerRgb } = col;

    // Sütun dış çerçevesi (OMR koordinatları korunur)
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(...M3_PDF.outline);
    doc.setLineWidth(0.38);
    doc.roundedRect(colX, gridY, colW, gridH, 3.4, 3.4, 'FD');

    // Sütun başlık bandı
    doc.setFillColor(headerRgb[0], headerRgb[1], headerRgb[2]);
    doc.roundedRect(colX, gridY, colW, colHeaderH, 3.4, 3.4, 'F');
    doc.rect(colX, gridY + colHeaderH - 4.0, colW, 4.0, 'F');

    // Sol kısım: 1. TEST / 2. TEST etiketi
    doc.setFont(fontName, 'bold');
    doc.setFontSize(9.8);
    doc.setTextColor(255, 255, 255);
    doc.text(txt(col.title), colX + 3.8, gridY + 6.0);

    doc.setFont(fontName, 'normal');
    doc.setFontSize(6.4);
    doc.setTextColor(...M3_PDF.primaryContainer);
    doc.text(txt(col.subtitle), colX + 3.8, gridY + 11.0);

    // Başlık ortasında M3 yuvarlatılmış çokgenli Robi rozeti
    drawRobiMascotInPdf(doc, robiDataUrl, colX + 28.5, gridY + 7.0, 6.4, M3_PDF.primaryContainer);

    // Sağ kısım: Test Numarası Yazma Boşluğu (pill biçimli)
    const testNoBoxX = colX + 35.5;
    const testNoBoxY = gridY + 2.2;
    const testNoBoxW = colW - 38.5; // 52.5mm
    const testNoBoxH = 9.6;

    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(...M3_PDF.primaryContainer);
    doc.setLineWidth(0.28);
    doc.roundedRect(testNoBoxX, testNoBoxY, testNoBoxW, testNoBoxH, 2.8, 2.8, 'FD');

    doc.setFont(fontName, 'bold');
    doc.setFontSize(7.0);
    doc.setTextColor(...M3_PDF.primaryDark);
    doc.text(txt('TEST NO:'), testNoBoxX + 2.5, testNoBoxY + 6.2);

    if (colIdx === 0 && testTitle) {
      doc.setFont(fontName, 'normal');
      doc.setFontSize(7.0);
      doc.setTextColor(15, 23, 42);
      const clipped = testTitle.length > 17 ? testTitle.slice(0, 15) + '..' : testTitle;
      doc.text(txt(clipped), testNoBoxX + 16.5, testNoBoxY + 6.0);
    }
    doc.setDrawColor(147, 197, 253);
    doc.setLineWidth(0.3);
    doc.line(testNoBoxX + 16.2, testNoBoxY + 7.4, testNoBoxX + testNoBoxW - 2.2, testNoBoxY + 7.4);

    // Şık alt başlık şeridi (NO | A | B | C | D)
    const subY = gridY + colHeaderH;
    doc.setFillColor(239, 246, 255);
    doc.rect(colX + 0.2, subY, colW - 0.4, subHeaderH, 'F');

    doc.setFont(fontName, 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(30, 58, 138);
    doc.text('NO', colX + 9.5, subY + 4.2, { align: 'center' });
    optionLetters.forEach((letter, oIdx) => {
      doc.text(letter, colX + optionOffsets[oIdx], subY + 4.2, { align: 'center' });
    });

    doc.setDrawColor(147, 197, 253);
    doc.setLineWidth(0.35);
    doc.line(colX, subY + subHeaderH, colX + colW, subY + subHeaderH);

    // Bağımsız 15 Soru Satırı (01 - 15)
    for (let i = 0; i < 15; i++) {
      const qNum = i + 1;
      const ry = rowsStartY + i * rowPitch;
      const centerY = ry + rowPitch / 2;

      if (i % 2 === 1) {
        doc.setFillColor(244, 248, 255);
        doc.rect(colX + 0.2, ry, colW - 0.4, rowPitch, 'F');
      }

      if (i < 14) {
        const isGroupDivider = (i + 1) % 5 === 0;
        doc.setDrawColor(isGroupDivider ? 147 : 226, isGroupDivider ? 197 : 232, isGroupDivider ? 253 : 240);
        doc.setLineWidth(isGroupDivider ? 0.45 : 0.2);
        doc.line(colX + 1.5, ry + rowPitch, colX + colW - 1.5, ry + rowPitch);
      }

      // Soru numarası (01 - 15)
      doc.setFont(fontName, 'bold');
      doc.setFontSize(9.8);
      doc.setTextColor(30, 58, 138);
      doc.text(String(qNum).padStart(2, '0'), colX + 9.5, centerY + 0.2, {
        align: 'center',
        baseline: 'middle',
      });

      // 4 Optik Şık Balonu (A, B, C, D)
      optionLetters.forEach((letter, oIdx) => {
        const bx = colX + optionOffsets[oIdx];

        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(59, 130, 246);
        doc.setLineWidth(0.45);
        doc.circle(bx, centerY, bubbleRadius, 'FD');

        doc.setFont(fontName, 'bold');
        doc.setFontSize(8.2);
        doc.setTextColor(100, 116, 139);
        doc.text(letter, bx, centerY + 0.15, {
          align: 'center',
          baseline: 'middle',
        });
      });
    }

    doc.setDrawColor(191, 219, 254);
    doc.setLineWidth(0.3);
    doc.line(colX + 18, subY, colX + 18, footerStartY);

    // Doğru / Yanlış / Boş / Net sonuç alanı
    doc.setFillColor(...M3_PDF.surfaceLow);
    doc.roundedRect(colX + 0.2, footerStartY, colW - 0.4, colFooterH - 0.2, 3.0, 3.0, 'F');
    doc.rect(colX + 0.2, footerStartY, colW - 0.4, 3.5, 'F');

    doc.setDrawColor(...M3_PDF.outline);
    doc.setLineWidth(0.32);
    doc.line(colX, footerStartY, colX + colW, footerStartY);

    const miniStats: Array<{ label: string; color: [number, number, number] }> = [
      { label: 'DOĞRU', color: M3_PDF.primary },
      { label: 'YANLIŞ', color: M3_PDF.primaryDeep },
      { label: 'BOŞ', color: M3_PDF.inkVariant },
      { label: 'NET', color: M3_PDF.primaryDark },
    ];
    const mGap = 2.0;
    const mPad = 3.0;
    const mW = (colW - mPad * 2 - mGap * 3) / 4;
    const mH = 8.4;
    const mY = footerStartY + 1.8;

    miniStats.forEach((st, idx) => {
      const sx = colX + mPad + idx * (mW + mGap);
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(...M3_PDF.outlineStrong);
      doc.setLineWidth(0.28);
      doc.roundedRect(sx, mY, mW, mH, 2.0, 2.0, 'FD');

      doc.setFont(fontName, 'bold');
      doc.setFontSize(5.6);
      doc.setTextColor(st.color[0], st.color[1], st.color[2]);
      doc.text(txt(st.label), sx + mW / 2, mY + 2.7, { align: 'center' });
    });
  });

  // İki sütun arasında kesik çizgi ve ortada M3 çokgenli Robi işareti
  const centerGapX = margin + colW + colGap / 2;
  doc.setDrawColor(...M3_PDF.outlineStrong);
  doc.setLineWidth(0.3);
  doc.setLineDashPattern([2, 2], 0);
  doc.line(centerGapX, gridY, centerGapX, gridY + gridH);
  doc.setLineDashPattern([], 0);
  drawRobiMascotInPdf(doc, robiDataUrl, centerGapX, gridY + gridH / 2, 5.2, M3_PDF.primaryContainer);

  // Zengin Alt Kodlama ve Çözüm İpuçları Kartı (y = 267.5 .. 291.5, h = 24mm)
  const tipsBoxY = 267.5;
  const tipsBoxH = 24.0;
  doc.setFillColor(...M3_PDF.surfaceLow);
  doc.setDrawColor(...M3_PDF.outline);
  doc.setLineWidth(0.35);
  doc.roundedRect(margin, tipsBoxY, usableWidth, tipsBoxH, 3.6, 3.6, 'FD');

  // Alt ipucu kutusunun solunda M3 çokgenli Robi maskotu
  drawRobiMascotInPdf(doc, robiDataUrl, margin + 10.8, tipsBoxY + tipsBoxH / 2, 13.0, M3_PDF.primaryContainer);

  doc.setFont(fontName, 'bold');
  doc.setFontSize(8.0);
  doc.setTextColor(...M3_PDF.primaryDark);
  doc.text(txt("ROBİ'DEN OPTİK KODLAMA VE ÇÖZÜM İPUÇLARI"), margin + 21.5, tipsBoxY + 5.2);

  const optikTips = [
    '1. Daireyi taşırmadan koyu kurşun kalemle tamamen doldur; aynı soruda birden fazla şık işaretleme.',
    '2. Her 5 soruda bir (05, 10, 15) kitapçıktaki soru numarası ile optik satırını karşılaştırarak kaydırmayı önle.',
    '3. Kararsız kaldığın soruları boş bırakıp test sonunda tekrar bak; üstteki TEST NO kutusunu mutlaka doldur.',
    "4. Test bitince formun fotoğrafını okulGO 'Optik AI Analiz' ekranına yükle; netin ve eksik konuların anında çıksın!",
  ];
  doc.setFont(fontName, 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(30, 41, 59);
  optikTips.forEach((line, idx) => {
    doc.text(txt(line), margin + 21, tipsBoxY + 9.8 + idx * 3.8);
  });

  // Tek Sayfa Footer (y = 294.5)
  doc.setFont(fontName, 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(59, 130, 246);
  doc.text(
    txt('okulGO AI · Robi Rehberliğinde 2 Bağımsız 15 Soruluk Optik Cevap Formu (4 Şık)'),
    margin,
    pageHeight - 2.8
  );
  doc.setTextColor(100, 116, 139);
  doc.text('Sayfa 1 / 1', pageWidth - margin, pageHeight - 2.8, { align: 'right' });

  const suffix = testTitle ? `_${trToAscii(testTitle).replace(/[^a-zA-Z0-9]+/g, '_')}` : '';
  doc.save(`okulGO_Gunluk_Test_Optik_Form_2x15${suffix}.pdf`);
}

// =========================================================================
// 20 SORULUK DENEME SINAVI OPTİK CEVAP FORMU (TEK SAYFA A4 · 01-10 / 11-20 · 4 ŞIK)
// =========================================================================
export async function exportDenemeOpticalForm20ToPDF(options?: OpticalFormOptions): Promise<void> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const [hasTurkishFont, robiDataUrl] = await Promise.all([
    ensureTurkishFonts(doc),
    ensureRobiImageDataUrl(),
  ]);
  const fontName = hasTurkishFont ? 'LiberationSans' : 'helvetica';
  const txt = (val: string | undefined | null) => (hasTurkishFont ? String(val || '') : trToAscii(val));

  const pageWidth = doc.internal.pageSize.getWidth(); // 210
  const pageHeight = doc.internal.pageSize.getHeight(); // 297
  const margin = 10;
  const usableWidth = pageWidth - margin * 2; // 190

  drawBluePrinterHeader(
    doc,
    pageWidth,
    margin,
    fontName,
    txt('20 Soruluk Deneme Optik Cevap Formu'),
    txt('Tek Sayfa · Tek Deneme (01–20 Soru) · 4 Şık (A-D)'),
    txt('DENEME OPTİĞİ'),
    txt('20 Soru · A4'),
    robiDataUrl
  );

  // Öğrenci Bilgi Şeridi (y = 27 .. 41) — M3 Expressive tonal strip
  const metaY = 27;
  const metaH = 14;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...M3_PDF.outline);
  doc.setLineWidth(0.35);
  doc.roundedRect(margin, metaY, usableWidth, metaH, 3.2, 3.2, 'FD');

  doc.setFillColor(...M3_PDF.surfaceLow);
  doc.roundedRect(margin, metaY, 39, metaH, 3.2, 3.2, 'F');
  doc.rect(margin + 35, metaY, 4, metaH, 'F');

  drawRobiMascotInPdf(doc, robiDataUrl, margin + 6.9, metaY + 7.0, 7.2, M3_PDF.primaryContainer);

  doc.setFont(fontName, 'bold');
  doc.setFontSize(7.3);
  doc.setTextColor(...M3_PDF.primaryDark);
  doc.text(txt('ÖĞRENCİ'), margin + 24.8, metaY + 6.0, { align: 'center' });
  doc.text(txt('BİLGİLERİ'), margin + 24.8, metaY + 10.2, { align: 'center' });

  const studentName = options?.studentName?.trim();
  const gradeLabel = options?.grade?.trim();
  const testTitle = options?.testTitle?.trim();

  doc.setFont(fontName, 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text(txt('Adı Soyadı:'), margin + 42, metaY + 8.8);
  doc.setDrawColor(191, 219, 254);
  doc.setLineWidth(0.25);
  if (studentName) {
    doc.setFont(fontName, 'normal');
    doc.setTextColor(15, 23, 42);
    const clippedName = studentName.length > 24 ? studentName.slice(0, 22) + '..' : studentName;
    doc.text(txt(clippedName), margin + 59.5, metaY + 8.6);
  }
  doc.line(margin + 59, metaY + 9.8, margin + 114, metaY + 9.8);

  doc.setFont(fontName, 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text(txt('Sınıf:'), margin + 117.5, metaY + 8.8);
  if (gradeLabel) {
    doc.setFont(fontName, 'normal');
    doc.setTextColor(15, 23, 42);
    const clippedGrade = gradeLabel.length > 14 ? gradeLabel.slice(0, 12) + '..' : gradeLabel;
    doc.text(txt(clippedGrade), margin + 127.5, metaY + 8.6);
  }
  doc.line(margin + 127, metaY + 9.8, margin + 153, metaY + 9.8);

  doc.setFont(fontName, 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text(txt('Tarih:'), margin + 156, metaY + 8.8);
  doc.setFont(fontName, 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(148, 163, 184);
  doc.text('___/___/202_', margin + 166.5, metaY + 8.6);
  doc.line(margin + 166, metaY + 9.8, margin + usableWidth - 3.5, metaY + 9.8);

  // Tek Birleşik 20 Soruluk Deneme Çerçevesi (y = 44 .. 265, height = 221mm)
  const gridY = 44;
  const headerH = 15;
  const subHeaderH = 7;
  const rowPitch = 18.1; // 10 * 18.1 = 181mm
  const footerH = 18;
  const gridH = headerH + subHeaderH + 10 * rowPitch + footerH; // 221mm
  const rowsStartY = gridY + headerH + subHeaderH; // 66
  const footerStartY = rowsStartY + 10 * rowPitch; // 247
  const halfW = usableWidth / 2; // 95mm
  const bubbleRadius = 4.2;
  const optionLetters = ['A', 'B', 'C', 'D'];
  const optionOffsets = [29.0, 46.5, 64.0, 81.5];

  // Dış Çerçeve (OMR koordinatları korunur)
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...M3_PDF.outline);
  doc.setLineWidth(0.42);
  doc.roundedRect(margin, gridY, usableWidth, gridH, 3.6, 3.6, 'FD');

  // Üst Başlık Bandı
  doc.setFillColor(...M3_PDF.primary);
  doc.roundedRect(margin, gridY, usableWidth, headerH, 3.6, 3.6, 'F');
  doc.rect(margin, gridY + headerH - 4.2, usableWidth, 4.2, 'F');

  doc.setFont(fontName, 'bold');
  doc.setFontSize(10.8);
  doc.setTextColor(255, 255, 255);
  doc.text(txt('20 SORULUK DENEME SINAVI OPTİĞİ'), margin + 5, gridY + 6.5);

  doc.setFont(fontName, 'normal');
  doc.setFontSize(7.3);
  doc.setTextColor(...M3_PDF.primaryContainer);
  doc.text(txt('Sol: Soru 01 – 10  |  Sağ: Soru 11 – 20  ·  4 Şık (A, B, C, D)'), margin + 5, gridY + 11.6);

  // Başlıkta M3 çokgenli Robi rozeti
  drawRobiMascotInPdf(doc, robiDataUrl, margin + 103.5, gridY + 7.5, 8.6, M3_PDF.primaryContainer);

  // Deneme No / Ders Yazma Kutusu (pill biçimli)
  const boxX = margin + usableWidth - 76;
  const boxY = gridY + 2.4;
  const boxW = 71;
  const boxH = 10.2;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...M3_PDF.primaryContainer);
  doc.setLineWidth(0.28);
  doc.roundedRect(boxX, boxY, boxW, boxH, 3.0, 3.0, 'FD');

  doc.setFont(fontName, 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(...M3_PDF.primaryDark);
  doc.text(txt('DENEME NO / DERS:'), boxX + 2.6, boxY + 6.5);
  if (testTitle) {
    doc.setFont(fontName, 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(15, 23, 42);
    const clipped = testTitle.length > 20 ? testTitle.slice(0, 18) + '..' : testTitle;
    doc.text(txt(clipped), boxX + 30.5, boxY + 6.3);
  }
  doc.setDrawColor(147, 197, 253);
  doc.line(boxX + 30, boxY + 7.8, boxX + boxW - 2.2, boxY + 7.8);

  // Alt Başlık Şeridi (Sol 01-10 ve Sağ 11-20)
  const subY = gridY + headerH;
  doc.setFillColor(239, 246, 255);
  doc.rect(margin + 0.2, subY, usableWidth - 0.4, subHeaderH, 'F');
  doc.setDrawColor(147, 197, 253);
  doc.setLineWidth(0.35);
  doc.line(margin, subY + subHeaderH, margin + usableWidth, subY + subHeaderH);

  [0, 1].forEach((sideIdx) => {
    const baseX = margin + sideIdx * halfW;
    doc.setFont(fontName, 'bold');
    doc.setFontSize(8);
    doc.setTextColor(30, 58, 138);
    doc.text(sideIdx === 0 ? 'S01–10' : 'S11–20', baseX + 10.5, subY + 4.8, { align: 'center' });
    optionLetters.forEach((letter, oIdx) => {
      doc.text(letter, baseX + optionOffsets[oIdx], subY + 4.8, { align: 'center' });
    });

    doc.setDrawColor(191, 219, 254);
    doc.setLineWidth(0.3);
    doc.line(baseX + 19.5, subY, baseX + 19.5, footerStartY);
  });

  // İki yarıyı ayıran orta dikey çizgi + ortada mini Robi
  doc.setDrawColor(147, 197, 253);
  doc.setLineWidth(0.45);
  doc.line(margin + halfW, subY, margin + halfW, footerStartY);
  drawRobiMascotInPdf(doc, robiDataUrl, margin + halfW, rowsStartY + 5 * rowPitch, 5.4, [239, 246, 255]);

  // 20 Soru Satırı (Sol: 01–10, Sağ: 11–20)
  [0, 1].forEach((sideIdx) => {
    const baseX = margin + sideIdx * halfW;
    const startQ = sideIdx === 0 ? 1 : 11;

    for (let i = 0; i < 10; i++) {
      const qNum = startQ + i;
      const ry = rowsStartY + i * rowPitch;
      const centerY = ry + rowPitch / 2;

      if (i % 2 === 1) {
        doc.setFillColor(244, 248, 255);
        doc.rect(baseX + 0.4, ry, halfW - 0.8, rowPitch, 'F');
      }

      if (i < 9) {
        const isGroupDivider = (i + 1) % 5 === 0;
        doc.setDrawColor(isGroupDivider ? 147 : 226, isGroupDivider ? 197 : 232, isGroupDivider ? 253 : 240);
        doc.setLineWidth(isGroupDivider ? 0.5 : 0.22);
        doc.line(baseX + 1.8, ry + rowPitch, baseX + halfW - 1.8, ry + rowPitch);
      }

      // Soru Numarası
      doc.setFont(fontName, 'bold');
      doc.setFontSize(10.8);
      doc.setTextColor(30, 58, 138);
      doc.text(String(qNum).padStart(2, '0'), baseX + 10.5, centerY + 0.2, {
        align: 'center',
        baseline: 'middle',
      });

      // A, B, C, D Yuvarlakları
      optionLetters.forEach((letter, oIdx) => {
        const bx = baseX + optionOffsets[oIdx];

        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(59, 130, 246);
        doc.setLineWidth(0.48);
        doc.circle(bx, centerY, bubbleRadius, 'FD');

        doc.setFont(fontName, 'bold');
        doc.setFontSize(9.2);
        doc.setTextColor(100, 116, 139);
        doc.text(letter, bx, centerY + 0.2, {
          align: 'center',
          baseline: 'middle',
        });
      });
    }
  });

  // Alt Birleşik 20 Soru Sonuç Kutuları + Solda M3 çokgenli Robi
  doc.setFillColor(...M3_PDF.surfaceLow);
  doc.roundedRect(margin + 0.2, footerStartY, usableWidth - 0.4, footerH - 0.2, 3.2, 3.2, 'F');
  doc.rect(margin + 0.2, footerStartY, usableWidth - 0.4, 4, 'F');

  doc.setDrawColor(...M3_PDF.outline);
  doc.setLineWidth(0.35);
  doc.line(margin, footerStartY, margin + usableWidth, footerStartY);

  drawRobiMascotInPdf(doc, robiDataUrl, margin + 7.8, footerStartY + footerH / 2, 8.8, M3_PDF.primaryContainer);

  const denemeStats: Array<{ label: string; color: [number, number, number] }> = [
    { label: 'TOPLAM DOĞRU', color: M3_PDF.primary },
    { label: 'TOPLAM YANLIŞ', color: M3_PDF.primaryDeep },
    { label: 'BOŞ SORU', color: M3_PDF.inkVariant },
    { label: 'NET (3Y = 1D)', color: M3_PDF.primaryDark },
  ];
  const dLeftPad = 15.5;
  const dRightPad = 4.0;
  const dGap = 3.5;
  const dW = (usableWidth - dLeftPad - dRightPad - dGap * 3) / 4;
  const dH = 12.5;
  const dY = footerStartY + 2.8;

  denemeStats.forEach((st, idx) => {
    const sx = margin + dLeftPad + idx * (dW + dGap);
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(...M3_PDF.outlineStrong);
    doc.setLineWidth(0.32);
    doc.roundedRect(sx, dY, dW, dH, 2.4, 2.4, 'FD');

    doc.setFont(fontName, 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(st.color[0], st.color[1], st.color[2]);
    doc.text(txt(st.label), sx + dW / 2, dY + 4.0, { align: 'center' });
  });

  // Zengin Alt Deneme Sınavı & Optik İpuçları Kartı (y = 267.5 .. 291.5, h = 24mm)
  const tipsBoxY = 267.5;
  const tipsBoxH = 24.0;
  doc.setFillColor(...M3_PDF.surfaceLow);
  doc.setDrawColor(...M3_PDF.outline);
  doc.setLineWidth(0.35);
  doc.roundedRect(margin, tipsBoxY, usableWidth, tipsBoxH, 3.6, 3.6, 'FD');

  drawRobiMascotInPdf(doc, robiDataUrl, margin + 10.8, tipsBoxY + tipsBoxH / 2, 13.0, M3_PDF.primaryContainer);

  doc.setFont(fontName, 'bold');
  doc.setFontSize(8.0);
  doc.setTextColor(...M3_PDF.primaryDark);
  doc.text(txt("ROBİ'DEN DENEME SINAVI VE OPTİK İPUÇLARI"), margin + 21.5, tipsBoxY + 5.2);

  const denemeTips = [
    "1. Kodlamayı soruları çözdükçe ya da 5'erli gruplar halinde yap; son dakikaya bırakıp acele etme.",
    '2. 3 yanlış 1 doğruyu götürdüğü için iki şık arasında kararsız kaldığında boş bırakmayı tercih edebilirsin.',
    '3. Şık baloncuğunu taşırmadan koyu kurşun kalemle tamamen doldur, yanlış işaretlemelerde iz bırakmadan sil.',
    "4. Deneme bitince fotoğrafını okulGO 'Optik AI Analiz'e yükle; net grafiğin ve eksik konu raporun anında çıksın!",
  ];
  doc.setFont(fontName, 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(30, 41, 59);
  denemeTips.forEach((line, idx) => {
    doc.text(txt(line), margin + 21, tipsBoxY + 9.8 + idx * 3.8);
  });

  // Tek Sayfa Footer
  doc.setFont(fontName, 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(59, 130, 246);
  doc.text(
    txt('okulGO AI · Robi Rehberliğinde 20 Soruluk Deneme Sınavı Optik Cevap Formu (4 Şık)'),
    margin,
    pageHeight - 2.8
  );
  doc.setTextColor(100, 116, 139);
  doc.text('Sayfa 1 / 1', pageWidth - margin, pageHeight - 2.8, { align: 'right' });

  const suffix = testTitle ? `_${trToAscii(testTitle).replace(/[^a-zA-Z0-9]+/g, '_')}` : '';
  doc.save(`okulGO_20_Soruluk_Deneme_Optik_Formu${suffix}.pdf`);
}

// =========================================================================
// AI OPTİK ANALİZ & EKSİK KONU ÖĞRETİCİ PDF RAPORU
// =========================================================================
export async function exportOpticalAnalysisReportToPDF(report: OpticalAnalysisReport): Promise<void> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const hasTurkishFont = await ensureTurkishFonts(doc);
  const fontName = hasTurkishFont ? 'LiberationSans' : 'helvetica';
  const txt = (val: string | undefined | null) => (hasTurkishFont ? String(val || '') : trToAscii(val));

  const pageWidth = doc.internal.pageSize.getWidth(); // 210
  const pageHeight = doc.internal.pageSize.getHeight(); // 297
  const margin = 10;
  const usableWidth = pageWidth - margin * 2; // 190

  drawBluePrinterHeader(
    doc,
    pageWidth,
    margin,
    fontName,
    txt('AI Optik Analiz & Eksik Konu Raporu'),
    txt(`${report.studentName} · ${report.grade} · ${report.bookTitle}`),
    txt(report.subject || 'Konu Analizi'),
    txt(new Date(report.analyzedAt).toLocaleDateString('tr-TR'))
  );

  // 1) Test Bilgisi & 5 KPI Özeti (y = 27 .. 47)
  let y = 27.5;
  doc.setFont(fontName, 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(30, 58, 138);
  doc.text(txt(`Test Kapsamı: ${report.testSummaryLabel} (Toplam ${report.totalQuestions} Soru)`), margin, y + 3);
  y += 6;

  const kpiGap = 2.8;
  const kpiW = (usableWidth - kpiGap * 4) / 5;
  const kpiH = 14.5;
  const kpis: Array<{
    label: string;
    value: string;
    accent: [number, number, number];
    bg: [number, number, number];
  }> = [
    { label: 'DOĞRU', value: String(report.correctCount), accent: [22, 163, 74], bg: [240, 253, 244] },
    { label: 'YANLIŞ', value: String(report.wrongCount), accent: [225, 29, 72], bg: [255, 241, 242] },
    { label: 'BOŞ', value: String(report.blankCount), accent: [100, 116, 139], bg: [248, 250, 252] },
    { label: 'NET (3Y=1D)', value: String(report.netScore), accent: [37, 99, 235], bg: [239, 246, 255] },
    { label: 'BAŞARI', value: `%${report.accuracyPercent}`, accent: [2, 132, 199], bg: [240, 249, 255] },
  ];

  kpis.forEach((k, idx) => {
    const kx = margin + idx * (kpiW + kpiGap);
    doc.setFillColor(k.bg[0], k.bg[1], k.bg[2]);
    doc.setDrawColor(k.accent[0], k.accent[1], k.accent[2]);
    doc.setLineWidth(0.35);
    doc.roundedRect(kx, y, kpiW, kpiH, 2, 2, 'FD');

    doc.setFont(fontName, 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(k.accent[0], k.accent[1], k.accent[2]);
    doc.text(txt(k.label), kx + kpiW / 2, y + 4.8, { align: 'center' });

    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text(txt(k.value), kx + kpiW / 2, y + 11.5, { align: 'center' });
  });

  y += kpiH + 4.5;

  // 2) AI Genel Değerlendirme
  const summaryLines = doc.splitTextToSize(
    txt(report.overallSummary || 'Test sonuçların analiz edildi; aşağıdaki eksik konulara odaklanarak netlerini hızla artırabilirsin.'),
    usableWidth - 8
  );
  const summaryH = Math.max(15, summaryLines.length * 4.3 + 8.5);
  doc.setFillColor(239, 246, 255);
  doc.setDrawColor(147, 197, 253);
  doc.setLineWidth(0.35);
  doc.roundedRect(margin, y, usableWidth, summaryH, 2.2, 2.2, 'FD');

  doc.setFont(fontName, 'bold');
  doc.setFontSize(8);
  doc.setTextColor(29, 78, 216);
  doc.text(txt('OKULGO AI GENEL DEĞERLENDİRME'), margin + 4, y + 5.2);

  doc.setFont(fontName, 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(30, 41, 59);
  doc.text(summaryLines, margin + 4, y + 10.2);

  y += summaryH + 6;

  // 3) Eksik Konular ve Öğretici Öneriler
  doc.setFont(fontName, 'bold');
  doc.setFontSize(10);
  doc.setTextColor(30, 58, 138);
  doc.text(txt('Eksik Konular & Nasıl Telafi Edilir?'), margin, y);
  y += 2.5;

  const missingRows =
    report.missingTopics.length > 0
      ? report.missingTopics.map((mt) => {
          const qTags: string[] = [];
          if (mt.wrongQuestions.length > 0) qTags.push(`Yanlış: ${mt.wrongQuestions.join(', ')}`);
          if (mt.blankQuestions.length > 0) qTags.push(`Boş: ${mt.blankQuestions.join(', ')}`);
          return [
            txt(mt.topicName),
            txt(mt.severity),
            txt(qTags.join(' | ') || 'Pekiştirme'),
            txt(`${mt.explanation}\nÖneri: ${mt.studyAdvice}`),
          ];
        })
      : [
          [
            txt('Harika Performans!'),
            txt('Tekrar'),
            txt('-'),
            txt('Bu testte kritik bir konu eksiği tespit edilmedi. Düzenli karma soru çözümü ile hızını koruyabilirsin.'),
          ],
        ];

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [[txt('Eksik Konu / Tema'), txt('Öncelik'), txt('Sorular'), txt('Eksik Analizi ve Çalışma Önerisi')]],
    body: missingRows,
    theme: 'grid',
    headStyles: {
      fillColor: [37, 99, 235],
      textColor: 255,
      fontSize: 7.8,
      fontStyle: 'bold',
      font: fontName,
    },
    styles: {
      fontSize: 7.5,
      cellPadding: 2.5,
      font: fontName,
      textColor: [30, 41, 59],
      valign: 'top',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { cellWidth: 42, fontStyle: 'bold', textColor: [30, 58, 138] },
      1: { cellWidth: 19, halign: 'center', fontStyle: 'bold' },
      2: { cellWidth: 27 },
      3: { cellWidth: 'auto' },
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 1) {
        const val = String(data.cell.raw || '');
        if (val.includes('Kritik')) {
          data.cell.styles.fillColor = [255, 241, 242];
          data.cell.styles.textColor = [190, 18, 60];
        } else if (val.includes('Orta')) {
          data.cell.styles.fillColor = [255, 251, 235];
          data.cell.styles.textColor = [180, 83, 9];
        } else {
          data.cell.styles.fillColor = [236, 253, 245];
          data.cell.styles.textColor = [21, 128, 61];
        }
      }
    },
  });

  // @ts-ignore
  y = doc.lastAutoTable.finalY + 7;

  if (y > pageHeight - 55) {
    doc.addPage('a4', 'portrait');
    y = 14;
  }

  // 4) Soru Bazlı Doğru / Yanlış / Boş Tablosu
  doc.setFont(fontName, 'bold');
  doc.setFontSize(10);
  doc.setTextColor(30, 58, 138);
  doc.text(txt('Soru Bazlı Doğru / Yanlış Kontrolü & Öğretmen Notları'), margin, y);
  y += 2.5;

  const qRows = report.questionResults.map((q) => {
    const statusText = q.status === 'DOGRU' ? 'DOĞRU' : q.status === 'YANLIS' ? 'YANLIŞ' : 'BOŞ';
    return [
      txt(`${q.testIndex}. Test · S${String(q.questionNumber).padStart(2, '0')}`),
      txt(q.topic),
      txt(q.studentAnswer === 'BOS' ? 'Boş' : q.studentAnswer),
      txt(q.correctAnswer),
      txt(statusText),
      txt(q.teachingNote),
    ];
  });

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [[txt('Test / Soru'), txt('Konu / Kazanım'), txt('Senin'), txt('Doğru'), txt('Durum'), txt('Öğrenme Notu')]],
    body: qRows,
    theme: 'grid',
    headStyles: {
      fillColor: [2, 132, 199],
      textColor: 255,
      fontSize: 7.5,
      fontStyle: 'bold',
      font: fontName,
    },
    styles: {
      fontSize: 7.2,
      cellPadding: 2.1,
      font: fontName,
      textColor: [30, 41, 59],
      valign: 'middle',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { cellWidth: 23, fontStyle: 'bold' },
      1: { cellWidth: 37 },
      2: { cellWidth: 13, halign: 'center', fontStyle: 'bold' },
      3: { cellWidth: 13, halign: 'center', fontStyle: 'bold' },
      4: { cellWidth: 18, halign: 'center', fontStyle: 'bold' },
      5: { cellWidth: 'auto' },
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 4) {
        const val = String(data.cell.raw || '');
        if (val.includes('DOGRU') || val.includes('DOĞRU')) {
          data.cell.styles.fillColor = [236, 253, 245];
          data.cell.styles.textColor = [21, 128, 61];
        } else if (val.includes('YANLIS') || val.includes('YANLIŞ')) {
          data.cell.styles.fillColor = [255, 241, 242];
          data.cell.styles.textColor = [190, 18, 60];
        } else {
          data.cell.styles.fillColor = [255, 251, 235];
          data.cell.styles.textColor = [180, 83, 9];
        }
      }
    },
  });

  // 5) Sonraki Adım Çalışma Planı
  // @ts-ignore
  y = doc.lastAutoTable.finalY + 7;
  if (report.actionPlan && report.actionPlan.length > 0) {
    if (y > pageHeight - 40) {
      doc.addPage('a4', 'portrait');
      y = 14;
    }

    const planLines = report.actionPlan.map((step, i) => txt(`${i + 1}. ${step}`));
    const wrappedPlan: string[] = [];
    planLines.forEach((line) => {
      const split = doc.splitTextToSize(line, usableWidth - 10);
      wrappedPlan.push(...split);
    });

    const boxH = Math.max(18, wrappedPlan.length * 4.4 + 10);
    doc.setFillColor(240, 253, 244);
    doc.setDrawColor(134, 239, 172);
    doc.setLineWidth(0.35);
    doc.roundedRect(margin, y, usableWidth, boxH, 2.2, 2.2, 'FD');

    doc.setFont(fontName, 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(21, 128, 61);
    doc.text(txt('SONRAKİ ADIM · KİŞİSEL ÇALIŞMA PLANI'), margin + 4, y + 5.5);

    doc.setFont(fontName, 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(30, 41, 59);
    doc.text(wrappedPlan, margin + 4, y + 10.5);
  }

  // Sayfa numaraları & alt bilgi
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont(fontName, 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(59, 130, 246);
    doc.text(txt('okulGO AI · Optik Cevap Analizi & Eksik Konu Öğrenme Raporu'), margin, pageHeight - 4.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`Sayfa ${p} / ${totalPages}`, pageWidth - margin, pageHeight - 4.5, { align: 'right' });
  }

  const fileSlug = trToAscii(report.bookTitle || 'Test').replace(/[^a-zA-Z0-9]+/g, '_');
  doc.save(`okulGO_AI_Optik_Analiz_Raporu_${fileSlug}.pdf`);
}

// ============================================================================
// OYUN PERFORMANS RAPORU (PDF) - Her oyundan sonra otomatik & manuel indirilir
// ============================================================================
export async function exportGameReportToPDF(report: GameReportPayload): Promise<void> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const hasTurkishFont = await ensureTurkishFonts(doc);
  const fontName = hasTurkishFont ? 'LiberationSans' : 'helvetica';
  const txt = (val: string | undefined | null) => (hasTurkishFont ? String(val || '') : trToAscii(val));

  const pageWidth = doc.internal.pageSize.getWidth(); // 210
  const pageHeight = doc.internal.pageSize.getHeight(); // 297
  const margin = 10;
  const usableWidth = pageWidth - margin * 2;

  drawBluePrinterHeader(
    doc,
    pageWidth,
    margin,
    fontName,
    txt(`${report.gameTitle} - Oyun Performans Raporu`),
    txt(`Öğrenci: ${report.studentName || 'Öğrenci'}  ·  Sınıf: ${report.grade}  ·  Ders: ${report.subject}`),
    txt(`${report.mechanicLabel} · ${'★'.repeat(report.stars)}${'☆'.repeat(Math.max(0, 3 - report.stars))}`),
    txt(`Tarih: ${new Date(report.completedAt || Date.now()).toLocaleString('tr-TR')}`)
  );

  // KPI Kutuları (Puan, Doğru, Yanlış, Başarı)
  let y = 30;
  const kpiGap = 3;
  const kpiW = (usableWidth - kpiGap * 3) / 4;
  const kpis: Array<{ label: string; value: string; tint: [number, number, number]; border: [number, number, number]; text: [number, number, number] }> = [
    { label: 'TOPLAM PUAN', value: `${report.score} Puan`, tint: [239, 246, 255], border: [147, 197, 253], text: [29, 78, 216] },
    { label: 'DOĞRU SAYISI', value: `${report.correctCount}`, tint: [236, 253, 245], border: [167, 243, 208], text: [21, 128, 61] },
    { label: 'YANLIŞ / DENEME', value: `${report.wrongCount} Yanlış`, tint: [255, 241, 242], border: [254, 205, 211], text: [190, 18, 60] },
    { label: 'BAŞARI YÜZDESİ', value: `%${report.accuracyPercent}`, tint: [255, 247, 237], border: [253, 186, 116], text: [194, 65, 12] },
  ];

  kpis.forEach((k, i) => {
    const kx = margin + i * (kpiW + kpiGap);
    doc.setFillColor(...k.tint);
    doc.setDrawColor(...k.border);
    doc.setLineWidth(0.35);
    doc.roundedRect(kx, y, kpiW, 16, 2, 2, 'FD');

    doc.setFont(fontName, 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(...k.text);
    doc.text(txt(k.label), kx + 3, y + 5.5);

    doc.setFontSize(11);
    doc.text(txt(k.value), kx + 3, y + 12.5);
  });

  y += 22;

  // Konu ve Değerlendirme Özeti
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(margin, y, usableWidth, 16, 2, 2, 'FD');
  doc.setFont(fontName, 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(30, 58, 138);
  doc.text(txt(`Maarif Konusu: ${report.topicName}`), margin + 4, y + 6);
  doc.setFont(fontName, 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(51, 65, 85);
  const summaryNote =
    report.accuracyPercent >= 85
      ? 'Mükemmel performans! Konuyu yüksek doğrulukla kavradın ve 3 yıldız kazandın.'
      : report.accuracyPercent >= 55
      ? 'Güzel ilerleme! Yanlış yaptığın adımları Hata Kutusundan tekrar ederek 3 yıldıza ulaşabilirsin.'
      : 'Konu başlangıç aşamasında! Aşağıdaki tur tablosunu inceleyip Hata Kutusundan tekrar çözmeni öneririz.';
  doc.text(txt(summaryNote), margin + 4, y + 11.8);

  y += 21;

  doc.setFont(fontName, 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(30, 58, 138);
  doc.text(txt('Tur Bazlı Oyun Performansı ve Doğru Yanıtlar'), margin, y);
  y += 2.5;

  const rows =
    report.itemsLog.length > 0
      ? report.itemsLog.map((item) => [
          txt(`#${item.roundNumber}`),
          txt(item.prompt),
          txt(item.studentAnswer),
          txt(item.correctAnswer),
          txt(item.isCorrect ? 'DOĞRU' : 'YANLIŞ'),
          txt(item.explanation),
        ])
      : [[txt('1'), txt(report.topicName), txt(`${report.correctCount} Doğru`), txt(`${report.totalAttempts} Deneme`), txt(`%${report.accuracyPercent}`), txt('Oyun başarıyla tamamlandı.')]];

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [[txt('Tur'), txt('Soru / Eşleşme'), txt('Senin Yanıtın'), txt('Doğru Yanıt'), txt('Durum'), txt('Açıklama')]],
    body: rows,
    theme: 'grid',
    headStyles: { fillColor: [37, 99, 235], textColor: 255, fontSize: 7.5, fontStyle: 'bold', font: fontName },
    styles: { fontSize: 7.1, cellPadding: 2.2, font: fontName, textColor: [30, 41, 59], valign: 'top' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center', fontStyle: 'bold' },
      1: { cellWidth: 46 },
      2: { cellWidth: 28 },
      3: { cellWidth: 28 },
      4: { cellWidth: 18, halign: 'center', fontStyle: 'bold' },
      5: { cellWidth: 'auto' },
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 4) {
        const val = String(data.cell.raw || '');
        if (val.includes('DOĞRU') || val.includes('DOGRU')) {
          data.cell.styles.fillColor = [236, 253, 245];
          data.cell.styles.textColor = [21, 128, 61];
        } else {
          data.cell.styles.fillColor = [255, 241, 242];
          data.cell.styles.textColor = [190, 18, 60];
        }
      }
    },
  });

  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont(fontName, 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(59, 130, 246);
    doc.text(txt('okulGO · Maarif Konu Oyunları Performans Raporu'), margin, pageHeight - 5);
    doc.setTextColor(100, 116, 139);
    doc.text(`Sayfa ${p} / ${totalPages}`, pageWidth - margin, pageHeight - 5, { align: 'right' });
  }

  const slug = trToAscii(report.gameTitle || 'Oyun').replace(/[^a-zA-Z0-9]+/g, '_');
  doc.save(`okulGO_Oyun_Raporu_${slug}.pdf`);
}

// ============================================================================
// HATA KUTUSU RAPORU (PDF)
// ============================================================================
export async function exportMistakeBoxReportToPDF(params: {
  studentName?: string;
  grade: string;
  mistakes: MistakeEntry[];
}): Promise<void> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const hasTurkishFont = await ensureTurkishFonts(doc);
  const fontName = hasTurkishFont ? 'LiberationSans' : 'helvetica';
  const txt = (val: string | undefined | null) => (hasTurkishFont ? String(val || '') : trToAscii(val));

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 10;
  const usableWidth = pageWidth - margin * 2;

  const gameCount = params.mistakes.filter((m) => m.sourceType === 'game').length;
  const testCount = params.mistakes.filter((m) => m.sourceType === 'test').length;

  drawBluePrinterHeader(
    doc,
    pageWidth,
    margin,
    fontName,
    txt(`${params.grade} Akıllı Hata Kutusu Raporu`),
    txt(`Öğrenci: ${params.studentName || 'Öğrenci'}  ·  Toplam Bekleyen Hata: ${params.mistakes.length}`),
    txt(`Oyun: ${gameCount} · Test: ${testCount}`),
    txt(`Tarih: ${new Date().toLocaleDateString('tr-TR')}`)
  );

  let y = 30;
  // Ders bazlı özet
  const subjectCounts = new Map<string, number>();
  params.mistakes.forEach((m) => {
    subjectCounts.set(m.subject, (subjectCounts.get(m.subject) || 0) + 1);
  });
  const summaryParts = Array.from(subjectCounts.entries()).map(([subj, cnt]) => `${subj}: ${cnt}`);

  doc.setFillColor(255, 247, 237);
  doc.setDrawColor(253, 186, 116);
  doc.roundedRect(margin, y, usableWidth, 14, 2, 2, 'FD');
  doc.setFont(fontName, 'bold');
  doc.setFontSize(8);
  doc.setTextColor(194, 65, 12);
  doc.text(txt('DERS BAZLI HATA DAĞILIMI'), margin + 4, y + 5.2);
  doc.setFont(fontName, 'normal');
  doc.setFontSize(7.6);
  doc.setTextColor(51, 65, 85);
  doc.text(
    txt(summaryParts.length > 0 ? summaryParts.join('  ·  ') : 'Kutuda bekleyen hata bulunmuyor!'),
    margin + 4,
    y + 10.6
  );

  y += 19;

  const rows =
    params.mistakes.length > 0
      ? params.mistakes.map((m, idx) => [
          txt(`${idx + 1}`),
          txt(`${m.subject}\n(${m.sourceType === 'game' ? 'Oyun' : 'Test'})`),
          txt(m.topicName),
          txt(m.prompt),
          txt(m.userWrongAnswer),
          txt(m.options[m.correctIndex] || '-'),
          txt(`${m.wrongCount} kez\n${m.explanation}`),
        ])
      : [[txt('-'), txt('-'), txt('-'), txt('Hata kutusu tamamen temiz! Tüm sorular başarıyla öğrenilmiş.'), txt('-'), txt('-'), txt('-')]];

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [[txt('#'), txt('Ders / Kaynak'), txt('Maarif Konusu'), txt('Soru'), txt('Yanlışın'), txt('Doğru Yanıt'), txt('Tekrar & Çözüm Açıklaması')]],
    body: rows,
    theme: 'grid',
    headStyles: { fillColor: [234, 88, 12], textColor: 255, fontSize: 7.3, fontStyle: 'bold', font: fontName },
    styles: { fontSize: 6.9, cellPadding: 2, font: fontName, textColor: [30, 41, 59], valign: 'top' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center', fontStyle: 'bold' },
      1: { cellWidth: 23, fontStyle: 'bold' },
      2: { cellWidth: 26 },
      3: { cellWidth: 42 },
      4: { cellWidth: 22, textColor: [190, 18, 60] },
      5: { cellWidth: 24, textColor: [21, 128, 61], fontStyle: 'bold' },
      6: { cellWidth: 'auto' },
    },
  });

  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont(fontName, 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(59, 130, 246);
    doc.text(txt('okulGO · Akıllı Hata Kutusu Çalışma Raporu'), margin, pageHeight - 5);
    doc.setTextColor(100, 116, 139);
    doc.text(`Sayfa ${p} / ${totalPages}`, pageWidth - margin, pageHeight - 5, { align: 'right' });
  }

  const slug = trToAscii(params.grade || 'Sinif').replace(/[^a-zA-Z0-9]+/g, '_');
  doc.save(`okulGO_Hata_Kutusu_Raporu_${slug}.pdf`);
}

// ============================================================================
// POMODORO ODAKLANMA RAPORU (PDF)
// ============================================================================
export async function exportPomodoroReportToPDF(params: {
  studentName?: string;
  grade?: string;
  sessions: Array<{ completedAt: string; workMinutes: number; breakMinutes: number; label: string }>;
  totalSessions: number;
  totalMinutes: number;
}): Promise<void> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const hasTurkishFont = await ensureTurkishFonts(doc);
  const fontName = hasTurkishFont ? 'LiberationSans' : 'helvetica';
  const txt = (val: string | undefined | null) => (hasTurkishFont ? String(val || '') : trToAscii(val));

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 10;
  const usableWidth = pageWidth - margin * 2;

  drawBluePrinterHeader(
    doc,
    pageWidth,
    margin,
    fontName,
    txt('Pomodoro Odaklanma & Çalışma Süresi Raporu'),
    txt(`Öğrenci: ${params.studentName || 'Öğrenci'}  ·  Sınıf: ${params.grade || 'Ortaokul'}`),
    txt(`${params.totalSessions} Oturum Tamamlandı`),
    txt(`Tarih: ${new Date().toLocaleDateString('tr-TR')}`)
  );

  let y = 30;
  const kpiW = (usableWidth - 6) / 3;
  const cards: Array<{ label: string; value: string; tint: [number, number, number]; border: [number, number, number]; text: [number, number, number] }> = [
    { label: 'TOPLAM OTURUM', value: `${params.totalSessions} Pomodoro`, tint: [239, 246, 255], border: [147, 197, 253], text: [29, 78, 216] },
    { label: 'TOPLAM ODAK SÜRESİ', value: `${params.totalMinutes} Dakika`, tint: [236, 253, 245], border: [167, 243, 208], text: [21, 128, 61] },
    { label: 'ORTALAMA OTURUM', value: `${params.totalSessions > 0 ? Math.round(params.totalMinutes / params.totalSessions) : 25} dk`, tint: [255, 247, 237], border: [253, 186, 116], text: [194, 65, 12] },
  ];

  cards.forEach((c, i) => {
    const cx = margin + i * (kpiW + 3);
    doc.setFillColor(...c.tint);
    doc.setDrawColor(...c.border);
    doc.roundedRect(cx, y, kpiW, 16, 2, 2, 'FD');
    doc.setFont(fontName, 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...c.text);
    doc.text(txt(c.label), cx + 3.5, y + 5.5);
    doc.setFontSize(11.5);
    doc.text(txt(c.value), cx + 3.5, y + 12.5);
  });

  y += 22;
  doc.setFont(fontName, 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(30, 58, 138);
  doc.text(txt('Tamamlanan Odaklanma Oturumları Geçmişi'), margin, y);
  y += 2.5;

  const rows =
    params.sessions.length > 0
      ? params.sessions.map((s, idx) => [
          txt(`${idx + 1}`),
          txt(new Date(s.completedAt).toLocaleString('tr-TR')),
          txt(s.label || 'Genel Ders Odaklanması'),
          txt(`${s.workMinutes} dk`),
          txt(`${s.breakMinutes} dk`),
          txt('Tamamlandı'),
        ])
      : [[txt('1'), txt(new Date().toLocaleString('tr-TR')), txt('Tamamlanan Pomodoro Kaydı'), txt(`${params.totalMinutes} dk`), txt('5 dk'), txt(`${params.totalSessions} Oturum`)]];

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [[txt('#'), txt('Tarih / Saat'), txt('Odak Konusu / Not'), txt('Çalışma'), txt('Mola'), txt('Durum')]],
    body: rows,
    theme: 'grid',
    headStyles: { fillColor: [37, 99, 235], textColor: 255, fontSize: 7.5, fontStyle: 'bold', font: fontName },
    styles: { fontSize: 7.4, cellPadding: 2.3, font: fontName, textColor: [30, 41, 59] },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center', fontStyle: 'bold' },
      1: { cellWidth: 38 },
      2: { cellWidth: 'auto' },
      3: { cellWidth: 20, halign: 'center', fontStyle: 'bold' },
      4: { cellWidth: 18, halign: 'center' },
      5: { cellWidth: 26, halign: 'center', textColor: [21, 128, 61], fontStyle: 'bold' },
    },
  });

  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont(fontName, 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(59, 130, 246);
    doc.text(txt('okulGO · Pomodoro Odaklanma Raporu'), margin, pageHeight - 5);
    doc.setTextColor(100, 116, 139);
    doc.text(`Sayfa ${p} / ${totalPages}`, pageWidth - margin, pageHeight - 5, { align: 'right' });
  }

  doc.save(`okulGO_Pomodoro_Raporu_${new Date().toISOString().slice(0, 10)}.pdf`);
}

// ============================================================================
// BİLGİ DÜELLOSU RAPORU (PDF)
// ============================================================================
export async function exportDuelReportToPDF(params: {
  grade: string;
  subject: string;
  topicName: string;
  modeLabel: string;
  players: Array<{ name: string; score: number; correctCount: number }>;
  totalQuestions: number;
  questionsSummary?: Array<{ prompt: string; correctAnswer: string }>;
}): Promise<void> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const hasTurkishFont = await ensureTurkishFonts(doc);
  const fontName = hasTurkishFont ? 'LiberationSans' : 'helvetica';
  const txt = (val: string | undefined | null) => (hasTurkishFont ? String(val || '') : trToAscii(val));

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 10;

  const sorted = [...params.players].sort((a, b) => b.score - a.score);
  const winner = sorted[0];

  drawBluePrinterHeader(
    doc,
    pageWidth,
    margin,
    fontName,
    txt(`${params.subject} · Arkadaşla Bilgi Düellosu Raporu`),
    txt(`Sınıf: ${params.grade}  ·  Konu: ${params.topicName}  ·  Mod: ${params.modeLabel}`),
    txt(winner ? `Kazanan: ${winner.name}` : 'Düello Tamamlandı'),
    txt(`Tarih: ${new Date().toLocaleDateString('tr-TR')}`)
  );

  let y = 30;
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [[txt('Sıra'), txt('Öğrenci Adı'), txt('Toplam Puan'), txt('Doğru Sayısı'), txt('Başarı Oranı')]],
    body: sorted.map((p, idx) => [
      txt(`${idx + 1}.`),
      txt(p.name),
      txt(`${p.score} Puan`),
      txt(`${p.correctCount} / ${params.totalQuestions}`),
      txt(`%${params.totalQuestions > 0 ? Math.round((p.correctCount / params.totalQuestions) * 100) : 0}`),
    ]),
    theme: 'grid',
    headStyles: { fillColor: [37, 99, 235], textColor: 255, fontSize: 8, fontStyle: 'bold', font: fontName },
    styles: { fontSize: 8, cellPadding: 2.5, font: fontName, textColor: [30, 41, 59] },
  });

  if (params.questionsSummary && params.questionsSummary.length > 0) {
    // @ts-ignore
    y = doc.lastAutoTable.finalY + 8;
    doc.setFont(fontName, 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(30, 58, 138);
    doc.text(txt('Düello Soruları ve Doğru Cevap Anahtarı'), margin, y);
    y += 2.5;

    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [[txt('#'), txt('Soru'), txt('Doğru Cevap')]],
      body: params.questionsSummary.map((q, idx) => [txt(`${idx + 1}`), txt(q.prompt), txt(q.correctAnswer)]),
      theme: 'grid',
      headStyles: { fillColor: [2, 132, 199], textColor: 255, fontSize: 7.5, fontStyle: 'bold', font: fontName },
      styles: { fontSize: 7.2, cellPadding: 2.2, font: fontName, textColor: [30, 41, 59] },
      columnStyles: {
        0: { cellWidth: 10, halign: 'center', fontStyle: 'bold' },
        1: { cellWidth: 'auto' },
        2: { cellWidth: 46, fontStyle: 'bold', textColor: [21, 128, 61] },
      },
    });
  }

  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont(fontName, 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(59, 130, 246);
    doc.text(txt('okulGO · Arkadaşla Maarif Bilgi Düellosu Raporu'), margin, pageHeight - 5);
    doc.setTextColor(100, 116, 139);
    doc.text(`Sayfa ${p} / ${totalPages}`, pageWidth - margin, pageHeight - 5, { align: 'right' });
  }

  doc.save(`okulGO_Bilgi_Duellosu_Raporu_${new Date().toISOString().slice(0, 10)}.pdf`);
}

// ============================================================================
// HAFTALIK GELİŞİM KARNESİ (TEK TIK PDF)
// ============================================================================
export interface WeeklyReportCardPayload {
  studentName: string;
  grade: string;
  streakDays: number;
  xp: number;
  level: number;
  levelTitle: string;
  totalPlannedHours: number;
  totalStudiedHours: number;
  overallSuccessPercent: number;
  completedTopics: number;
  totalTopics: number;
  pomodoroCount: number;
  gamesPlayedCount: number;
  testsCompletedCount: number;
  totalQuestionsSolved: number;
  weeklyHours: Array<{
    fullDay: string;
    planlananSaat: number;
    calisilanSaat: number;
  }>;
  subjectSummary: Array<{
    subject: string;
    basariYuzdesi: number;
    tamamlananKonu: number;
    toplamKonu: number;
  }>;
  unlockedBadges: string[];
}

export async function exportWeeklyReportCardToPDF(
  payload: WeeklyReportCardPayload
): Promise<void> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const hasTurkishFont = await ensureTurkishFonts(doc);
  const fontName = hasTurkishFont ? 'LiberationSans' : 'helvetica';
  const txt = (val: string | undefined | null) =>
    hasTurkishFont ? String(val || '') : trToAscii(val);

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 10;
  const usableWidth = pageWidth - margin * 2;

  drawBluePrinterHeader(
    doc,
    pageWidth,
    margin,
    fontName,
    txt(`${payload.studentName || 'Öğrenci'} · Haftalık Gelişim Karnesi`),
    txt(
      `Sınıf: ${payload.grade}  ·  Seviye ${payload.level} (${payload.levelTitle})  ·  ${payload.xp} XP`
    ),
    txt(`SERİ: ${payload.streakDays} GÜN`),
    txt(`Tarih: ${new Date().toLocaleDateString('tr-TR')}`)
  );

  let y = 28.5;
  const kpiGap = 3;
  const kpiW = (usableWidth - kpiGap * 3) / 4;
  const kpiH = 17;

  const kpis: Array<{
    label: string;
    value: string;
    sub: string;
    tint: [number, number, number];
    border: [number, number, number];
    text: [number, number, number];
  }> = [
    {
      label: 'ÇALIŞILAN SÜRE',
      value: `${payload.totalStudiedHours} saat`,
      sub: `Plan: ${payload.totalPlannedHours} saat`,
      tint: [239, 246, 255],
      border: [147, 197, 253],
      text: [29, 78, 216],
    },
    {
      label: 'KONU BAŞARISI',
      value: `%${payload.overallSuccessPercent}`,
      sub: `${payload.completedTopics}/${payload.totalTopics} Konu`,
      tint: [236, 253, 245],
      border: [167, 243, 208],
      text: [21, 128, 61],
    },
    {
      label: 'ÇÖZÜLEN SORU',
      value: `${payload.totalQuestionsSolved} soru`,
      sub: `${payload.testsCompletedCount} Test`,
      tint: [255, 247, 237],
      border: [253, 186, 116],
      text: [194, 65, 12],
    },
    {
      label: 'ODAK & OYUN',
      value: `${payload.pomodoroCount} Pomodoro`,
      sub: `${payload.gamesPlayedCount} Maarif Oyunu`,
      tint: [245, 243, 255],
      border: [196, 181, 253],
      text: [109, 40, 217],
    },
  ];

  kpis.forEach((k, idx) => {
    const cx = margin + idx * (kpiW + kpiGap);
    doc.setFillColor(...k.tint);
    doc.setDrawColor(...k.border);
    doc.setLineWidth(0.35);
    doc.roundedRect(cx, y, kpiW, kpiH, 2, 2, 'FD');
    doc.setFont(fontName, 'bold');
    doc.setFontSize(6.4);
    doc.setTextColor(...k.text);
    doc.text(txt(k.label), cx + 3, y + 4.8);
    doc.setFontSize(10.8);
    doc.text(txt(k.value), cx + 3, y + 10.6);
    doc.setFont(fontName, 'normal');
    doc.setFontSize(6.6);
    doc.setTextColor(71, 85, 105);
    doc.text(txt(k.sub), cx + 3, y + 14.8);
  });

  y += 22.5;
  doc.setFont(fontName, 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(30, 58, 138);
  doc.text(txt('1. Haftalık Çalışma Saatleri Dağılımı (Pazartesi – Pazar)'), margin, y);
  y += 2.5;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [[txt('Gün'), txt('Planlanan Süre'), txt('Tamamlanan Süre'), txt('Durum Değerlendirmesi')]],
    body: payload.weeklyHours.map((d) => {
      const ratio =
        d.planlananSaat > 0 ? Math.round((d.calisilanSaat / d.planlananSaat) * 100) : d.calisilanSaat > 0 ? 100 : 0;
      const statusText =
        d.calisilanSaat <= 0
          ? 'Kayıt Girilmedi'
          : ratio >= 90
          ? 'Hedef Tamamlandı'
          : `Devam Ediyor (%${ratio})`;
      return [
        txt(d.fullDay),
        txt(`${d.planlananSaat} saat`),
        txt(`${d.calisilanSaat} saat`),
        txt(statusText),
      ];
    }),
    theme: 'grid',
    headStyles: { fillColor: [37, 99, 235], textColor: 255, fontSize: 7.5, fontStyle: 'bold', font: fontName },
    styles: { fontSize: 7.4, cellPadding: 2.0, font: fontName, textColor: [30, 41, 59] },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { cellWidth: 34, fontStyle: 'bold' },
      1: { cellWidth: 34, halign: 'center' },
      2: { cellWidth: 36, halign: 'center', fontStyle: 'bold', textColor: [29, 78, 216] },
      3: { cellWidth: 'auto' },
    },
  });

  // @ts-ignore
  y = doc.lastAutoTable.finalY + 7;
  doc.setFont(fontName, 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(30, 58, 138);
  doc.text(txt(`2. ${payload.grade} Ders Bazlı Maarif Modeli Başarısı`), margin, y);
  y += 2.5;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [[txt('Ders Adı'), txt('Tamamlanan Konu'), txt('Başarı Yüzdesi'), txt('Değerlendirme')]],
    body: payload.subjectSummary.map((s) => [
      txt(s.subject),
      txt(`${s.tamamlananKonu} / ${s.toplamKonu}`),
      txt(`%${s.basariYuzdesi}`),
      txt(
        s.basariYuzdesi >= 75
          ? 'Çok İyi'
          : s.basariYuzdesi >= 40
          ? 'Gelişiyor'
          : 'Tekrar Önerilir'
      ),
    ]),
    theme: 'grid',
    headStyles: { fillColor: [14, 165, 233], textColor: 255, fontSize: 7.5, fontStyle: 'bold', font: fontName },
    styles: { fontSize: 7.4, cellPadding: 2.0, font: fontName, textColor: [30, 41, 59] },
    alternateRowStyles: { fillColor: [240, 249, 255] },
    columnStyles: {
      0: { cellWidth: 56, fontStyle: 'bold' },
      1: { cellWidth: 38, halign: 'center' },
      2: { cellWidth: 34, halign: 'center', fontStyle: 'bold', textColor: [21, 128, 61] },
      3: { cellWidth: 'auto' },
    },
  });

  // @ts-ignore
  y = doc.lastAutoTable.finalY + 7;
  const remainingH = pageHeight - y - 14;
  if (remainingH >= 24) {
    doc.setFillColor(239, 246, 255);
    doc.setDrawColor(147, 197, 253);
    doc.roundedRect(margin, y, usableWidth, Math.min(34, remainingH), 2.5, 2.5, 'FD');

    doc.setFont(fontName, 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(29, 78, 216);
    doc.text(txt('KAZANILAN ROZETLER & HAFTALIK REHBERLİK NOTU'), margin + 4, y + 6);

    doc.setFont(fontName, 'normal');
    doc.setFontSize(7.6);
    doc.setTextColor(30, 41, 59);
    const badgeLine =
      payload.unlockedBadges.length > 0
        ? `Açılan Rozetler (${payload.unlockedBadges.length}): ${payload.unlockedBadges.join(' · ')}`
        : 'Henüz rozet açılmadı — günlük görevler ve Pomodoro oturumlarıyla ilk rozetini kazanabilirsin.';
    const wrappedBadges = doc.splitTextToSize(txt(badgeLine), usableWidth - 8).slice(0, 2);
    doc.text(wrappedBadges, margin + 4, y + 12.5);

    const adviceLine =
      payload.totalStudiedHours >= payload.totalPlannedHours && payload.totalStudiedHours > 0
        ? 'Tebrikler! Haftalık çalışma süreni başarıyla tutturdun. Gelecek hafta soru hızını artırmaya odaklan.'
        : 'Düzenli 25+5 dk Pomodoro blokları ve video sonu mini testleriyle eksik konularını hızlıca kapatabilirsin.';
    doc.text(doc.splitTextToSize(txt(adviceLine), usableWidth - 8).slice(0, 2), margin + 4, y + 23);
  }

  doc.setFont(fontName, 'normal');
  doc.setFontSize(7.4);
  doc.setTextColor(59, 130, 246);
  doc.text(
    txt('okulGO · Haftalık Gelişim Karnesi · Öğrenci Gelişim Çıktısı'),
    margin,
    pageHeight - 5
  );
  doc.setTextColor(100, 116, 139);
  doc.text('Sayfa 1 / 1', pageWidth - margin, pageHeight - 5, { align: 'right' });

  const safeName = trToAscii(payload.studentName || 'Ogrenci').replace(/[^a-zA-Z0-9]+/g, '_');
  doc.save(`okulGO_Haftalik_Karne_${safeName}_${new Date().toISOString().slice(0, 10)}.pdf`);
}

function addPdfPageFooters(
  doc: jsPDF,
  fontName: string,
  footerLabel: string,
  margin: number
) {
  const totalPages = doc.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.line(margin, pageHeight - 9, pageWidth - margin, pageHeight - 9);
    doc.setFont(fontName, 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(100, 116, 139);
    doc.text(footerLabel, margin, pageHeight - 5);
    doc.text(`Sayfa ${p} / ${totalPages}`, pageWidth - margin, pageHeight - 5, {
      align: 'right',
    });
  }
}

export async function exportRobiStlTopicPDF(
  lesson: ResourceLessonPackage,
  studentName?: string
) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const hasTr = await ensureTurkishFonts(doc);
  const fontName = hasTr ? 'LiberationSans' : 'helvetica';
  const txt = (s: string | undefined | null) => (hasTr ? s || '' : trToAscii(s));
  const robiDataUrl = await ensureRobiImageDataUrl();

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 12;
  const usableWidth = pageWidth - margin * 2;
  const accent = getSubjectRgb(lesson.detectedSubject);

  drawBluePrinterHeader(
    doc,
    pageWidth,
    margin,
    fontName,
    txt('Robi STL · Konu PDF'),
    txt(`Source to Lesson · ${lesson.grade} · ${lesson.detectedSubject} · ${lesson.detectedTopic} · ${lesson.estimatedMinutes} dk`),
    txt(studentName ? studentName.slice(0, 18) : 'KONU PDF'),
    txt(lesson.sourceLabel.slice(0, 22)),
    robiDataUrl
  );

  let y = 31;

  doc.setFont(fontName, 'bold');
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  const titleLines = doc.splitTextToSize(txt(lesson.title), usableWidth);
  doc.text(titleLines, margin, y);
  y += titleLines.length * 5.4 + 2;

  if (lesson.overviewSummary || lesson.gradeFitNote) {
    doc.setFont(fontName, 'normal');
    doc.setFontSize(8.7);
    doc.setTextColor(51, 65, 85);
    const overviewLines = doc.splitTextToSize(
      txt(lesson.overviewSummary || lesson.gradeFitNote),
      usableWidth
    );
    doc.text(overviewLines, margin, y);
    y += overviewLines.length * 4.2 + 3;
  }

  if (lesson.gradeFitNote) {
    const fitLines = doc.splitTextToSize(
      txt(`Sınıf Düzeyi Uyumu: ${lesson.gradeFitNote}`),
      usableWidth - 6
    );
    const fitBoxH = fitLines.length * 3.8 + 5;
    doc.setFillColor(239, 246, 255);
    doc.setDrawColor(191, 219, 254);
    doc.roundedRect(margin, y, usableWidth, fitBoxH, 2.5, 2.5, 'FD');
    doc.setFont(fontName, 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(30, 64, 175);
    doc.text(fitLines, margin + 3, y + 4.3);
    y += fitBoxH + 5;
  }

  // Full structured lecture sections (not truncated)
  for (const ch of lesson.chapters) {
    const bodyLines = doc.splitTextToSize(txt(ch.teachingContent), usableWidth - 6);
    const ruleLines = ch.keyRuleOrFormula
      ? doc.splitTextToSize(txt(`Altın Kural / Formül: ${ch.keyRuleOrFormula}`), usableWidth - 10)
      : [];
    const exProblemLines = ch.workedExample?.problem
      ? doc.splitTextToSize(txt(`Soru: ${ch.workedExample.problem}`), usableWidth - 10)
      : [];
    const exSolLines = ch.workedExample?.solution
      ? doc.splitTextToSize(txt(`Çözüm: ${ch.workedExample.solution}`), usableWidth - 10)
      : [];

    const estimatedBlockH =
      14 +
      bodyLines.length * 3.9 +
      (ruleLines.length > 0 ? ruleLines.length * 3.7 + 7 : 0) +
      (exProblemLines.length + exSolLines.length > 0
        ? (exProblemLines.length + exSolLines.length) * 3.7 + 11
        : 0);

    if (y + Math.min(estimatedBlockH, 62) > pageHeight - 16) {
      doc.addPage();
      y = margin + 4;
    }

    // Chapter header bar
    doc.setFillColor(...accent);
    doc.roundedRect(margin, y, usableWidth, 7.5, 2, 2, 'F');
    doc.setFont(fontName, 'bold');
    doc.setFontSize(9.2);
    doc.setTextColor(255, 255, 255);
    doc.text(
      txt(`${ch.chapterNumber}. ${ch.title}`),
      margin + 3,
      y + 5.1
    );
    doc.setFontSize(7.6);
    doc.text(txt(ch.timeLabel), pageWidth - margin - 3, y + 5, { align: 'right' });
    y += 10.5;

    // Summary line
    if (ch.summary) {
      doc.setFont(fontName, 'italic');
      doc.setFontSize(8);
      doc.setTextColor(71, 85, 105);
      const sumLines = doc.splitTextToSize(txt(ch.summary), usableWidth - 4);
      doc.text(sumLines, margin + 2, y);
      y += sumLines.length * 3.8 + 2.2;
    }

    // Teaching content paragraphs
    doc.setFont(fontName, 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    for (const para of bodyLines) {
      if (y > pageHeight - 16) {
        doc.addPage();
        y = margin + 4;
      }
      doc.text(para, margin + 2, y);
      y += 4.0;
    }
    y += 2;

    // Key Rule / Formula callout
    if (ruleLines.length > 0) {
      const ruleH = ruleLines.length * 3.8 + 5.5;
      if (y + ruleH > pageHeight - 15) {
        doc.addPage();
        y = margin + 4;
      }
      doc.setFillColor(235, 246, 255);
      doc.setDrawColor(...accent);
      doc.setLineWidth(0.35);
      doc.roundedRect(margin + 2, y, usableWidth - 4, ruleH, 2, 2, 'FD');
      doc.setFont(fontName, 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...accent);
      doc.text(ruleLines, margin + 5, y + 4.4);
      y += ruleH + 3;
    }

    // Worked example box
    if (exProblemLines.length + exSolLines.length > 0) {
      const exH = (exProblemLines.length + exSolLines.length) * 3.8 + 11.5;
      if (y + exH > pageHeight - 15) {
        doc.addPage();
        y = margin + 4;
      }
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.25);
      doc.roundedRect(margin + 2, y, usableWidth - 4, exH, 2, 2, 'FD');
      doc.setFont(fontName, 'bold');
      doc.setFontSize(8);
      doc.setTextColor(15, 23, 42);
      doc.text(
        txt(`Çözümlü Örnek: ${ch.workedExample.title || 'Örnek Soru'}`),
        margin + 5,
        y + 4.6
      );
      let ey = y + 8.6;
      doc.setFont(fontName, 'normal');
      doc.setFontSize(7.9);
      doc.setTextColor(30, 41, 59);
      doc.text(exProblemLines, margin + 5, ey);
      ey += exProblemLines.length * 3.8 + 1.5;
      doc.setFont(fontName, 'bold');
      doc.setTextColor(21, 128, 61);
      doc.text(exSolLines, margin + 5, ey);
      y += exH + 4.5;
    } else {
      y += 2;
    }
  }

  // Exam Tips Summary Table
  if (lesson.examTips.length > 0) {
    if (y > pageHeight - 45) {
      doc.addPage();
      y = margin + 4;
    }
    doc.setFont(fontName, 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(txt('Sınavlık Kritik Kavramlar & İpuçları'), margin, y);
    y += 3;

    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin, bottom: 14 },
      head: [[txt('Kavram / İpucu'), txt('Açıklama')]],
      body: lesson.examTips.map((t) => [txt(t.term), txt(t.detail)]),
      styles: {
        font: fontName,
        fontSize: 7.9,
        cellPadding: 2.5,
        textColor: [30, 41, 59],
        overflow: 'linebreak',
      },
      headStyles: {
        fillColor: [15, 23, 42],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
      },
      columnStyles: {
        0: { cellWidth: 52, fontStyle: 'bold' },
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
    });
  }

  addPdfPageFooters(
    doc,
    fontName,
    txt('okulGO · Robi STL (Source to Lesson) · Konu PDF'),
    margin
  );

  const safeTitle = trToAscii(lesson.title || 'Konu').replace(/[^a-zA-Z0-9]+/g, '_').slice(0, 40);
  doc.save(`okulGO_Robi_STL_Konu_${safeTitle}_${new Date().toISOString().slice(0, 10)}.pdf`);
}

export async function exportRobiStlStudyPDF(
  lesson: ResourceLessonPackage,
  studentName?: string
) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const hasTr = await ensureTurkishFonts(doc);
  const fontName = hasTr ? 'LiberationSans' : 'helvetica';
  const txt = (s: string | undefined | null) => (hasTr ? s || '' : trToAscii(s));
  const robiDataUrl = await ensureRobiImageDataUrl();

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 12;
  const usableWidth = pageWidth - margin * 2;
  const accent = getSubjectRgb(lesson.detectedSubject);
  const optionLetters = ['A', 'B', 'C', 'D', 'E'];

  drawBluePrinterHeader(
    doc,
    pageWidth,
    margin,
    fontName,
    txt('Robi STL · Çalışma PDF'),
    txt(`Source to Lesson · Alıştırma Föyü · ${lesson.grade} · ${lesson.detectedSubject}`),
    txt(studentName ? studentName.slice(0, 18) : 'ÇALIŞMA FÖYÜ'),
    txt(lesson.detectedTopic.slice(0, 22)),
    robiDataUrl
  );

  let y = 30;

  // Printable student worksheet info bar
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(margin, y, usableWidth, 10, 2, 2, 'FD');
  doc.setFont(fontName, 'bold');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  doc.text(txt(`Ad Soyad: ${studentName || '____________________'}`), margin + 3, y + 6.2);
  doc.text(txt(`Tarih: ____ / ____ / 202_`), margin + 76, y + 6.2);
  doc.text(txt(`Süre: ${lesson.estimatedMinutes} dk`), margin + 125, y + 6.2);
  doc.text(txt(`Puan: ______ / 100`), pageWidth - margin - 3, y + 6.2, { align: 'right' });
  y += 14.5;

  doc.setFont(fontName, 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  const titleLines = doc.splitTextToSize(txt(`${lesson.title} — Çalışma Föyü`), usableWidth);
  doc.text(titleLines, margin, y);
  y += titleLines.length * 5 + 3;

  // Section 1: Chapter Checklist
  doc.setFont(fontName, 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...accent);
  doc.text(txt('1. Çalışma Kontrol Listesi'), margin, y);
  y += 3;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin, bottom: 14 },
    head: [[txt('Durum'), txt('Bölüm'), txt('Kısa Tekrar Hedefi')]],
    body: lesson.chapters.map((ch) => [
      txt('[   ]'),
      txt(`${ch.chapterNumber}. ${ch.title}`),
      txt(ch.summary || ch.keyRuleOrFormula || ''),
    ]),
    styles: {
      font: fontName,
      fontSize: 7.8,
      cellPadding: 2.3,
      textColor: [30, 41, 59],
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: accent,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    columnStyles: {
      0: { cellWidth: 15, halign: 'center', fontStyle: 'bold' },
      1: { cellWidth: 62, fontStyle: 'bold' },
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
  });

  // @ts-ignore
  y = (doc.lastAutoTable?.finalY || y + 25) + 6;

  // Section 2: Practice Flashcards (answer blank to write on paper)
  if (lesson.flashcards.length > 0) {
    if (y > pageHeight - 46) {
      doc.addPage();
      y = margin + 4;
    }
    doc.setFont(fontName, 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...accent);
    doc.text(txt('2. Kendini Dene · Kavram Kartları (Kendi cevabını yaz)'), margin, y);
    y += 3;

    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin, bottom: 14 },
      head: [[txt('#'), txt('Kavram / Soru'), txt('İpucu'), txt('Cevabım')]],
      body: lesson.flashcards.map((fc, idx) => [
        String(idx + 1),
        txt(fc.front),
        txt(fc.hint || '—'),
        '',
      ]),
      styles: {
        font: fontName,
        fontSize: 7.8,
        cellPadding: 3.2,
        minCellHeight: 11,
        textColor: [30, 41, 59],
        overflow: 'linebreak',
      },
      headStyles: {
        fillColor: [30, 64, 175],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
      },
      columnStyles: {
        0: { cellWidth: 10, halign: 'center', fontStyle: 'bold' },
        1: { cellWidth: 64, fontStyle: 'bold' },
        2: { cellWidth: 42, textColor: [71, 85, 105] },
        3: { cellWidth: 70 },
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
    });

    // @ts-ignore
    y = (doc.lastAutoTable?.finalY || y + 25) + 6;
  }

  // Section 3: Practice Quiz (no answers spoiled here)
  if (lesson.quizQuestions.length > 0) {
    if (y > pageHeight - 48) {
      doc.addPage();
      y = margin + 4;
    }
    doc.setFont(fontName, 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...accent);
    doc.text(txt('3. Değerlendirme Soruları (Cevap Anahtarı Son Sayfada)'), margin, y);
    y += 5;

    lesson.quizQuestions.forEach((q, qIdx) => {
      const promptLines = doc.splitTextToSize(
        txt(`${qIdx + 1}. ${q.prompt}`),
        usableWidth - 6
      );
      const optLinesCount = q.options.reduce((acc, opt, oIdx) => {
        const lines = doc.splitTextToSize(
          txt(`( ) ${optionLetters[oIdx] || oIdx + 1}) ${opt}`),
          usableWidth - 12
        );
        return acc + lines.length;
      }, 0);
      const qBoxH = promptLines.length * 4 + optLinesCount * 3.8 + 8;

      if (y + qBoxH > pageHeight - 15) {
        doc.addPage();
        y = margin + 4;
      }

      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.25);
      doc.roundedRect(margin, y, usableWidth, qBoxH, 2, 2, 'FD');

      let qy = y + 5;
      doc.setFont(fontName, 'bold');
      doc.setFontSize(8.3);
      doc.setTextColor(15, 23, 42);
      doc.text(promptLines, margin + 3, qy);
      qy += promptLines.length * 4 + 1.5;

      doc.setFont(fontName, 'normal');
      doc.setFontSize(8);
      doc.setTextColor(51, 65, 85);
      q.options.forEach((opt, oIdx) => {
        const lines = doc.splitTextToSize(
          txt(`( ) ${optionLetters[oIdx] || oIdx + 1}) ${opt}`),
          usableWidth - 12
        );
        doc.text(lines, margin + 6, qy);
        qy += lines.length * 3.8;
      });

      y += qBoxH + 3.5;
    });
  }

  // Section 4: Lined Notes Area
  if (y > pageHeight - 42) {
    doc.addPage();
    y = margin + 4;
  } else {
    y += 2;
  }
  doc.setFont(fontName, 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...accent);
  doc.text(txt('4. Kendi Notlarım & Önemli Formüller'), margin, y);
  y += 4;
  const lineCount = Math.max(4, Math.min(8, Math.floor((pageHeight - y - 16) / 7)));
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.25);
  for (let i = 0; i < lineCount; i++) {
    doc.line(margin, y + i * 7, pageWidth - margin, y + i * 7);
  }

  // Final Page: Answer Key & Flashcard Solutions
  if (lesson.quizQuestions.length > 0 || lesson.flashcards.length > 0) {
    doc.addPage();
    let ay = margin + 4;

    doc.setFont(fontName, 'bold');
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text(txt('Cevap Anahtarı & Kısa Çözümler'), margin, ay);
    doc.setFont(fontName, 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      txt('Soruları tamamladıktan sonra kontrol etmek için bu sayfayı kullanabilirsin.'),
      margin,
      ay + 4.5
    );
    ay += 9;

    if (lesson.quizQuestions.length > 0) {
      autoTable(doc, {
        startY: ay,
        margin: { left: margin, right: margin, bottom: 14 },
        head: [[txt('Soru'), txt('Doğru'), txt('Açıklama / Kısa Çözüm')]],
        body: lesson.quizQuestions.map((q, idx) => [
          txt(`${idx + 1}. ${q.prompt.slice(0, 72)}${q.prompt.length > 72 ? '…' : ''}`),
          optionLetters[q.correctIndex] || String(q.correctIndex + 1),
          txt(q.explanation || '—'),
        ]),
        styles: {
          font: fontName,
          fontSize: 7.7,
          cellPadding: 2.3,
          textColor: [30, 41, 59],
          overflow: 'linebreak',
        },
        headStyles: {
          fillColor: [21, 128, 61],
          textColor: [255, 255, 255],
          fontStyle: 'bold',
        },
        columnStyles: {
          0: { cellWidth: 66 },
          1: { cellWidth: 16, halign: 'center', fontStyle: 'bold', textColor: [21, 128, 61] },
        },
        alternateRowStyles: {
          fillColor: [240, 253, 244],
        },
      });
      // @ts-ignore
      ay = (doc.lastAutoTable?.finalY || ay + 30) + 7;
    }

    if (lesson.flashcards.length > 0) {
      if (ay > pageHeight - 40) {
        doc.addPage();
        ay = margin + 4;
      }
      doc.setFont(fontName, 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(15, 23, 42);
      doc.text(txt('Kavram Kartları Cevapları'), margin, ay);
      ay += 3;

      autoTable(doc, {
        startY: ay,
        margin: { left: margin, right: margin, bottom: 14 },
        head: [[txt('#'), txt('Kavram / Soru'), txt('Doğru Cevap')]],
        body: lesson.flashcards.map((fc, idx) => [
          String(idx + 1),
          txt(fc.front),
          txt(fc.back),
        ]),
        styles: {
          font: fontName,
          fontSize: 7.7,
          cellPadding: 2.3,
          textColor: [30, 41, 59],
          overflow: 'linebreak',
        },
        headStyles: {
          fillColor: [15, 23, 42],
          textColor: [255, 255, 255],
          fontStyle: 'bold',
        },
        columnStyles: {
          0: { cellWidth: 10, halign: 'center', fontStyle: 'bold' },
          1: { cellWidth: 64, fontStyle: 'bold' },
        },
        alternateRowStyles: {
          fillColor: [248, 250, 252],
        },
      });
    }
  }

  addPdfPageFooters(
    doc,
    fontName,
    txt('okulGO · Robi STL (Source to Lesson) · Çalışma PDF'),
    margin
  );

  const safeTitle = trToAscii(lesson.title || 'Calisma').replace(/[^a-zA-Z0-9]+/g, '_').slice(0, 40);
  doc.save(`okulGO_Robi_STL_Calisma_${safeTitle}_${new Date().toISOString().slice(0, 10)}.pdf`);
}

export async function exportResourceLessonToPDF(
  lesson: ResourceLessonPackage,
  studentName?: string
) {
  return exportRobiStlTopicPDF(lesson, studentName);
}

export async function exportTrialReportToPDF(
  report: TrialReportItem,
  studentName?: string
): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const hasTrFont = await ensureTurkishFonts(doc);
  const fontName = hasTrFont ? 'LiberationSans' : 'helvetica';
  const txt = (value: string) => (hasTrFont ? value : trToAscii(value));
  const robiDataUrl = await ensureRobiImageDataUrl();

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 12;
  const contentWidth = pageWidth - margin * 2;
  const brandBlue: [number, number, number] = M3_PDF.primary;

  drawBluePrinterHeader(
    doc,
    pageWidth,
    margin,
    fontName,
    txt(report.examTitle),
    txt(`Öğrenci: ${studentName || 'Öğrenci'} · Sınıf: ${report.grade} · Tarih: ${report.examDate}`),
    txt('DENEME RAPORU'),
    txt(`${report.totalNet.toFixed(2)} Net`),
    robiDataUrl
  );

  let y = 29;
  const stats = [
    { label: 'Toplam Net', val: report.totalNet.toFixed(2) },
    { label: 'İsabet', val: `%${report.overallAccuracyPercent}` },
    { label: 'Doğru', val: String(report.totalCorrect) },
    { label: 'Yanlış', val: String(report.totalWrong) },
    { label: 'Boş', val: String(report.totalBlank) },
  ];
  const boxW = (contentWidth - 12) / 5;
  stats.forEach((st, idx) => {
    const x = margin + idx * (boxW + 3);
    doc.setFillColor(...M3_PDF.surfaceLow);
    doc.setDrawColor(...M3_PDF.outline);
    doc.setLineWidth(0.3);
    doc.roundedRect(x, y, boxW, 13.5, 3.0, 3.0, 'FD');
    doc.setTextColor(...M3_PDF.primaryDeep);
    doc.setFont(fontName, 'bold');
    doc.setFontSize(7.2);
    doc.text(txt(st.label), x + boxW / 2, y + 4.8, { align: 'center' });
    doc.setTextColor(...M3_PDF.primaryDark);
    doc.setFontSize(10);
    doc.text(txt(st.val), x + boxW / 2, y + 10.6, { align: 'center' });
  });

  y += 18;
  doc.setTextColor(15, 23, 42);
  doc.setFont(fontName, 'bold');
  doc.setFontSize(10);
  doc.text(txt('1. Deneme Analiz Özeti'), margin, y);
  y += 4.5;
  doc.setFont(fontName, 'normal');
  doc.setFontSize(8.5);
  const sumLines = doc.splitTextToSize(txt(report.reportSummary), contentWidth);
  doc.text(sumLines, margin, y);
  y += sumLines.length * 4 + 3;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [[txt('Ders'), txt('Net'), txt('Durum'), txt('Teşhis & Öneri')]],
    body: report.subjectAnalyses.map((a) => [
      txt(a.subject),
      txt(`${a.net.toFixed(2)} (%${a.accuracyPercent})`),
      txt(a.status),
      txt(`${a.diagnosis} Öneri: ${a.recommendedAction}`),
    ]),
    styles: { font: fontName, fontSize: 7.8, cellPadding: 2.3, textColor: [30, 41, 59] },
    headStyles: { fillColor: brandBlue, textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 32, fontStyle: 'bold' },
      1: { cellWidth: 24 },
      2: { cellWidth: 26 },
    },
  });

  // @ts-ignore
  y = (doc.lastAutoTable?.finalY || y + 35) + 7;
  if (y > pageHeight - 50) {
    doc.addPage();
    y = margin + 4;
  }

  doc.setTextColor(15, 23, 42);
  doc.setFont(fontName, 'bold');
  doc.setFontSize(10);
  doc.text(txt('2. Tavsiye Raporu (Hissettiklerin ve İsteklerin İçin)'), margin, y);
  y += 5;

  const adviceRows = [
    [txt('Genel Koç Mesajı'), txt(report.adviceReport.empathyMessage)],
    [txt('Hissettiklerine Yanıt'), txt(report.adviceReport.responseToFeelings)],
    [txt('İsteklerine Yanıt'), txt(report.adviceReport.responseToWishes)],
    ...report.adviceReport.recommendations.map((r) => [txt(`${r.category}: ${r.title}`), txt(r.guidance)]),
  ];

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [[txt('Başlık'), txt('Tavsiye & Aksiyon')]],
    body: adviceRows,
    styles: { font: fontName, fontSize: 7.8, cellPadding: 2.3, textColor: [30, 41, 59] },
    headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: { 0: { cellWidth: 46, fontStyle: 'bold' } },
  });

  // @ts-ignore
  y = (doc.lastAutoTable?.finalY || y + 35) + 7;
  if (y > pageHeight - 50) {
    doc.addPage();
    y = margin + 4;
  }

  doc.setTextColor(15, 23, 42);
  doc.setFont(fontName, 'bold');
  doc.setFontSize(10);
  doc.text(txt(`3. Haftalık Çalışma Programı (${report.studySchedule.totalWeeklyHours} Saat/Hafta)`), margin, y);
  y += 4;

  const schedRows: string[][] = [];
  report.studySchedule.weeklyDays.forEach((day) => {
    day.timeSlots.forEach((slot, sIdx) => {
      schedRows.push([
        txt(sIdx === 0 ? day.dayName : ''),
        txt(slot.timeRange),
        txt(slot.subject),
        txt(`${slot.mebTopic} (${slot.activityType})`),
      ]);
    });
  });

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [[txt('Gün'), txt('Saat'), txt('Ders'), txt('Konu & Çalışma Türü')]],
    body: schedRows,
    styles: { font: fontName, fontSize: 7.6, cellPadding: 2.1, textColor: [30, 41, 59] },
    headStyles: { fillColor: brandBlue, textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 25, fontStyle: 'bold' },
      1: { cellWidth: 28 },
      2: { cellWidth: 34, fontStyle: 'bold' },
    },
  });

  const safeTitle = trToAscii(report.examTitle || 'Deneme_Raporu').replace(/[^a-zA-Z0-9]+/g, '_').slice(0, 40);
  doc.save(`okulGO_Deneme_Raporu_${safeTitle}_${report.examDate}.pdf`);
}





export async function exportOkulGo2027CalendarToPDF(): Promise<void> {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const hasTrFont = await ensureTurkishFonts(doc);
  const fontName = hasTrFont ? 'LiberationSans' : 'helvetica';
  const txt = (value: string) => (hasTrFont ? value : trToAscii(value));
  const robiDataUrl = await ensureRobiImageDataUrl();

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 10;
  const contentWidth = pageWidth - margin * 2;
  const brandBlue: [number, number, number] = [13, 132, 255];

  const months2027 = [
    { name: 'Ocak 2027', days: 31, startDay: 4 },
    { name: 'Şubat 2027', days: 28, startDay: 0 },
    { name: 'Mart 2027', days: 31, startDay: 0 },
    { name: 'Nisan 2027', days: 30, startDay: 3 },
    { name: 'Mayıs 2027', days: 31, startDay: 5 },
    { name: 'Haziran 2027', days: 30, startDay: 1 },
    { name: 'Temmuz 2027', days: 31, startDay: 3 },
    { name: 'Ağustos 2027', days: 31, startDay: 6 },
    { name: 'Eylül 2027', days: 30, startDay: 2 },
    { name: 'Ekim 2027', days: 31, startDay: 4 },
    { name: 'Kasım 2027', days: 30, startDay: 0 },
    { name: 'Aralık 2027', days: 31, startDay: 2 },
  ];

  const drawCalendarPage = (monthSlice: typeof months2027, pageNum: number) => {
    if (pageNum > 1) doc.addPage();

    drawBluePrinterHeader(
      doc,
      pageWidth,
      margin,
      fontName,
      txt(`2027 Eğitim & Sınav Takvimi`),
      txt('Türkiye Yüzyılı Maarif Modeli · Yazılı Haftaları, LGS Provaları & Robi Günlük Çalışma Planı'),
      txt('ROBİ TAKVİM'),
      txt(`Bölüm ${pageNum} / 2 · A4 Yatay`),
      robiDataUrl
    );

    const startY = 28;
    const colW = (contentWidth - 8) / 3;
    const rowH = (pageHeight - startY - 14) / 2;

    monthSlice.forEach((m, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const x = margin + col * (colW + 4);
      const y = startY + row * (rowH + 3.5);
      const palette = DAY_THEME_PALETTE[(idx + (pageNum - 1) * 3) % DAY_THEME_PALETTE.length];

      // M3 Expressive tonal month card
      doc.setFillColor(...M3_PDF.surfaceLow);
      doc.setDrawColor(...M3_PDF.outline);
      doc.setLineWidth(0.32);
      doc.roundedRect(x, y, colW, rowH, 3.8, 3.8, 'FD');

      // Rounded pill month header
      doc.setFillColor(...M3_PDF.primaryContainer);
      doc.roundedRect(x + 2.5, y + 2.5, colW - 5, 7.6, 3.8, 3.8, 'F');
      drawM3RoundedPoly(doc, x + 7.2, y + 6.3, 2.3, 1.95, 8, palette.header, Math.PI / 8);

      doc.setTextColor(...M3_PDF.primaryDark);
      doc.setFont(fontName, 'bold');
      doc.setFontSize(9.2);
      doc.text(txt(m.name), x + colW / 2, y + 7.4, { align: 'center' });

      const daysOfWeek = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
      const cellW = (colW - 6) / 7;
      const cellH = (rowH - 19) / 6;
      let curY = y + 11.4;

      doc.setTextColor(...M3_PDF.primaryDeep);
      doc.setFont(fontName, 'bold');
      doc.setFontSize(7.1);
      daysOfWeek.forEach((d, dIdx) => {
        doc.text(txt(d), x + 3 + dIdx * cellW + cellW / 2, curY + 3.2, { align: 'center' });
      });

      curY += 5.4;
      doc.setFont(fontName, 'normal');
      doc.setFontSize(7.6);

      let dayNum = 1;
      const dayOfWeek = m.startDay;

      for (let week = 0; week < 6; week++) {
        if (dayNum > m.days) break;
        let curX = x + 3;

        for (let d = 0; d < 7; d++) {
          if (week === 0 && d < dayOfWeek) {
            // empty
          } else if (dayNum > m.days) {
            // empty
          } else {
            const isWeekend = d >= 5;
            let isSpecial = false;

            if (m.name.includes('Ocak') && dayNum === 15) isSpecial = true;
            if (m.name.includes('Şubat') && dayNum === 8) isSpecial = true;
            if (m.name.includes('Nisan') && (dayNum === 12 || dayNum === 23)) isSpecial = true;
            if (m.name.includes('Haziran') && dayNum === 18) isSpecial = true;
            if (m.name.includes('Eylül') && dayNum === 6) isSpecial = true;
            if (m.name.includes('Kasım') && dayNum === 10) isSpecial = true;

            if (isSpecial) {
              drawM3RoundedPoly(
                doc,
                curX + cellW / 2,
                curY + cellH / 2 - 0.5,
                3.4,
                2.85,
                8,
                brandBlue,
                Math.PI / 8
              );
              doc.setTextColor(255, 255, 255);
              doc.setFont(fontName, 'bold');
            } else if (isWeekend) {
              doc.setTextColor(122, 140, 168);
              doc.setFont(fontName, 'normal');
            } else {
              doc.setTextColor(...M3_PDF.ink);
              doc.setFont(fontName, 'normal');
            }

            doc.text(String(dayNum), curX + cellW / 2, curY + cellH / 2 + 0.6, { align: 'center' });
            dayNum++;
          }
          curX += cellW;
        }
        curY += cellH;
      }
    });

    // Subtle M3 polygon legend & footer
    drawM3RoundedPoly(doc, margin + 2.5, pageHeight - 6.0, 2.2, 1.85, 8, brandBlue, Math.PI / 8);
    doc.setFont(fontName, 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(...M3_PDF.primaryDark);
    doc.text(txt('Önemli Okul / Sınav Günü'), margin + 6.5, pageHeight - 5.0);

    doc.setFont(fontName, 'normal');
    doc.setTextColor(...M3_PDF.primary);
    doc.text(txt('· okulGO AI · Robi Destekli 2027 Yıllık Çalışma & Sınav Takvimi'), margin + 40.5, pageHeight - 5.0);
    doc.setTextColor(...M3_PDF.inkVariant);
    doc.text(`Sayfa ${pageNum} / 2`, pageWidth - margin, pageHeight - 5.0, { align: 'right' });
  };

  drawCalendarPage(months2027.slice(0, 6), 1);
  drawCalendarPage(months2027.slice(6, 12), 2);

  doc.save('okulGO_Robi_2027_Egitim_Takvimi.pdf');
}
