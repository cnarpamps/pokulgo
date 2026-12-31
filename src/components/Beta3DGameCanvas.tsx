import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Heart,
  HelpCircle,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  ArrowRight,
  Flame,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import type { Beta3DQuestion, Beta3DSubjectGame } from '../data/beta3dGamesData';
import { buildBeta3DSubjectScene, type Beta3DSceneHandles } from '../utils/beta3dSceneBuilder';
import { playBeta3DTone } from '../utils/beta3dAudio';

interface Beta3DGameCanvasProps {
  game: Beta3DSubjectGame;
  topicTitle: string;
  questions: Beta3DQuestion[];
  onExit: () => void;
  onComplete: (result: {
    score: number;
    correctCount: number;
    totalQuestions: number;
    maxCombo: number;
  }) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export const Beta3DGameCanvas: React.FC<Beta3DGameCanvasProps> = ({
  game,
  topicTitle,
  questions,
  onExit,
  onComplete,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [lives, setLives] = useState(3);
  const [showHint, setShowHint] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [muted, setMuted] = useState(false);
  const [hoveredOption, setHoveredOption] = useState<number | null>(null);

  const currentQuestion = questions[currentIndex];
  const isAnswered = selectedOption !== null;

  // Refs for WebGL loop access without re-initializing renderer on every question
  const selectedRef = useRef<number | null>(null);
  const correctIdxRef = useRef<number>(currentQuestion?.correctIndex ?? 0);
  const hoveredRef = useRef<number | null>(null);
  const topicIdRef = useRef<string>(currentQuestion?.topicId ?? `${game.id}-default`);
  const sceneHandlesRef = useRef<Beta3DSceneHandles | null>(null);
  const burstTriggerRef = useRef<number>(0);
  const cameraResetTriggerRef = useRef<number>(0);
  const onOptionPickRef = useRef<(idx: number) => void>(() => {});

  useEffect(() => {
    selectedRef.current = selectedOption;
  }, [selectedOption]);

  useEffect(() => {
    if (currentQuestion) {
      correctIdxRef.current = currentQuestion.correctIndex;
      topicIdRef.current = currentQuestion.topicId;
      sceneHandlesRef.current?.setTopicDiorama(currentQuestion.topicId);
    }
  }, [currentQuestion, currentIndex]);

  useEffect(() => {
    hoveredRef.current = hoveredOption;
  }, [hoveredOption]);

  const handleSelectOption = useCallback(
    (idx: number) => {
      if (selectedRef.current !== null || !currentQuestion) return;

      setSelectedOption(idx);
      selectedRef.current = idx;
      setDockCollapsed(false);

      const isCorrect = idx === currentQuestion.correctIndex;
      if (isCorrect) {
        playBeta3DTone('correct', muted);
        const nextCombo = combo + 1;
        setCombo(nextCombo);
        setMaxCombo((prev) => Math.max(prev, nextCombo));
        setCorrectCount((prev) => prev + 1);
        setScore((prev) => prev + 100 + Math.min(nextCombo - 1, 5) * 25);
        burstTriggerRef.current = performance.now();
      } else {
        playBeta3DTone('wrong', muted);
        setCombo(0);
        setLives((prev) => Math.max(0, prev - 1));
      }
    },
    [combo, currentQuestion, muted]
  );

  useEffect(() => {
    onOptionPickRef.current = handleSelectOption;
  }, [handleSelectOption]);

  const handleNextQuestion = useCallback(() => {
    playBeta3DTone('click', muted);
    const nextIdx = currentIndex + 1;
    if (nextIdx >= questions.length || lives <= 0) {
      playBeta3DTone('victory', muted);
      onComplete({
        score,
        correctCount,
        totalQuestions: questions.length,
        maxCombo,
      });
      return;
    }
    setCurrentIndex(nextIdx);
    setSelectedOption(null);
    setShowHint(false);
    setHoveredOption(null);
  }, [correctCount, currentIndex, lives, maxCombo, muted, onComplete, questions.length, score]);

  // Keyboard shortcuts (H to collapse HUD, 1-4 / A-D to answer, Enter/Space for next)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const key = e.key.toLowerCase();
      if (key === 'h') {
        setDockCollapsed((prev) => !prev);
      } else if (!isAnswered) {
        if (key === '1' || key === 'a') handleSelectOption(0);
        if (key === '2' || key === 'b') handleSelectOption(1);
        if (key === '3' || key === 'c') handleSelectOption(2);
        if (key === '4' || key === 'd') handleSelectOption(3);
      } else if (key === 'enter' || key === ' ') {
        e.preventDefault();
        handleNextQuestion();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleNextQuestion, handleSelectOption, isAnswered]);

  // Three.js WebGL Arena setup
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isDark = document.documentElement.classList.contains('dark');
    const bgHex = isDark ? 0x0b1220 : 0xeff4ff;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.032);

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 360);

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 60);
    camera.position.set(0, 3.65, 6.9);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_DEBUG_RENDERER_INFO');
    const glRenderer = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    const isSoftwareGl = /SwiftShader|llvmpipe|Software Rasterizer/i.test(glRenderer);

    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1 : 2));
    renderer.setSize(width, height);

    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    // RoomEnvironment PMREM for PBR highlights
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();

    // Lighting rig: Warm Key + Cool Hemisphere + Rim Light
    const hemiLight = new THREE.HemisphereLight(
      isDark ? 0xa8c7fa : 0xdbeafe,
      isDark ? 0x0f172a : 0x94a3b8,
      0.85
    );
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 2.1);
    keyLight.position.set(4.5, 8.2, 5.5);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 24;
      keyLight.shadow.camera.left = -5;
      keyLight.shadow.camera.right = 5;
      keyLight.shadow.camera.top = 5;
      keyLight.shadow.camera.bottom = -5;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.95);
    rimLight.position.set(-5.5, 4.2, -5.0);
    scene.add(rimLight);

    // Build topic-specific composite centerpiece + 4 interactive monoliths
    const sceneHandles: Beta3DSceneHandles = buildBeta3DSubjectScene(
      scene,
      topicIdRef.current,
      game.accentHex,
      isDark
    );
    sceneHandlesRef.current = sceneHandles;

    // Pooled particle sparks for correct answer celebration (zero runtime allocation)
    const particleGroup = new THREE.Group();
    const particleGeo = new THREE.OctahedronGeometry(0.08, 0);
    const particleMatA = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      roughness: 0.2,
      metalness: 0.5,
    });
    const particleMatB = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      roughness: 0.2,
      metalness: 0.6,
    });
    const particles: Array<{
      mesh: THREE.Mesh;
      vx: number;
      vy: number;
      vz: number;
      life: number;
    }> = [];

    for (let i = 0; i < 18; i++) {
      const m = new THREE.Mesh(particleGeo, i % 2 === 0 ? particleMatA : particleMatB);
      m.visible = false;
      particleGroup.add(m);
      particles.push({ mesh: m, vx: 0, vy: 0, vz: 0, life: 0 });
    }
    scene.add(particleGroup);

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.05, 0.35);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 4.2;
    controls.maxDistance = 12.5;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.minPolarAngle = 0.25;
    controls.update();

    // Pointer raycasting for clicking & hovering the 4 3D monoliths
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let pointerDownX = 0;
    let pointerDownY = 0;
    let lastMoveCheck = 0;

    const pickOptionAtEvent = (ev: PointerEvent): number | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      pointerNdc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(sceneHandles.optionCards, true);
      for (const hit of hits) {
        const idx = hit.object.userData?.optionIndex;
        if (typeof idx === 'number') return idx;
      }
      return null;
    };

    const handlePointerDown = (ev: PointerEvent) => {
      pointerDownX = ev.clientX;
      pointerDownY = ev.clientY;
    };

    const handlePointerUp = (ev: PointerEvent) => {
      const dx = ev.clientX - pointerDownX;
      const dy = ev.clientY - pointerDownY;
      if (dx * dx + dy * dy > 36) return; // Dragged camera, do not trigger option
      const picked = pickOptionAtEvent(ev);
      if (picked !== null) {
        onOptionPickRef.current(picked);
      }
    };

    const handlePointerMove = (ev: PointerEvent) => {
      const now = performance.now();
      if (now - lastMoveCheck < 45) return;
      lastMoveCheck = now;
      const hitIdx = pickOptionAtEvent(ev);
      if (hitIdx !== hoveredRef.current) {
        setHoveredOption(hitIdx);
        hoveredRef.current = hitIdx;
      }
      renderer.domElement.style.cursor = hitIdx !== null && selectedRef.current === null ? 'pointer' : 'grab';
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);

    // ResizeObserver coalesced into next render frame
    let resizeWidth = width;
    let resizeHeight = height;
    let needsResize = false;
    const resizeObs = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      resizeWidth = Math.max(Math.round(entry.contentRect.width), 320);
      resizeHeight = Math.max(Math.round(entry.contentRect.height), 320);
      needsResize = true;
    });
    resizeObs.observe(container);

    // Pre-allocated scratch colors
    const defaultAccentColor = new THREE.Color(game.accentHex);
    const defaultCrystalColor = new THREE.Color('#60A5FA');
    const hoverColor = new THREE.Color('#38BDF8');
    const correctColor = new THREE.Color('#10B981');
    const wrongColor = new THREE.Color('#EF4444');
    const dimmedColor = new THREE.Color(isDark ? '#334155' : '#94A3B8');

    let lastBurstSeen = 0;
    let lastCameraResetSeen = 0;
    let prevTime = performance.now();
    let frameHandle = 0;
    let stopped = false;

    const afterDraw = (cb: () => void) => {
      frameHandle = requestAnimationFrame(() => {
        if (!stopped) setTimeout(cb, 0);
      });
    };
    const scheduleNext = (cb: () => void) => {
      if (isSoftwareGl) {
        afterDraw(cb);
      } else {
        frameHandle = requestAnimationFrame(cb);
      }
    };

    const tick = () => {
      if (stopped) return;
      const now = performance.now();
      const dt = Math.min((now - prevTime) / 1000, 0.05);
      prevTime = now;
      const elapsed = now * 0.001;

      if (needsResize) {
        needsResize = false;
        camera.aspect = resizeWidth / resizeHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(resizeWidth, resizeHeight);
      }

      if (cameraResetTriggerRef.current !== lastCameraResetSeen) {
        lastCameraResetSeen = cameraResetTriggerRef.current;
        camera.position.set(0, 3.65, 6.9);
        controls.target.set(0, 1.05, 0.35);
        controls.update();
      }

      // Smoothly animate centerpiece idle sway
      const targetHeroRotY = Math.sin(elapsed * 0.48) * 0.16;
      sceneHandles.heroSpinnerGroup.rotation.y = THREE.MathUtils.damp(
        sceneHandles.heroSpinnerGroup.rotation.y,
        targetHeroRotY,
        3.5,
        dt
      );

      sceneHandles.orbitGroup.rotation.y += dt * 0.72;
      sceneHandles.orbitGroup.position.y = 0.48 + Math.sin(elapsed * 2.1) * 0.06;

      // Update 4 option monolith crystals & selection rings
      const sel = selectedRef.current;
      const corr = correctIdxRef.current;
      const hov = hoveredRef.current;

      for (let i = 0; i < sceneHandles.optionCrystals.length; i++) {
        const crystal = sceneHandles.optionCrystals[i];
        const ring = sceneHandles.optionRingMeshes[i];
        const card = sceneHandles.optionCards[i];
        const crystalMat = crystal.material as THREE.MeshStandardMaterial;
        const ringMat = ring.material as THREE.MeshStandardMaterial;

        crystal.rotation.y += dt * (hov === i ? 3.4 : 1.4);
        const targetY =
          sel === i ? 1.28 : hov === i && sel === null ? 1.22 : 1.08 + Math.sin(elapsed * 2.4 + i * 0.9) * 0.05;
        crystal.position.y = THREE.MathUtils.damp(crystal.position.y, targetY, 8, dt);

        const targetScale = sel === i || (sel !== null && i === corr) ? 1.24 : hov === i && sel === null ? 1.16 : 1.0;
        const nextScale = THREE.MathUtils.damp(crystal.scale.x, targetScale, 8, dt);
        crystal.scale.setScalar(nextScale);

        const targetCardY = sel === i ? 0.12 : hov === i && sel === null ? 0.07 : 0;
        card.position.y = THREE.MathUtils.damp(card.position.y, targetCardY, 8, dt);

        if (sel !== null) {
          if (i === corr) {
            crystalMat.color.lerp(correctColor, Math.min(1, dt * 10));
            ringMat.color.lerp(correctColor, Math.min(1, dt * 10));
          } else if (i === sel) {
            crystalMat.color.lerp(wrongColor, Math.min(1, dt * 10));
            ringMat.color.lerp(wrongColor, Math.min(1, dt * 10));
          } else {
            crystalMat.color.lerp(dimmedColor, Math.min(1, dt * 10));
            ringMat.color.lerp(dimmedColor, Math.min(1, dt * 10));
          }
        } else if (hov === i) {
          crystalMat.color.lerp(hoverColor, Math.min(1, dt * 12));
          ringMat.color.lerp(hoverColor, Math.min(1, dt * 12));
        } else {
          crystalMat.color.lerp(defaultCrystalColor, Math.min(1, dt * 8));
          ringMat.color.lerp(defaultAccentColor, Math.min(1, dt * 8));
        }
      }

      // Trigger particle burst on correct answer
      if (burstTriggerRef.current !== lastBurstSeen) {
        lastBurstSeen = burstTriggerRef.current;
        particles.forEach((p, idx) => {
          const angle = (idx / particles.length) * Math.PI * 2;
          const speed = 1.4 + (idx % 3) * 0.55;
          p.mesh.visible = true;
          p.mesh.position.set(0, 1.35, -0.35);
          p.vx = Math.cos(angle) * speed;
          p.vy = 2.6 + (idx % 4) * 0.65;
          p.vz = Math.sin(angle) * speed;
          p.life = 1.0;
        });
      }

      particles.forEach((p) => {
        if (p.life <= 0) return;
        p.life -= dt * 0.95;
        if (p.life <= 0) {
          p.mesh.visible = false;
          return;
        }
        p.vy -= 5.2 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.rotation.x += dt * 4;
        p.mesh.rotation.y += dt * 5;
        p.mesh.scale.setScalar(Math.max(0.05, p.life));
      });

      controls.update();
      renderer.render(scene, camera);
      scheduleNext(tick);
    };

    scheduleNext(tick);

    return () => {
      stopped = true;
      cancelAnimationFrame(frameHandle);
      resizeObs.disconnect();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      controls.dispose();
      sceneHandlesRef.current = null;
      sceneHandles.dispose();
      particleGeo.dispose();
      particleMatA.dispose();
      particleMatB.dispose();
      envTarget.dispose();
      pmremGenerator.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [game.accentHex, game.id]);

  if (!currentQuestion) return null;

  const isCorrectAnswer = selectedOption === currentQuestion.correctIndex;

  return (
    <div className="relative w-full h-[640px] sm:h-[700px] rounded-[32px] overflow-hidden border border-[#C4D1E6] dark:border-[#26354E] bg-[#EFF4FF] dark:bg-[#0B1220] select-none">
      {/* Isolated WebGL Viewport Container */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Top Compact HUD Bar (Zero blur, flat M3 Expressive Blue) */}
      <div className="absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={() => {
              playBeta3DTone('click', muted);
              onExit();
            }}
            className="px-3.5 py-2 rounded-2xl bg-white dark:bg-[#111A2C] border border-[#C4D1E6] dark:border-[#26354E] text-[#0D1B2A] dark:text-[#E2EBFA] hover:bg-[#D3E3FD] dark:hover:bg-[#1E2E4A] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Çıkış</span>
          </button>

          <div className="px-3.5 py-2 rounded-2xl bg-white dark:bg-[#111A2C] border border-[#C4D1E6] dark:border-[#26354E] flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#0B57D0] dark:bg-[#A8C7FA] shrink-0" />
            <div className="leading-tight">
              <div className="text-[11px] font-bold text-[#0B57D0] dark:text-[#A8C7FA]">
                {game.subjectName} · {currentIndex + 1}/{questions.length}
              </div>
              <div className="text-xs font-bold text-[#0D1B2A] dark:text-white max-w-[190px] sm:max-w-[280px] truncate">
                {topicTitle}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 pointer-events-auto">
          {/* Score & Combo */}
          <div className="px-3.5 py-2 rounded-2xl bg-[#0B57D0] dark:bg-[#A8C7FA] text-white dark:text-[#041E49] text-xs font-bold inline-flex items-center gap-1.5">
            <Trophy className="w-3.5 h-3.5" />
            <span>{score} P</span>
            {combo > 1 && (
              <span className="ml-1 px-1.5 py-0.5 rounded-lg bg-white/20 dark:bg-[#041E49]/15 text-[10px] inline-flex items-center gap-0.5">
                <Flame className="w-3 h-3" />x{combo}
              </span>
            )}
          </div>

          {/* Hearts */}
          <div className="px-3 py-2 rounded-2xl bg-white dark:bg-[#111A2C] border border-[#C4D1E6] dark:border-[#26354E] flex items-center gap-1">
            {[0, 1, 2].map((heartIdx) => (
              <Heart
                key={heartIdx}
                className={`w-3.5 h-3.5 ${
                  heartIdx < lives
                    ? 'fill-[#EF4444] text-[#EF4444]'
                    : 'text-[#CBD5E1] dark:text-[#334155]'
                }`}
              />
            ))}
          </div>

          {/* Reset Camera */}
          <button
            type="button"
            title="Kamerayı Sıfırla"
            onClick={() => {
              playBeta3DTone('click', muted);
              cameraResetTriggerRef.current = performance.now();
            }}
            className="w-9 h-9 rounded-2xl bg-white dark:bg-[#111A2C] border border-[#C4D1E6] dark:border-[#26354E] text-[#0D1B2A] dark:text-[#E2EBFA] hover:bg-[#D3E3FD] dark:hover:bg-[#1E2E4A] flex items-center justify-center cursor-pointer transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {/* Mute Toggle */}
          <button
            type="button"
            title={muted ? 'Sesi Aç' : 'Sesi Kapat'}
            onClick={() => setMuted((m) => !m)}
            className="w-9 h-9 rounded-2xl bg-white dark:bg-[#111A2C] border border-[#C4D1E6] dark:border-[#26354E] text-[#0D1B2A] dark:text-[#E2EBFA] hover:bg-[#D3E3FD] dark:hover:bg-[#1E2E4A] flex items-center justify-center cursor-pointer transition-colors"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Collapsible Bottom Interactive Dock (Center 3D Viewport Unobstructed) */}
      <div className="absolute bottom-3 left-3 right-3 z-20 flex flex-col items-center pointer-events-none">
        <div className="w-full max-w-4xl rounded-[28px] bg-white dark:bg-[#111A2C] border border-[#C4D1E6] dark:border-[#26354E] pointer-events-auto overflow-hidden">
          {/* Dock Header Bar */}
          <div className="px-4 py-2.5 bg-[#EFF4FF] dark:bg-[#17233B] border-b border-[#C4D1E6] dark:border-[#26354E] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="px-2.5 py-1 rounded-xl bg-[#D3E3FD] dark:bg-[#0842A0] text-[#041E49] dark:text-[#D3E3FD] text-[11px] font-bold shrink-0">
                {currentQuestion.topicLabel}
              </span>
              <span className="hidden sm:inline text-[11px] font-medium text-[#5A6D88] dark:text-[#9FB0CC] truncate">
                3B sahneyi döndür, A-B-C-D kristallerine veya aşağıdaki kartlara dokun
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowHint((h) => !h)}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                  showHint
                    ? 'bg-[#FFDEAA] dark:bg-[#5E4200] text-[#281800] dark:text-[#FFDEAA]'
                    : 'bg-white dark:bg-[#111A2C] text-[#0B57D0] dark:text-[#A8C7FA] border border-[#C4D1E6] dark:border-[#26354E]'
                }`}
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>İpucu</span>
              </button>

              <button
                type="button"
                onClick={() => setDockCollapsed((c) => !c)}
                title="Paneli Gizle / Göster (H)"
                className="px-2.5 py-1 rounded-xl bg-white dark:bg-[#111A2C] border border-[#C4D1E6] dark:border-[#26354E] text-[#0D1B2A] dark:text-[#E2EBFA] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                <span>{dockCollapsed ? 'Soruyu Aç' : '3B Görünüm'}</span>
              </button>
            </div>
          </div>

          {!dockCollapsed && (
            <div className="p-3.5 sm:p-4 space-y-3">
              {/* Question Prompt */}
              <div className="space-y-1.5">
                <p className="text-sm sm:text-base font-bold text-[#0D1B2A] dark:text-white leading-snug">
                  {currentQuestion.prompt}
                </p>
                {showHint && (
                  <div className="px-3 py-2 rounded-2xl bg-[#FFDEAA] dark:bg-[#3A2906] text-[#281800] dark:text-[#FFDEAA] text-xs font-bold inline-flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span>İpucu: {currentQuestion.hint}</span>
                  </div>
                )}
              </div>

              {/* 4 Rounded-Rectangle M3 Blue Options */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {currentQuestion.options.map((optText, idx) => {
                  const isChosen = selectedOption === idx;
                  const isCorr = idx === currentQuestion.correctIndex;
                  const isHovered = hoveredOption === idx && !isAnswered;

                  let tileCls =
                    'bg-[#EFF4FF] dark:bg-[#17233B] border-[#C4D1E6] dark:border-[#2A3B59] text-[#0D1B2A] dark:text-[#E2EBFA] hover:bg-[#D3E3FD] dark:hover:bg-[#1E3152]';
                  let letterCls =
                    'bg-[#0B57D0] dark:bg-[#A8C7FA] text-white dark:text-[#041E49]';

                  if (isHovered) {
                    tileCls =
                      'bg-[#D3E3FD] dark:bg-[#1E3152] border-[#0B57D0] dark:border-[#A8C7FA] text-[#041E49] dark:text-white';
                  }

                  if (isAnswered) {
                    if (isCorr) {
                      tileCls =
                        'bg-[#D1FAE5] dark:bg-[#0F3526] border-[#10B981] text-[#064E3B] dark:text-[#A7F3D0]';
                      letterCls = 'bg-[#10B981] text-white';
                    } else if (isChosen) {
                      tileCls =
                        'bg-[#FEE2E2] dark:bg-[#41171B] border-[#EF4444] text-[#7F1D1D] dark:text-[#FECACA]';
                      letterCls = 'bg-[#EF4444] text-white';
                    } else {
                      tileCls =
                        'bg-[#F1F5F9] dark:bg-[#141D2E] border-[#CBD5E1] dark:border-[#23304A] text-[#64748B] dark:text-[#64748B]';
                      letterCls = 'bg-[#94A3B8] text-white dark:bg-[#334155]';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={isAnswered}
                      onMouseEnter={() => setHoveredOption(idx)}
                      onMouseLeave={() => setHoveredOption(null)}
                      onClick={() => handleSelectOption(idx)}
                      className={`px-3 py-2.5 rounded-2xl border text-left flex items-center gap-2.5 transition-colors cursor-pointer disabled:cursor-default ${tileCls}`}
                    >
                      <span
                        className={`w-7 h-7 rounded-xl text-xs font-extrabold flex items-center justify-center shrink-0 ${letterCls}`}
                      >
                        {OPTION_LETTERS[idx]}
                      </span>
                      <span className="text-xs sm:text-sm font-bold leading-snug">{optText}</span>
                    </button>
                  );
                })}
              </div>

              {/* Explanation & Next Action */}
              {isAnswered && (
                <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-t border-[#D3E3FD] dark:border-[#26354E]">
                  <div className="flex items-start gap-2 text-xs font-bold leading-relaxed">
                    {isCorrectAnswer ? (
                      <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-4 h-4 text-[#EF4444] shrink-0 mt-0.5" />
                    )}
                    <span className="text-[#0D1B2A] dark:text-[#E2EBFA]">
                      {currentQuestion.explanation}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleNextQuestion}
                    className="px-4 py-2.5 rounded-2xl bg-[#0B57D0] hover:bg-[#0842A0] dark:bg-[#A8C7FA] dark:hover:bg-[#D3E3FD] text-white dark:text-[#041E49] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition-colors"
                  >
                    <span>
                      {currentIndex + 1 >= questions.length || lives <= 0
                        ? 'Sonucu Gör'
                        : 'Sonraki Soru'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
