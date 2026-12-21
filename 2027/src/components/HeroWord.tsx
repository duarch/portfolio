/**
 * HeroWord — o hero "Duarch" montável (protótipo v6 validado pelo André).
 *
 * As peças são fragmentos das próprias letras: a palavra é pintada num
 * atlas transparente (Geom, gradiente azul→roxo→rosa) e cada célula da
 * grade com tinta vira uma peça clássica extrudada com bevel, encaixes
 * complementares entre vizinhas e bordas retas junto ao vazio — sem
 * placa atrás da palavra, sem peça faltante. Sete peças começam soltas;
 * a rolagem (pin + scrub) as encaixa uma a uma, e toque, arrasto,
 * teclado ou "Montar tudo" fazem o mesmo. Ao completar, as emendas se
 * dissolvem e resta a palavra sólida, como o hero de 2026.
 *
 * SSR entrega a palavra em texto (poster/LCP e fallback sem WebGL ou
 * com movimento reduzido); o canvas assume quando estiver pronto.
 */

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './HeroWord.css';

export interface HeroWordLabels {
  assemble: string;
  reset: string;
  progress: string;
  complete: string;
  piece: string;
  fit: string;
  caption: string;
}

interface Props {
  labels: HeroWordLabels;
}

const WORD = 'Duarch';
const COLS = 18;
const ROWS = 5;
const LOOSE_COUNT = 7;
const DEPTH = 0.14;

type EdgeSign = 0 | 1 | -1;

interface PieceState {
  id: number;
  mesh: THREE.Mesh;
  home: THREE.Vector3;
  scatter: THREE.Vector3;
  scatterRot: number;
  fitted: boolean;
  manual: boolean;
  order: number;
}

function hashSign(a: number, b: number): EdgeSign {
  let h = (a * 374761393 + b * 668265263) ^ 0x5bf03635;
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) % 2 === 0 ? 1 : -1) as EdgeSign;
}

/** Caminho de uma borda de peça: reta ou com aba clássica (cabeça redonda, pescoço estreito). */
function edgePath(
  shape: THREE.Shape,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  sign: EdgeSign,
  first: boolean,
) {
  if (first) shape.moveTo(x0, y0);
  if (sign === 0) {
    shape.lineTo(x1, y1);
    return;
  }
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy * sign;
  const ny = ux * sign;
  const p = (t: number, n: number): [number, number] => [
    x0 + ux * len * t + nx * n,
    y0 + uy * len * t + ny * n,
  ];
  const neck = len * 0.14;
  const head = len * 0.22;
  const rise = len * 0.3;
  let [ax, ay] = p(0.5 - neck, 0);
  shape.lineTo(ax, ay);
  [ax, ay] = p(0.5 - neck * 0.55, rise * 0.45);
  const [bx, by] = p(0.5 - head, rise * 0.8);
  shape.quadraticCurveTo(ax, ay, bx, by);
  const [cx, cy] = p(0.5, rise);
  const [ex, ey] = p(0.5 + head, rise * 0.8);
  shape.bezierCurveTo(cx - ux * head * 0.4, cy - uy * head * 0.4, cx + ux * head * 0.4, cy + uy * head * 0.4, ex, ey);
  [ax, ay] = p(0.5 + neck * 0.55, rise * 0.45);
  const [fx, fy] = p(0.5 + neck, 0);
  shape.quadraticCurveTo(ax, ay, fx, fy);
  shape.lineTo(x1, y1);
}

function pieceShape(
  col: number,
  row: number,
  edges: { top: EdgeSign; right: EdgeSign; bottom: EdgeSign; left: EdgeSign },
): THREE.Shape {
  const x = col;
  const y = ROWS - 1 - row;
  const s = new THREE.Shape();
  edgePath(s, x, y + 1, x + 1, y + 1, edges.top, true);
  edgePath(s, x + 1, y + 1, x + 1, y, edges.right, false);
  edgePath(s, x + 1, y, x, y, edges.bottom, false);
  edgePath(s, x, y, x, y + 1, edges.left, false);
  s.closePath();
  return s;
}

function buildAtlas(): { texture: THREE.CanvasTexture; ink: boolean[][] } {
  const W = 1800;
  const H = 520;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 400px Geom, "Space Grotesk", sans-serif';
  const grad = ctx.createLinearGradient(0, 0, W, 0);
  grad.addColorStop(0, '#3a86ff');
  grad.addColorStop(0.35, '#7b4dff');
  grad.addColorStop(0.62, '#c44dff');
  grad.addColorStop(0.85, '#ff5c8a');
  grad.addColorStop(1, '#ff8a5c');
  ctx.fillStyle = grad;
  ctx.fillText(WORD, W / 2, H / 2 + 12);

  const cellW = W / COLS;
  const cellH = H / ROWS;
  const img = ctx.getImageData(0, 0, W, H).data;
  const ink: boolean[][] = [];
  for (let r = 0; r < ROWS; r++) {
    ink.push([]);
    for (let c = 0; c < COLS; c++) {
      let covered = 0;
      let total = 0;
      for (let y = Math.floor(r * cellH); y < (r + 1) * cellH; y += 6) {
        for (let x = Math.floor(c * cellW); x < (c + 1) * cellW; x += 6) {
          total++;
          if (img[(y * W + x) * 4 + 3] > 40) covered++;
        }
      }
      ink[r].push(covered / total > 0.03);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return { texture, ink };
}

export default function HeroWord({ labels }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [fittedCount, setFittedCount] = useState(0);
  const [complete, setComplete] = useState(false);
  const apiRef = useRef<{
    fitPiece: (id: number, manual: boolean) => void;
    assembleAll: () => void;
    scatterAll: () => void;
  } | null>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    const camera = new THREE.PerspectiveCamera(34, 3, 0.1, 100);
    const fitCamera = () => {
      const w = wrap.clientWidth;
      const h = wrap.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const fitH = (ROWS + 2.6) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
      const fitW = (COLS + 2.4) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect);
      camera.position.set(0, ROWS / 2, Math.max(fitH, fitW));
      camera.lookAt(0, ROWS / 2, 0);
      camera.updateProjectionMatrix();
    };

    const light = new THREE.DirectionalLight(0xffffff, 2.2);
    light.position.set(4, 9, 10);
    light.castShadow = true;
    light.shadow.mapSize.set(1024, 1024);
    light.shadow.radius = 6;
    light.shadow.camera.left = -14;
    light.shadow.camera.right = 14;
    light.shadow.camera.top = 10;
    light.shadow.camera.bottom = -4;
    scene.add(light);
    scene.add(new THREE.AmbientLight(0xffffff, 0.35));

    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(COLS + 8, ROWS + 6),
      new THREE.ShadowMaterial({ opacity: 0.32 }),
    );
    shadowPlane.position.set(0, ROWS / 2, -0.55);
    shadowPlane.receiveShadow = true;
    scene.add(shadowPlane);

    const { texture, ink } = buildAtlas();

    const edgeFor = (c: number, r: number, dir: 'top' | 'right' | 'bottom' | 'left'): EdgeSign => {
      const dc = dir === 'right' ? 1 : dir === 'left' ? -1 : 0;
      const dr = dir === 'bottom' ? 1 : dir === 'top' ? -1 : 0;
      const nc = c + dc;
      const nr = r + dr;
      if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS || !ink[nr][nc]) return 0;
      // Aresta compartilhada: sinal único por par, invertido do outro lado.
      const key = dir === 'right' || dir === 'left' ? [Math.min(c, nc), r, 0] : [c, Math.min(r, nr), 1];
      const sign = hashSign(key[0] * 31 + key[2], key[1] * 17 + key[2]);
      const mine = dir === 'right' || dir === 'bottom';
      return (mine ? sign : -sign) as EdgeSign;
    };

    const inkCells: { c: number; r: number }[] = [];
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++) if (ink[r][c]) inkCells.push({ c, r });

    // Peças soltas: espalhadas pela palavra, da esquerda para a direita.
    const sorted = [...inkCells].sort((a, b) => a.c - b.c || a.r - b.r);
    const looseKeys = new Set<string>();
    for (let i = 0; i < LOOSE_COUNT; i++) {
      const cell = sorted[Math.floor((i + 0.5) * (sorted.length / LOOSE_COUNT))];
      looseKeys.add(`${cell.c},${cell.r}`);
    }

    const material = new THREE.MeshPhysicalMaterial({
      map: texture,
      transparent: true,
      roughness: 0.34,
      metalness: 0.05,
      clearcoat: 0.65,
      clearcoatRoughness: 0.35,
      alphaTest: 0.02,
    });

    const pieces: PieceState[] = [];
    const group = new THREE.Group();
    group.position.x = -COLS / 2;
    scene.add(group);

    const scatterSpots: [number, number][] = [
      [-2.2, 6.4], [3.4, 6.9], [8.2, 6.5], [13.5, 6.8],
      [1.5, -1.7], [7.6, -2.0], [14.6, -1.6],
    ];
    let looseIndex = 0;

    for (const { c, r } of inkCells) {
      const shape = pieceShape(c, r, {
        top: edgeFor(c, r, 'top'),
        right: edgeFor(c, r, 'right'),
        bottom: edgeFor(c, r, 'bottom'),
        left: edgeFor(c, r, 'left'),
      });
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: DEPTH,
        bevelEnabled: true,
        bevelThickness: 0.03,
        bevelSize: 0.025,
        bevelSegments: 2,
        curveSegments: 10,
      });
      // UV em espaço da palavra: a arte atravessa as peças sem costura.
      const pos = geo.attributes.position;
      const uv = new Float32Array(pos.count * 2);
      for (let i = 0; i < pos.count; i++) {
        uv[i * 2] = pos.getX(i) / COLS;
        uv[i * 2 + 1] = pos.getY(i) / ROWS;
      }
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));

      const mesh = new THREE.Mesh(geo, material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);

      const isLoose = looseKeys.has(`${c},${r}`);
      const home = new THREE.Vector3(0, 0, 0);
      if (isLoose) {
        const [sx, sy] = scatterSpots[looseIndex % scatterSpots.length];
        const piece: PieceState = {
          id: pieces.length,
          mesh,
          home,
          scatter: new THREE.Vector3(sx - c, sy - (ROWS - 1 - r), 0.55),
          scatterRot: (looseIndex % 2 === 0 ? 1 : -1) * (0.25 + looseIndex * 0.06),
          fitted: false,
          manual: false,
          order: looseIndex,
        };
        mesh.position.copy(piece.scatter);
        mesh.rotation.z = piece.scatterRot;
        mesh.userData.pieceId = piece.id;
        pieces.push(piece);
        looseIndex++;
      }
    }

    // Palavra limpa final: aparece quando as emendas se dissolvem.
    const wordPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(COLS, ROWS),
      new THREE.MeshBasicMaterial({ map: texture, transparent: true, opacity: 0, depthWrite: false }),
    );
    wordPlane.position.set(0, ROWS / 2, DEPTH + 0.06);
    scene.add(wordPlane);

    const ordered = [...pieces].sort((a, b) => a.order - b.order);
    let isComplete = false;

    const refresh = () => {
      const count = pieces.filter((p) => p.fitted).length;
      setFittedCount(count);
      const nowComplete = count === pieces.length;
      if (nowComplete !== isComplete) {
        isComplete = nowComplete;
        setComplete(nowComplete);
        gsap.to(wordPlane.material, { opacity: nowComplete ? 1 : 0, duration: 0.45, ease: 'power2.out' });
        gsap.to(material, { opacity: nowComplete ? 0 : 1, duration: 0.45, ease: 'power2.out' });
        if (nowComplete) {
          wrap.classList.remove('hero-word--sweep');
          void wrap.offsetWidth;
          wrap.classList.add('hero-word--sweep');
        }
      }
    };

    const flyTo = (piece: PieceState, target: THREE.Vector3, rot: number, done?: () => void) => {
      gsap.killTweensOf(piece.mesh.position);
      gsap.killTweensOf(piece.mesh.rotation);
      const mid = piece.mesh.position.clone().lerp(target, 0.5);
      mid.y += 0.7;
      mid.z += 0.5;
      gsap.to(piece.mesh.position, {
        keyframes: [
          { x: mid.x, y: mid.y, z: mid.z, duration: 0.32, ease: 'power2.out' },
          { x: target.x, y: target.y, z: target.z, duration: 0.34, ease: 'back.out(1.4)' },
        ],
        onComplete: done,
      });
      gsap.to(piece.mesh.rotation, { z: rot, duration: 0.6, ease: 'power2.out' });
    };

    const fitPiece = (piece: PieceState, manual: boolean) => {
      if (piece.fitted) return;
      piece.fitted = true;
      if (manual) piece.manual = true;
      flyTo(piece, piece.home, 0, refresh);
      refresh();
    };

    const unfitPiece = (piece: PieceState) => {
      if (!piece.fitted || piece.manual) return;
      piece.fitted = false;
      flyTo(piece, piece.scatter, piece.scatterRot, refresh);
      refresh();
    };

    apiRef.current = {
      fitPiece: (id, manual) => {
        const piece = pieces.find((p) => p.id === id);
        if (piece) fitPiece(piece, manual);
      },
      assembleAll: () => ordered.forEach((p, i) => gsap.delayedCall(i * 0.09, () => fitPiece(p, true))),
      scatterAll: () => {
        pieces.forEach((p) => {
          p.manual = false;
          if (p.fitted) {
            p.fitted = false;
            flyTo(p, p.scatter, p.scatterRot, refresh);
          }
        });
        refresh();
      },
    };

    // Rolagem monta: pin do hero com scrub encaixa peça a peça.
    gsap.registerPlugin(ScrollTrigger);
    const heroSection = wrap.closest('section');
    let scrollTween: ScrollTrigger | undefined;
    if (heroSection) {
      scrollTween = ScrollTrigger.create({
        trigger: heroSection,
        start: 'top top',
        end: '+=130%',
        pin: true,
        scrub: 0.6,
        onUpdate: (self) => {
          const target = Math.round(self.progress * ordered.length);
          ordered.forEach((piece, i) => {
            if (i < target) fitPiece(piece, false);
            else unfitPiece(piece);
          });
        },
      });
    }

    // Arrasto com magnetismo; toque curto encaixa.
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.55);
    const hitPoint = new THREE.Vector3();
    let dragging: PieceState | null = null;
    let downAt = 0;
    let downPos = { x: 0, y: 0 };

    const setPointer = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const pick = (e: PointerEvent): PieceState | null => {
      setPointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(
        pieces.filter((p) => !p.fitted).map((p) => p.mesh),
        false,
      );
      if (!hits.length) return null;
      return pieces.find((p) => p.id === hits[0].object.userData.pieceId) ?? null;
    };

    const onDown = (e: PointerEvent) => {
      const piece = pick(e);
      downAt = performance.now();
      downPos = { x: e.clientX, y: e.clientY };
      if (piece) {
        dragging = piece;
        gsap.killTweensOf(piece.mesh.position);
        canvas.setPointerCapture(e.pointerId);
      }
    };

    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      setPointer(e);
      raycaster.setFromCamera(pointer, camera);
      if (raycaster.ray.intersectPlane(dragPlane, hitPoint)) {
        const local = group.worldToLocal(hitPoint.clone());
        dragging.mesh.position.set(local.x - 0.5, local.y - 0.5, 0.55);
        dragging.mesh.rotation.z *= 0.85;
      }
    };

    const onUp = (e: PointerEvent) => {
      if (!dragging) return;
      const piece = dragging;
      dragging = null;
      const moved = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      const distHome = piece.mesh.position.distanceTo(piece.home);
      if (distHome < 0.85 || (moved < 8 && performance.now() - downAt < 350)) {
        fitPiece(piece, true);
      } else {
        flyTo(piece, piece.scatter, piece.scatterRot);
      }
    };

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);

    let raf = 0;
    let visible = true;
    const render = () => {
      if (visible) renderer.render(scene, camera);
      raf = requestAnimationFrame(render);
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(wrap);

    fitCamera();
    render();
    setReady(true);
    refresh();

    const ro = new ResizeObserver(() => {
      fitCamera();
      ScrollTrigger.refresh();
    });
    ro.observe(wrap);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      scrollTween?.kill();
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) obj.geometry.dispose();
      });
      material.dispose();
      texture.dispose();
      renderer.dispose();
      apiRef.current = null;
    };
  }, []);

  const progressText = labels.progress
    .replace('{fitted}', String(fittedCount))
    .replace('{total}', String(LOOSE_COUNT));

  return (
    <div className={`hero-word${ready ? ' hero-word--ready' : ''}`} ref={wrapRef}>
      <p className="hero-word__text" aria-hidden={ready || undefined} role="img" aria-label={WORD}>
        {WORD}
      </p>
      <canvas ref={canvasRef} className="hero-word__canvas" aria-hidden="true" />
      <div className="hero-word__sweep" aria-hidden="true" />
      <div className="hero-word__controls">
        <p className="hero-word__progress" aria-live="polite">
          {complete ? labels.complete : progressText}
        </p>
        <div className="hero-word__buttons">
          <button type="button" className="btn btn--primary" onClick={() => apiRef.current?.assembleAll()}>
            {labels.assemble}
          </button>
          <button type="button" className="btn btn--ghost-light" onClick={() => apiRef.current?.scatterAll()}>
            {labels.reset}
          </button>
        </div>
        <div className="hero-word__sr-pieces">
          {Array.from({ length: LOOSE_COUNT }, (_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => apiRef.current?.fitPiece(i, true)}
            >
              {labels.fit} — {labels.piece} {i + 1}
            </button>
          ))}
        </div>
      </div>
      <p className="hero-word__caption">{labels.caption}</p>
    </div>
  );
}
