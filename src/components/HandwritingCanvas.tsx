import React, {
  useRef,
  useEffect,
  useState,
  useCallback,
  useImperativeHandle,
  forwardRef,
} from 'react';
import {
  PenTool,
  Highlighter,
  Eraser,
  Undo2,
  Redo2,
  Trash2,
  Wand2,
  Loader2,
  Camera,
  Sparkles,
  Grid,
  AlignJustify,
  Circle,
  Square as SquareIcon,
  Type,
  ArrowDownToLine,
  X,
} from 'lucide-react';
import { HANDWRITING_FONT_OPTIONS, HandwritingFontId } from '../services/geminiClient';

export type PaperStyleKey = 'lined' | 'grid' | 'dots' | 'blank';
export type DrawToolKey = 'pen' | 'highlighter' | 'eraser';

export interface StrokePoint {
  x: number;
  y: number;
  p?: number; // pressure 0.1 - 1.0
}

export interface HandwritingStroke {
  id: string;
  tool: 'pen' | 'highlighter';
  color: string;
  width: number;
  points: StrokePoint[];
  shape?: 'line' | 'rect' | 'ellipse' | 'freehand';
}

export interface HandwritingTextElement {
  id: string;
  text: string;
  rawText?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize: number;
  color: string;
  fontId: HandwritingFontId;
  wasSpellCorrected?: boolean;
}

export interface StrokeChunkPayload {
  strokeIds: string[];
  imageBase64: string;
  bbox: { x: number; y: number; width: number; height: number };
  color: string;
  strokeWidth: number;
}

export interface HandwritingCanvasHandle {
  exportCleanPngDataUrl: () => string | null;
  extractAllPenStrokesChunk: () => StrokeChunkPayload | null;
  hasContent: () => boolean;
  clear: () => void;
}

interface HistorySnapshot {
  strokes: HandwritingStroke[];
  texts: HandwritingTextElement[];
}

interface HandwritingCanvasProps {
  noteId: string;
  strokes: HandwritingStroke[];
  textElements: HandwritingTextElement[];
  paperStyle: PaperStyleKey;
  matchedFontId?: HandwritingFontId;
  matchedFontReason?: string;
  liveMode: boolean;
  onToggleLiveMode: (enabled: boolean) => void;
  onChangeState: (nextStrokes: HandwritingStroke[], nextTexts: HandwritingTextElement[]) => void;
  onChangePaperStyle: (next: PaperStyleKey) => void;
  onSelectFontId: (fontId: HandwritingFontId) => void;
  onProcessLiveChunk: (chunk: StrokeChunkPayload, forceFontMatch: boolean) => Promise<void>;
  onRequestAiCorrection: () => void;
  onUploadHandwritingPhoto: (file: File) => void;
  onSyncTextsToNote: () => void;
  isCorrectingAi: boolean;
  isProcessingLiveChunk: boolean;
  liveStatusText?: string | null;
  heightClass?: string;
}

const INK_COLORS = [
  { key: '#0F172A', darkDisplay: '#F8FAFC', label: 'Mürekkep' },
  { key: '#0D84FF', darkDisplay: '#60A5FA', label: 'Mavi' },
  { key: '#E11D48', darkDisplay: '#FB7185', label: 'Kırmızı' },
  { key: '#059669', darkDisplay: '#34D399', label: 'Yeşil' },
  { key: '#7C3AED', darkDisplay: '#A78BFA', label: 'Mor' },
] as const;

const WIDTH_PRESETS = [
  { value: 2.2, label: 'İnce' },
  { value: 3.8, label: 'Orta' },
  { value: 6.2, label: 'Kalın' },
] as const;

const LOGICAL_WIDTH = 960;
const LOGICAL_HEIGHT = 480;

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function dist(a: StrokePoint, b: StrokePoint): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function getFontMeta(fontId?: HandwritingFontId) {
  return (
    HANDWRITING_FONT_OPTIONS.find((f) => f.id === fontId) || HANDWRITING_FONT_OPTIONS[1] // Patrick Hand fallback
  );
}

function smoothHandwritingPoints(points: StrokePoint[]): StrokePoint[] {
  if (points.length < 4) return points;
  const out: StrokePoint[] = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const next = points[i + 1];
    out.push({
      x: round1(prev.x * 0.22 + curr.x * 0.56 + next.x * 0.22),
      y: round1(prev.y * 0.22 + curr.y * 0.56 + next.y * 0.22),
      p: curr.p !== undefined ? round1(curr.p) : undefined,
    });
  }
  out.push(points[points.length - 1]);
  return out;
}

function tryAutoCorrectShape(
  rawPoints: StrokePoint[],
  tool: 'pen' | 'highlighter'
): { points: StrokePoint[]; shape: 'line' | 'rect' | 'ellipse' | 'freehand' } {
  if (rawPoints.length < 4) {
    return { points: rawPoints, shape: 'freehand' };
  }

  let pathLen = 0;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (let i = 0; i < rawPoints.length; i++) {
    const pt = rawPoints[i];
    if (i > 0) pathLen += dist(rawPoints[i - 1], pt);
    if (pt.x < minX) minX = pt.x;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.y < minY) minY = pt.y;
    if (pt.y > maxY) maxY = pt.y;
  }

  const start = rawPoints[0];
  const end = rawPoints[rawPoints.length - 1];
  const startEndDist = dist(start, end);
  const bboxW = maxX - minX;
  const bboxH = maxY - minY;
  const diag = Math.hypot(bboxW, bboxH);

  // Straight line detection
  const straightnessThreshold = tool === 'highlighter' ? 0.88 : 0.945;
  if (pathLen > 45 && startEndDist / Math.max(1, pathLen) >= straightnessThreshold) {
    const angleDeg = Math.abs((Math.atan2(end.y - start.y, end.x - start.x) * 180) / Math.PI);
    let x2 = end.x;
    let y2 = end.y;
    if (angleDeg < 9 || angleDeg > 171) {
      y2 = start.y;
    } else if (Math.abs(angleDeg - 90) < 9) {
      x2 = start.x;
    }
    return {
      points: [
        { x: round1(start.x), y: round1(start.y), p: 0.7 },
        { x: round1(x2), y: round1(y2), p: 0.7 },
      ],
      shape: 'line',
    };
  }

  // Only snap large closed shapes (so small letters like "o", "0" stay freehand for OCR)
  if (tool === 'pen' && diag > 78 && startEndDist < diag * 0.23 && pathLen > diag * 1.95) {
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const rx = bboxW / 2;
    const ry = bboxH / 2;

    if (rx > 22 && ry > 22) {
      let ellipseErr = 0;
      for (const pt of rawPoints) {
        const nx = (pt.x - cx) / rx;
        const ny = (pt.y - cy) / ry;
        ellipseErr += Math.abs(Math.hypot(nx, ny) - 1);
      }
      ellipseErr /= rawPoints.length;

      if (ellipseErr < 0.16) {
        const ellipsePts: StrokePoint[] = [];
        const steps = 40;
        for (let i = 0; i <= steps; i++) {
          const theta = (i / steps) * Math.PI * 2;
          ellipsePts.push({
            x: round1(cx + Math.cos(theta) * rx),
            y: round1(cy + Math.sin(theta) * ry),
            p: 0.68,
          });
        }
        return { points: ellipsePts, shape: 'ellipse' };
      }

      let rectErr = 0;
      for (const pt of rawPoints) {
        rectErr += Math.min(
          Math.abs(pt.x - minX),
          Math.abs(pt.x - maxX),
          Math.abs(pt.y - minY),
          Math.abs(pt.y - maxY)
        );
      }
      rectErr /= rawPoints.length;

      if (rectErr / diag < 0.065) {
        return {
          points: [
            { x: round1(minX), y: round1(minY), p: 0.7 },
            { x: round1(maxX), y: round1(minY), p: 0.7 },
            { x: round1(maxX), y: round1(maxY), p: 0.7 },
            { x: round1(minX), y: round1(maxY), p: 0.7 },
            { x: round1(minX), y: round1(minY), p: 0.7 },
          ],
          shape: 'rect',
        };
      }
    }
  }

  return { points: smoothHandwritingPoints(rawPoints), shape: 'freehand' };
}

function resolveDisplayColor(color: string, isDark: boolean): string {
  if (!isDark) return color;
  const match = INK_COLORS.find((c) => c.key.toLowerCase() === color.toLowerCase());
  return match ? match.darkDisplay : color;
}

function drawPaperPattern(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  style: PaperStyleKey,
  isDark: boolean,
  forExport: boolean
) {
  ctx.fillStyle = forExport ? '#FFFFFF' : isDark ? '#0F172A' : '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  if (forExport || style === 'blank') return;

  ctx.save();
  if (style === 'lined') {
    ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.14)' : 'rgba(148,163,184,0.28)';
    ctx.lineWidth = 1;
    const step = 36;
    for (let y = step; y < height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
    ctx.strokeStyle = isDark ? 'rgba(244,63,94,0.25)' : 'rgba(244,63,94,0.24)';
    ctx.beginPath();
    ctx.moveTo(56, 0);
    ctx.lineTo(56, height);
    ctx.stroke();
  } else if (style === 'grid') {
    ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.12)' : 'rgba(148,163,184,0.24)';
    ctx.lineWidth = 1;
    const step = 28;
    for (let x = step; x < width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = step; y < height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  } else if (style === 'dots') {
    ctx.fillStyle = isDark ? 'rgba(148,163,184,0.22)' : 'rgba(100,116,139,0.28)';
    const step = 28;
    for (let x = step; x < width; x += step) {
      for (let y = step; y < height; y += step) {
        ctx.beginPath();
        ctx.arc(x, y, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

function drawStroke(
  ctx: CanvasRenderingContext2D,
  stroke: HandwritingStroke,
  isDark: boolean,
  forExport: boolean
) {
  const pts = stroke.points;
  if (!pts || pts.length === 0) return;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const drawColor = forExport ? stroke.color : resolveDisplayColor(stroke.color, isDark);
  ctx.strokeStyle = drawColor;
  ctx.fillStyle = drawColor;

  if (stroke.tool === 'highlighter') {
    ctx.globalAlpha = forExport ? 0.35 : 0.32;
    ctx.lineWidth = stroke.width * 4.2;
  } else {
    ctx.globalAlpha = 1;
    ctx.lineWidth = stroke.width;
  }

  if (pts.length === 1) {
    ctx.beginPath();
    ctx.arc(pts[0].x, pts[0].y, Math.max(1.4, stroke.width * 0.65), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (stroke.shape === 'line' || stroke.shape === 'rect') {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.stroke();
    ctx.restore();
    return;
  }

  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length - 1; i++) {
    const midX = (pts[i].x + pts[i + 1].x) / 2;
    const midY = (pts[i].y + pts[i + 1].y) / 2;
    ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
  }
  const last = pts[pts.length - 1];
  ctx.lineTo(last.x, last.y);
  ctx.stroke();
  ctx.restore();
}

function drawTextElement(
  ctx: CanvasRenderingContext2D,
  item: HandwritingTextElement,
  activeFontId: HandwritingFontId | undefined,
  isDark: boolean,
  forExport: boolean
) {
  const fontMeta = getFontMeta(activeFontId || item.fontId);
  const drawColor = forExport ? item.color : resolveDisplayColor(item.color, isDark);
  const lines = item.text.split('\n').filter((l) => l.length > 0);
  if (lines.length === 0) return;

  const fontSize = Math.round(item.fontSize * fontMeta.sizeFactor);
  const lineHeight = Math.round(fontSize * 1.24);

  ctx.save();
  ctx.fillStyle = drawColor;
  ctx.font = `600 ${fontSize}px ${fontMeta.cssFamily}`;
  ctx.textBaseline = 'top';

  const startY = Math.max(8, item.y);
  lines.forEach((line, idx) => {
    const maxWidth = Math.max(120, LOGICAL_WIDTH - item.x - 16);
    ctx.fillText(line, item.x, startY + idx * lineHeight, maxWidth);
  });
  ctx.restore();
}

function pointNearStroke(pt: StrokePoint, stroke: HandwritingStroke, radius: number): boolean {
  const effectiveRadius = stroke.tool === 'highlighter' ? radius + 8 : radius;
  for (let i = 0; i < stroke.points.length; i++) {
    if (dist(pt, stroke.points[i]) <= effectiveRadius) return true;
  }
  return false;
}

function pointNearText(pt: StrokePoint, item: HandwritingTextElement, pad = 10): boolean {
  return (
    pt.x >= item.x - pad &&
    pt.x <= item.x + Math.max(48, item.width) + pad &&
    pt.y >= item.y - pad &&
    pt.y <= item.y + Math.max(28, item.height) + pad
  );
}

function buildCropChunkFromStrokes(targetStrokes: HandwritingStroke[]): StrokeChunkPayload | null {
  if (targetStrokes.length === 0) return null;

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const st of targetStrokes) {
    for (const pt of st.points) {
      if (pt.x < minX) minX = pt.x;
      if (pt.x > maxX) maxX = pt.x;
      if (pt.y < minY) minY = pt.y;
      if (pt.y > maxY) maxY = pt.y;
    }
  }

  if (!Number.isFinite(minX) || !Number.isFinite(minY)) return null;

  const pad = 26;
  const cropX = Math.max(0, minX - pad);
  const cropY = Math.max(0, minY - pad);
  const cropW = Math.min(LOGICAL_WIDTH - cropX, Math.max(48, maxX - minX + pad * 2));
  const cropH = Math.min(LOGICAL_HEIGHT - cropY, Math.max(48, maxY - minY + pad * 2));

  // Scale up small single words so Gemini OCR reads Turkish accents clearly
  const targetScale = Math.min(3, Math.max(1.8, 420 / Math.max(80, cropW)));
  const off = document.createElement('canvas');
  off.width = Math.round(cropW * targetScale);
  off.height = Math.round(cropH * targetScale);
  const ctx = off.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, off.width, off.height);
  ctx.scale(targetScale, targetScale);
  ctx.translate(-cropX, -cropY);

  for (const st of targetStrokes) {
    drawStroke(ctx, st, false, true);
  }

  const primaryStroke = targetStrokes[0];
  return {
    strokeIds: targetStrokes.map((s) => s.id),
    imageBase64: off.toDataURL('image/png'),
    bbox: {
      x: round1(minX),
      y: round1(minY),
      width: round1(Math.max(24, maxX - minX)),
      height: round1(Math.max(22, maxY - minY)),
    },
    color: primaryStroke.color,
    strokeWidth: primaryStroke.width,
  };
}

export const HandwritingCanvas = forwardRef<HandwritingCanvasHandle, HandwritingCanvasProps>(
  (
    {
      noteId,
      strokes,
      textElements,
      paperStyle,
      matchedFontId,
      matchedFontReason,
      liveMode,
      onToggleLiveMode,
      onChangeState,
      onChangePaperStyle,
      onSelectFontId,
      onProcessLiveChunk,
      onRequestAiCorrection,
      onUploadHandwritingPhoto,
      onSyncTextsToNote,
      isCorrectingAi,
      isProcessingLiveChunk,
      liveStatusText,
      heightClass = 'h-[360px] sm:h-[420px]',
    },
    ref
  ) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const photoInputRef = useRef<HTMLInputElement | null>(null);
    const drawingRef = useRef<boolean>(false);
    const activeStrokeRef = useRef<HandwritingStroke | null>(null);
    const liveTimerRef = useRef<number | null>(null);
    const pendingIdsRef = useRef<Set<string>>(new Set());

    // Lazy-load handwriting fonts only when this canvas is actually opened
    useEffect(() => {
      const id = 'okulgo-handwriting-fonts';
      if (typeof document === 'undefined' || document.getElementById(id)) return;
      const link = document.createElement('link');
      link.id = id;
      link.rel = 'stylesheet';
      link.href =
        'https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&family=Itim&family=Pangolin&family=Patrick+Hand&family=Shantell+Sans:ital,wght@0,400;0,600;1,400&display=swap';
      document.head.appendChild(link);
    }, []);

    // Always-fresh refs for timers/async callbacks
    const strokesRef = useRef<HandwritingStroke[]>(strokes);
    const textsRef = useRef<HandwritingTextElement[]>(textElements);
    const liveModeRef = useRef<boolean>(liveMode);
    const isProcessingLiveRef = useRef<boolean>(isProcessingLiveChunk);
    const matchedFontIdRef = useRef<HandwritingFontId | undefined>(matchedFontId);
    const onProcessLiveChunkRef = useRef(onProcessLiveChunk);

    useEffect(() => {
      strokesRef.current = strokes;
    }, [strokes]);
    useEffect(() => {
      textsRef.current = textElements;
    }, [textElements]);
    useEffect(() => {
      liveModeRef.current = liveMode;
    }, [liveMode]);
    useEffect(() => {
      isProcessingLiveRef.current = isProcessingLiveChunk;
    }, [isProcessingLiveChunk]);
    useEffect(() => {
      matchedFontIdRef.current = matchedFontId;
    }, [matchedFontId]);
    useEffect(() => {
      onProcessLiveChunkRef.current = onProcessLiveChunk;
    }, [onProcessLiveChunk]);

    const [tool, setTool] = useState<DrawToolKey>('pen');
    const [inkColor, setInkColor] = useState<string>(INK_COLORS[0].key);
    const [penWidth, setPenWidth] = useState<number>(WIDTH_PRESETS[1].value);
    const [autoStraighten, setAutoStraighten] = useState<boolean>(true);
    const [undoStack, setUndoStack] = useState<HistorySnapshot[]>([]);
    const [redoStack, setRedoStack] = useState<HistorySnapshot[]>([]);
    const [shapeToast, setShapeToast] = useState<string | null>(null);
    const [fontsReadyTick, setFontsReadyTick] = useState(0);
    const [isDark, setIsDark] = useState<boolean>(() =>
      typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
    );

    const activeFontMeta = getFontMeta(matchedFontId);

    // Clear history and pending live queue when switching notes
    useEffect(() => {
      setUndoStack([]);
      setRedoStack([]);
      pendingIdsRef.current.clear();
      if (liveTimerRef.current) {
        window.clearTimeout(liveTimerRef.current);
        liveTimerRef.current = null;
      }
    }, [noteId]);

    // Ensure Google handwriting fonts repaint crisply once loaded
    useEffect(() => {
      if (typeof document === 'undefined' || !('fonts' in document)) return;
      let cancelled = false;
      (document as Document & { fonts: FontFaceSet }).fonts.ready.then(() => {
        if (!cancelled) setFontsReadyTick((t) => t + 1);
      });
      return () => {
        cancelled = true;
      };
    }, [matchedFontId]);

    // Track dark mode changes
    useEffect(() => {
      if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;
      const obs = new MutationObserver(() => {
        setIsDark(document.documentElement.classList.contains('dark'));
      });
      obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
      return () => obs.disconnect();
    }, []);

    useEffect(() => {
      return () => {
        if (liveTimerRef.current) window.clearTimeout(liveTimerRef.current);
      };
    }, []);

    const redrawCanvas = useCallback(
      (extraStroke?: HandwritingStroke | null) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.scale(canvas.width / LOGICAL_WIDTH, canvas.height / LOGICAL_HEIGHT);

        drawPaperPattern(ctx, LOGICAL_WIDTH, LOGICAL_HEIGHT, paperStyle, isDark, false);

        // Draw converted font text elements first
        for (let i = 0; i < textElements.length; i++) {
          drawTextElement(ctx, textElements[i], matchedFontId, isDark, false);
        }

        // Draw raw ink strokes (and highlighters/shapes)
        for (let i = 0; i < strokes.length; i++) {
          drawStroke(ctx, strokes[i], isDark, false);
        }
        if (extraStroke) {
          drawStroke(ctx, extraStroke, isDark, false);
        }
        ctx.restore();
      },
      [strokes, textElements, paperStyle, matchedFontId, isDark, fontsReadyTick]
    );

    useEffect(() => {
      redrawCanvas(activeStrokeRef.current);
    }, [redrawCanvas]);

    const pushUndo = (snap: HistorySnapshot) => {
      setUndoStack((prev) => [...prev.slice(-19), snap]);
      setRedoStack([]);
    };

    const extractAllPenStrokesChunk = useCallback((): StrokeChunkPayload | null => {
      const penStrokes = strokesRef.current.filter(
        (s) => s.tool === 'pen' && s.shape !== 'line' && s.shape !== 'rect' && s.shape !== 'ellipse'
      );
      return buildCropChunkFromStrokes(penStrokes);
    }, []);

    useImperativeHandle(
      ref,
      () => ({
        hasContent: () => strokes.length > 0 || textElements.length > 0,
        extractAllPenStrokesChunk,
        clear: () => {
          if (strokes.length === 0 && textElements.length === 0) return;
          pushUndo({ strokes, texts: textElements });
          pendingIdsRef.current.clear();
          onChangeState([], []);
        },
        exportCleanPngDataUrl: () => {
          if (strokes.length === 0 && textElements.length === 0) return null;
          const off = document.createElement('canvas');
          off.width = LOGICAL_WIDTH;
          off.height = LOGICAL_HEIGHT;
          const ctx = off.getContext('2d');
          if (!ctx) return null;

          drawPaperPattern(ctx, LOGICAL_WIDTH, LOGICAL_HEIGHT, 'blank', false, true);
          for (const item of textElements) {
            drawTextElement(ctx, item, matchedFontId, false, true);
          }
          for (const st of strokes) {
            drawStroke(ctx, st, false, true);
          }
          return off.toDataURL('image/png');
        },
      }),
      [strokes, textElements, matchedFontId, onChangeState, extractAllPenStrokesChunk]
    );

    const flushPendingLiveStrokes = useCallback(async () => {
      if (!liveModeRef.current || isProcessingLiveRef.current) return;
      const ids = Array.from(pendingIdsRef.current);
      if (ids.length === 0) return;

      const targetStrokes = strokesRef.current.filter(
        (s) => ids.includes(s.id) && s.tool === 'pen' && s.shape === 'freehand'
      );
      if (targetStrokes.length === 0) {
        pendingIdsRef.current.clear();
        return;
      }

      const chunk = buildCropChunkFromStrokes(targetStrokes);
      if (!chunk) {
        pendingIdsRef.current.clear();
        return;
      }

      // Remove only the IDs we just sent (new strokes added while waiting stay queued!)
      for (const id of chunk.strokeIds) {
        pendingIdsRef.current.delete(id);
      }

      const shouldDetectFont = !matchedFontIdRef.current;
      await onProcessLiveChunkRef.current(chunk, shouldDetectFont);
    }, []);

    const scheduleLiveFlush = useCallback(() => {
      if (!liveModeRef.current) return;
      if (liveTimerRef.current) window.clearTimeout(liveTimerRef.current);
      liveTimerRef.current = window.setTimeout(() => {
        flushPendingLiveStrokes().catch(() => {});
      }, 1150);
    }, [flushPendingLiveStrokes]);

    // If the student kept writing while a previous word was being recognized, process the next chunk right away.
    useEffect(() => {
      if (!isProcessingLiveChunk && liveMode && pendingIdsRef.current.size > 0 && !drawingRef.current) {
        scheduleLiveFlush();
      }
    }, [isProcessingLiveChunk, liveMode, scheduleLiveFlush]);

    const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>): StrokePoint => {
      const canvas = canvasRef.current!;
      const rect = canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * LOGICAL_WIDTH;
      const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * LOGICAL_HEIGHT;
      const p =
        e.pointerType === 'pen' && e.pressure > 0 ? Math.min(1, Math.max(0.25, e.pressure)) : 0.7;
      return {
        x: round1(Math.max(0, Math.min(LOGICAL_WIDTH, x))),
        y: round1(Math.max(0, Math.min(LOGICAL_HEIGHT, y))),
        p: round1(p),
      };
    };

    const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.setPointerCapture(e.pointerId);

      // Pause live flush while student is actively writing
      if (liveTimerRef.current) {
        window.clearTimeout(liveTimerRef.current);
        liveTimerRef.current = null;
      }

      const pt = getCanvasPoint(e);
      drawingRef.current = true;

      if (tool === 'eraser') {
        const nextStrokes = strokes.filter((st) => !pointNearStroke(pt, st, 18));
        const nextTexts = textElements.filter((tx) => !pointNearText(pt, tx, 10));
        if (nextStrokes.length !== strokes.length || nextTexts.length !== textElements.length) {
          pushUndo({ strokes, texts: textElements });
          onChangeState(nextStrokes, nextTexts);
        }
        return;
      }

      const newStroke: HandwritingStroke = {
        id: `st_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        tool,
        color: inkColor,
        width: penWidth,
        points: [pt],
        shape: 'freehand',
      };
      activeStrokeRef.current = newStroke;
      redrawCanvas(newStroke);
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!drawingRef.current) return;
      const pt = getCanvasPoint(e);

      if (tool === 'eraser') {
        const nextStrokes = strokesRef.current.filter((st) => !pointNearStroke(pt, st, 18));
        const nextTexts = textsRef.current.filter((tx) => !pointNearText(pt, tx, 10));
        if (
          nextStrokes.length !== strokesRef.current.length ||
          nextTexts.length !== textsRef.current.length
        ) {
          onChangeState(nextStrokes, nextTexts);
        }
        return;
      }

      const active = activeStrokeRef.current;
      if (!active) return;

      const last = active.points[active.points.length - 1];
      if (dist(last, pt) < 1.8) return;

      active.points.push(pt);
      redrawCanvas(active);
    };

    const finishStroke = (e?: React.PointerEvent<HTMLCanvasElement>) => {
      if (!drawingRef.current) return;
      drawingRef.current = false;
      if (e && canvasRef.current?.hasPointerCapture(e.pointerId)) {
        try {
          canvasRef.current.releasePointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }

      if (tool === 'eraser') return;

      const active = activeStrokeRef.current;
      activeStrokeRef.current = null;
      if (!active || active.points.length === 0) return;

      let finalized = active;
      if (autoStraighten) {
        const corrected = tryAutoCorrectShape(active.points, active.tool);
        finalized = {
          ...active,
          points: corrected.points,
          shape: corrected.shape,
        };
        if (corrected.shape === 'line') {
          setShapeToast('Çizgi düzeltildi');
          window.setTimeout(() => setShapeToast(null), 1200);
        } else if (corrected.shape === 'ellipse') {
          setShapeToast('Daire düzeltildi');
          window.setTimeout(() => setShapeToast(null), 1200);
        } else if (corrected.shape === 'rect') {
          setShapeToast('Dikdörtgen düzeltildi');
          window.setTimeout(() => setShapeToast(null), 1200);
        }
      }

      pushUndo({ strokes: strokesRef.current, texts: textsRef.current });
      const nextStrokes = [...strokesRef.current, finalized];
      onChangeState(nextStrokes, textsRef.current);

      // Queue natural pen strokes for live AI font conversion
      if (liveModeRef.current && finalized.tool === 'pen' && finalized.shape === 'freehand') {
        pendingIdsRef.current.add(finalized.id);
        scheduleLiveFlush();
      }
    };

    const handleUndo = () => {
      if (undoStack.length > 0) {
        const prev = undoStack[undoStack.length - 1];
        setRedoStack((r) => [...r.slice(-19), { strokes, texts: textElements }]);
        setUndoStack((u) => u.slice(0, -1));
        onChangeState(prev.strokes, prev.texts);
      } else if (strokes.length > 0) {
        setRedoStack((r) => [...r.slice(-19), { strokes, texts: textElements }]);
        onChangeState(strokes.slice(0, -1), textElements);
      }
    };

    const handleRedo = () => {
      if (redoStack.length === 0) return;
      const nextSnap = redoStack[redoStack.length - 1];
      setUndoStack((u) => [...u.slice(-19), { strokes, texts: textElements }]);
      setRedoStack((r) => r.slice(0, -1));
      onChangeState(nextSnap.strokes, nextSnap.texts);
    };

    const handleClear = () => {
      if (strokes.length === 0 && textElements.length === 0) return;
      pushUndo({ strokes, texts: textElements });
      pendingIdsRef.current.clear();
      onChangeState([], []);
    };

    const handleConvertAllNow = async () => {
      const chunk = extractAllPenStrokesChunk();
      if (!chunk) return;
      pushUndo({ strokes, texts: textElements });
      pendingIdsRef.current.clear();
      await onProcessLiveChunk(chunk, true);
    };

    const handleRemoveTextElement = (id: string) => {
      pushUndo({ strokes, texts: textElements });
      onChangeState(
        strokes,
        textElements.filter((t) => t.id !== id)
      );
    };

    const handlePhotoPicked = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (file) onUploadHandwritingPhoto(file);
    };

    const hasPenStrokes = strokes.some((s) => s.tool === 'pen' && s.shape === 'freehand');

    return (
      <div className="space-y-3">
        {/* Live Handwriting → Matched Font Banner Switch */}
        <div
          className={`flex flex-wrap items-center justify-between gap-2.5 p-3 rounded-3xl border transition-colors ${
            liveMode
              ? 'bg-emerald-50/90 dark:bg-emerald-950/35 border-emerald-300 dark:border-emerald-700/80'
              : 'soft-glass-sub'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                const next = !liveMode;
                onToggleLiveMode(next);
                if (!next && liveTimerRef.current) {
                  window.clearTimeout(liveTimerRef.current);
                  liveTimerRef.current = null;
                  pendingIdsRef.current.clear();
                }
              }}
              className={`px-3.5 py-2 rounded-full text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer transition-all shrink-0 ${
                liveMode
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm'
                  : 'bg-[#0D84FF] hover:bg-[#006EE6] text-white shadow-sm'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  liveMode ? 'bg-lime-300 animate-pulse' : 'bg-white/70'
                }`}
              />
              <Wand2 className="w-3.5 h-3.5" />
              <span>{liveMode ? 'El Yazısı Düzeltme: AÇIK' : 'El Yazısı Düzeltmeyi Aç'}</span>
            </button>

            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#16263D] dark:text-[#E2EBFA] truncate">
                {liveMode
                  ? 'Yazmaya başla; durduğunda AI en yakın fontla kelimeyi düzeltir'
                  : 'Açtığında yazdığın kelimeler otomatik algılanıp en yakın fonta çevrilir'}
              </div>
              {matchedFontId && (
                <div className="text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-300 truncate">
                  Eşleşen font: <strong>{activeFontMeta.label}</strong>
                  {matchedFontReason ? ` · ${matchedFontReason}` : ''}
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleConvertAllNow}
            disabled={isProcessingLiveChunk || !hasPenStrokes}
            title="Tuvaldeki el yazısını analiz edip en yakın fontla düzelt"
            className="px-3.5 py-1.5 rounded-full soft-glass-sub hover:border-[#0D84FF] disabled:opacity-45 text-xs font-bold text-[#0D84FF] dark:text-sky-300 inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
          >
            {isProcessingLiveChunk ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Type className="w-3.5 h-3.5" />
            )}
            <span>{isProcessingLiveChunk ? 'Eşleşiyor...' : 'Şimdi Fonta Çevir'}</span>
          </button>
        </div>

        {/* Matched Font Picker Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
          <span className="text-[10.5px] font-bold text-[#5A6D88] dark:text-[#9FB0CC] whitespace-nowrap inline-flex items-center gap-1 mr-1">
            <Sparkles className="w-3 h-3 text-[#0D84FF]" />
            Font:
          </span>
          {HANDWRITING_FONT_OPTIONS.map((font) => {
            const isActive = (matchedFontId || 'patrick') === font.id;
            return (
              <button
                key={font.id}
                type="button"
                title={font.styleNote}
                onClick={() => onSelectFontId(font.id)}
                className={`px-3 py-1 rounded-full text-xs border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  isActive
                    ? 'bg-[#0D84FF] border-[#0D84FF] text-white shadow-sm'
                    : 'soft-glass-sub text-[#283B54] dark:text-[#E2EBFA] hover:border-[#0D84FF]'
                }`}
                style={{ fontFamily: font.cssFamily, fontWeight: 600 }}
              >
                {font.label}
              </button>
            );
          })}
        </div>

        {/* Draw Tool Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-3xl soft-glass-sub">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTool('pen')}
              title="Kalem"
              className={`px-3 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                tool === 'pen'
                  ? 'bg-[#0D84FF] text-white shadow-sm'
                  : 'text-[#283B54] dark:text-[#E2EBFA] hover:bg-white/70 dark:hover:bg-white/10'
              }`}
            >
              <PenTool className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Kalem</span>
            </button>

            <button
              type="button"
              onClick={() => setTool('highlighter')}
              title="Fosforlu Kalem"
              className={`px-3 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                tool === 'highlighter'
                  ? 'bg-amber-500 text-white shadow-sm'
                  : 'text-[#283B54] dark:text-[#E2EBFA] hover:bg-white/70 dark:hover:bg-white/10'
              }`}
            >
              <Highlighter className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Fosforlu</span>
            </button>

            <button
              type="button"
              onClick={() => setTool('eraser')}
              title="Silgi (yazıya veya çizgiye dokunarak sil)"
              className={`px-3 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                tool === 'eraser'
                  ? 'bg-rose-500 text-white shadow-sm'
                  : 'text-[#283B54] dark:text-[#E2EBFA] hover:bg-white/70 dark:hover:bg-white/10'
              }`}
            >
              <Eraser className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Silgi</span>
            </button>

            <span className="h-5 w-px bg-[#C4D1E6]/60 dark:bg-slate-600/60 mx-0.5 hidden sm:inline-block" />

            <div className="flex items-center gap-1.5 px-1.5">
              {INK_COLORS.map((c) => {
                const active = inkColor === c.key;
                return (
                  <button
                    key={c.key}
                    type="button"
                    title={c.label}
                    onClick={() => {
                      setInkColor(c.key);
                      if (tool === 'eraser') setTool('pen');
                    }}
                    className={`w-5 h-5 rounded-full cursor-pointer border transition-transform ${
                      active
                        ? 'scale-110 ring-2 ring-offset-1 ring-[#0D84FF] border-white'
                        : 'border-[#A8BBD6] dark:border-slate-500 hover:scale-105'
                    }`}
                    style={{ backgroundColor: isDark ? c.darkDisplay : c.key }}
                  />
                );
              })}
            </div>

            <span className="h-5 w-px bg-[#C4D1E6]/60 dark:bg-slate-600/60 mx-0.5 hidden md:inline-block" />

            <div className="flex items-center gap-1">
              {WIDTH_PRESETS.map((w) => (
                <button
                  key={w.value}
                  type="button"
                  title={w.label}
                  onClick={() => setPenWidth(w.value)}
                  className={`w-7 h-7 rounded-full inline-flex items-center justify-center cursor-pointer transition-colors ${
                    penWidth === w.value
                      ? 'bg-sky-100 dark:bg-[#1D2A42] ring-1 ring-[#0D84FF]'
                      : 'hover:bg-white/60 dark:hover:bg-white/10'
                  }`}
                >
                  <span
                    className="rounded-full bg-slate-800 dark:bg-white block"
                    style={{
                      width: Math.max(4, w.value * 2),
                      height: Math.max(4, w.value * 2),
                    }}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex items-center gap-0.5 p-0.5 rounded-full bg-white/60 dark:bg-[#1D2A44]/60 border border-[#C4D1E6]/70 dark:border-[#2E4163]/70">
              {(
                [
                  { id: 'lined', label: 'Çizgili', icon: AlignJustify },
                  { id: 'grid', label: 'Kareli', icon: Grid },
                  { id: 'dots', label: 'Noktalı', icon: Circle },
                  { id: 'blank', label: 'Düz', icon: SquareIcon },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  title={label}
                  onClick={() => onChangePaperStyle(id)}
                  className={`p-1.5 rounded-full cursor-pointer transition-colors ${
                    paperStyle === id
                      ? 'bg-[#0D84FF] text-white'
                      : 'text-[#5A6D88] dark:text-[#B4C8E6] hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleUndo}
              disabled={undoStack.length === 0 && strokes.length === 0}
              title="Geri Al"
              className="p-2 rounded-full text-[#283B54] dark:text-[#E2EBFA] hover:bg-white/70 dark:hover:bg-white/10 disabled:opacity-40 cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={handleRedo}
              disabled={redoStack.length === 0}
              title="İleri Al"
              className="p-2 rounded-full text-[#283B54] dark:text-[#E2EBFA] hover:bg-white/70 dark:hover:bg-white/10 disabled:opacity-40 cursor-pointer"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={handleClear}
              disabled={strokes.length === 0 && textElements.length === 0}
              title="Tuvali Temizle"
              className="p-2 rounded-full text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/30 disabled:opacity-40 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Canvas surface */}
        <div
          className={`relative w-full ${heightClass} rounded-[26px] border-2 ${
            liveMode
              ? 'border-emerald-400/80 dark:border-emerald-600/80'
              : 'border-[#C4D1E6]/90 dark:border-[#26354E]'
          } overflow-hidden shadow-inner select-none transition-colors`}
        >
          <canvas
            ref={canvasRef}
            width={LOGICAL_WIDTH * 2}
            height={LOGICAL_HEIGHT * 2}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishStroke}
            onPointerCancel={finishStroke}
            onPointerLeave={finishStroke}
            className="w-full h-full block touch-none cursor-crosshair"
          />

          {strokes.length === 0 && textElements.length === 0 && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 text-center px-6">
              <div className="w-12 h-12 rounded-2xl bg-sky-50/90 dark:bg-[#1D2A42]/90 text-[#0D84FF] flex items-center justify-center border border-sky-200/70 dark:border-[#2D4060]">
                <PenTool className="w-5 h-5" />
              </div>
              <p className="text-xs sm:text-sm font-bold text-[#445369] dark:text-[#B4C8E6]">
                {liveMode
                  ? 'El yazısı düzeltme açık — bir kelime yaz ve bekle!'
                  : 'Kalem, parmak veya fare ile buraya yazmaya başla'}
              </p>
              <p className="text-[11px] font-medium text-slate-400 max-w-sm">
                Robi AI yazına en yakın el yazısı fontunu seçer ve yazdığın kelimeyi algılayıp düzelterek yerine yazar.
              </p>
            </div>
          )}

          {/* Live AI processing indicator */}
          {(isProcessingLiveChunk || liveStatusText || shapeToast) && (
            <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-full bg-slate-900/85 dark:bg-white/95 text-white dark:text-slate-900 text-[11px] font-bold shadow-none inline-flex items-center gap-1.5 whitespace-nowrap max-w-[92%] truncate">
              {isProcessingLiveChunk ? (
                <>
                  <Loader2 className="w-3 h-3 animate-spin text-emerald-400 dark:text-emerald-600 shrink-0" />
                  <span>Kelime algılanıyor &amp; font eşleştiriliyor...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3 h-3 text-emerald-400 dark:text-emerald-600 shrink-0" />
                  <span className="truncate">{liveStatusText || shapeToast}</span>
                </>
              )}
            </div>
          )}
        </div>

        {/* Converted words strip */}
        {textElements.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-3xl soft-glass-sub">
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              <span className="text-[10.5px] font-extrabold text-emerald-700 dark:text-emerald-300 uppercase tracking-wider mr-1">
                Düzeltilenler ({textElements.length}):
              </span>
              {textElements.map((item) => (
                <span
                  key={item.id}
                  title={
                    item.rawText && item.rawText !== item.text
                      ? `Algılanan: "${item.rawText}" → "${item.text}"`
                      : item.text
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/80 dark:bg-[#1D2A44]/80 border border-[#C4D1E6] dark:border-[#2E4163] text-xs font-semibold text-[#16263D] dark:text-white max-w-[200px]"
                  style={{ fontFamily: activeFontMeta.cssFamily }}
                >
                  <span className="truncate">{item.text}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveTextElement(item.id)}
                    aria-label="Kelimeyi kaldır"
                    className="text-slate-400 hover:text-rose-500 cursor-pointer shrink-0"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
            <button
              type="button"
              onClick={onSyncTextsToNote}
              className="px-3 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
            >
              <ArrowDownToLine className="w-3 h-3" />
              <span>Tümünü Nota Aktar</span>
            </button>
          </div>
        )}

        {/* Bottom Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 p-3 rounded-3xl soft-glass-sub">
          <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#283B54] dark:text-[#E2EBFA] cursor-pointer select-none px-2.5 py-1.5 rounded-full bg-white/60 dark:bg-[#1D2A44]/60 border border-[#C4D1E6]/70 dark:border-[#2E4163]/70">
            <input
              type="checkbox"
              checked={autoStraighten}
              onChange={(e) => setAutoStraighten(e.target.checked)}
              className="accent-[#0D84FF] w-3.5 h-3.5 rounded"
            />
            <span>Çizgi/Şekil Oto-Düzelt</span>
          </label>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoPicked}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => photoInputRef.current?.click()}
              disabled={isCorrectingAi}
              className="px-3.5 py-2 rounded-full soft-glass-sub hover:border-[#0D84FF] text-[#16263D] dark:text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
            >
              <Camera className="w-3.5 h-3.5 text-[#0D84FF]" />
              <span>Defter Fotoğrafı</span>
            </button>

            <button
              type="button"
              onClick={onRequestAiCorrection}
              disabled={isCorrectingAi || (strokes.length === 0 && textElements.length === 0)}
              className="px-4 py-2 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] disabled:bg-slate-400 dark:disabled:bg-slate-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm cursor-pointer transition-colors"
            >
              {isCorrectingAi ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Wand2 className="w-3.5 h-3.5" />
              )}
              <span>{isCorrectingAi ? 'Okunuyor...' : 'Tam Sayfayı Metne Çevir'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
);

HandwritingCanvas.displayName = 'HandwritingCanvas';
