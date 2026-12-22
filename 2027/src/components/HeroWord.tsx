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
  progress: string;
  complete: string;
  piece: string;
  fit: string;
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

const ATLAS_W = 1800;
const ATLAS_H = 500;

/**
 * Gradiente de fundo da faixa do hero (135deg, #002d88 → #5b0069),
 * recortado para a área do canvas: a face de cada peça é um snapshot da
 * sua posição final (fundo + letra), então o fundo pintado no atlas
 * precisa coincidir com o fundo CSS atrás do canvas.
 */
function bgGradient(
  ctx: CanvasRenderingContext2D,
  wrapEl: HTMLElement,
  boardRect: { left: number; top: number; width: number; height: number },
): CanvasGradient {
  const section = wrapEl.closest('section');
  // O atlas cobre o tabuleiro (18×5), não o canvas inteiro: o recorte do
  // gradiente precisa mapear para o retângulo do tabuleiro na tela,
  // senão o fundo das peças não casa com o fundo CSS e o palco aparece.
  const canvasRect = boardRect;
  const sectionRect = section?.getBoundingClientRect() ?? canvasRect;
  // Eixo de 135deg em coordenadas CSS (y para baixo): aponta p/ baixo-direita.
  const d = { x: Math.SQRT1_2, y: Math.SQRT1_2 };
  const L =
    Math.abs(sectionRect.width * d.x) + Math.abs(sectionRect.height * d.y);
  const center = {
    x: sectionRect.left + sectionRect.width / 2,
    y: sectionRect.top + sectionRect.height / 2,
  };
  const toAtlas = (px: number, py: number) => ({
    x: ((px - canvasRect.left) / canvasRect.width) * ATLAS_W,
    y: ((py - canvasRect.top) / canvasRect.height) * ATLAS_H,
  });
  const p0 = toAtlas(center.x - d.x * (L / 2), center.y - d.y * (L / 2));
  const p1 = toAtlas(center.x + d.x * (L / 2), center.y + d.y * (L / 2));
  const grad = ctx.createLinearGradient(p0.x, p0.y, p1.x, p1.y);
  grad.addColorStop(0, '#002d88');
  grad.addColorStop(1, '#5b0069');
  return grad;
}

function paintWord(ctx: CanvasRenderingContext2D) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 380px Geom, "Space Grotesk", sans-serif';
  const grad = ctx.createLinearGradient(0, 0, ATLAS_W, 0);
  grad.addColorStop(0, '#3a86ff');
  grad.addColorStop(0.35, '#7b4dff');
  grad.addColorStop(0.62, '#c44dff');
  grad.addColorStop(0.85, '#ff5c8a');
  grad.addColorStop(1, '#ff8a5c');
  ctx.fillStyle = grad;
  ctx.fillText(WORD, ATLAS_W / 2, ATLAS_H / 2 + 10);
}

function buildAtlases(
  wrapEl: HTMLElement,
  getBoardRect: () => { left: number; top: number; width: number; height: number },
): {
  full: THREE.CanvasTexture;
  bg: THREE.CanvasTexture;
  word: THREE.CanvasTexture;
  ink: boolean[][];
  repaint: () => void;
} {
  const make = () => {
    const c = document.createElement('canvas');
    c.width = ATLAS_W;
    c.height = ATLAS_H;
    return c;
  };
  const fullCanvas = make();
  const bgCanvas = make();
  const wordCanvas = make();

  const paint = () => {
    const bgCtx = bgCanvas.getContext('2d')!;
    bgCtx.fillStyle = bgGradient(bgCtx, wrapEl, getBoardRect());
    bgCtx.fillRect(0, 0, ATLAS_W, ATLAS_H);

    const fullCtx = fullCanvas.getContext('2d')!;
    fullCtx.drawImage(bgCanvas, 0, 0);
    paintWord(fullCtx);

    const wordCtx = wordCanvas.getContext('2d')!;
    wordCtx.clearRect(0, 0, ATLAS_W, ATLAS_H);
    paintWord(wordCtx);
  };
  paint();

  const cellW = ATLAS_W / COLS;
  const cellH = ATLAS_H / ROWS;
  const img = wordCanvas.getContext('2d')!.getImageData(0, 0, ATLAS_W, ATLAS_H).data;
  const ink: boolean[][] = [];
  for (let r = 0; r < ROWS; r++) {
    ink.push([]);
    for (let c = 0; c < COLS; c++) {
      let covered = 0;
      let total = 0;
      for (let y = Math.floor(r * cellH); y < (r + 1) * cellH; y += 6) {
        for (let x = Math.floor(c * cellW); x < (c + 1) * cellW; x += 6) {
          total++;
          if (img[(y * ATLAS_W + x) * 4 + 3] > 40) covered++;
        }
      }
      ink[r].push(covered / total > 0.03);
    }
  }

  const toTexture = (c: HTMLCanvasElement) => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  const full = toTexture(fullCanvas);
  const bg = toTexture(bgCanvas);
  // Só a palavra, transparente fora das letras: é a cena final limpa,
  // sem placa — a palavra pousa direto no fundo da página.
  const word = toTexture(wordCanvas);
  return {
    full,
    bg,
    word,
    ink,
    repaint: () => {
      paint();
      full.needsUpdate = true;
      bg.needsUpdate = true;
      word.needsUpdate = true;
    },
  };
}

export default function HeroWord({ labels }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [fittedCount, setFittedCount] = useState(0);
  const [complete, setComplete] = useState(false);
  const apiRef = useRef<{
    fitPiece: (id: number, manual: boolean) => void;
  } | null>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const wrapEl: HTMLDivElement = wrap;
    const canvasEl: HTMLCanvasElement = canvas;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let cancelled = false;
    let cleanup: (() => void) | undefined;
    // A Geom precisa estar carregada antes de pintar o atlas, senão o
    // canvas cai no fallback e a palavra sai com outra cara.
    document.fonts
      .load('800 100px Geom')
      .catch(() => undefined)
      .then(() => {
        if (!cancelled) cleanup = init();
      });
    return () => {
      cancelled = true;
      cleanup?.();
    };

    function init(): (() => void) | undefined {

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvasEl, alpha: true, antialias: true });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    // Sem tone mapping: as faces precisam casar com o fundo CSS.
    renderer.toneMapping = THREE.NoToneMapping;

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    const camera = new THREE.PerspectiveCamera(34, 3, 0.1, 100);
    let visW = COLS + 2.4;
    let visH = ROWS + 2.6;
    const fitCamera = () => {
      const w = wrapEl.clientWidth;
      const h = wrapEl.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const fitH = (ROWS + 2.6) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
      const fitW = (COLS + 2.4) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect);
      camera.position.set(0, ROWS / 2, Math.max(fitH, fitW));
      camera.lookAt(0, ROWS / 2, 0);
      camera.updateProjectionMatrix();
      visH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
      visW = visH * camera.aspect;
    };
    // Retângulo do tabuleiro na tela (px de viewport), para o recorte
    // do gradiente casar com o fundo CSS atrás do canvas.
    const getBoardRect = () => {
      const rect = wrapEl.getBoundingClientRect();
      const bw = (COLS / visW) * rect.width;
      const bh = (ROWS / visH) * rect.height;
      return {
        left: rect.left + (rect.width - bw) / 2,
        top: rect.top + (rect.height - bh) / 2,
        width: bw,
        height: bh,
      };
    };

    const light = new THREE.DirectionalLight(0xffffff, 0.35);
    light.position.set(4, 9, 10);
    light.castShadow = true;
    light.shadow.mapSize.set(1024, 1024);
    light.shadow.radius = 6;
    light.shadow.camera.left = -14;
    light.shadow.camera.right = 14;
    light.shadow.camera.top = 10;
    light.shadow.camera.bottom = -4;
    scene.add(light);
    scene.add(new THREE.AmbientLight(0xffffff, 0.85));

    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(COLS + 8, ROWS + 6),
      new THREE.ShadowMaterial({ opacity: 0.32 }),
    );
    shadowPlane.position.set(0, ROWS / 2, 0.012);
    shadowPlane.receiveShadow = true;
    scene.add(shadowPlane);

    fitCamera();
    const atlases = buildAtlases(wrapEl, getBoardRect);
    const { ink } = atlases;

    // Fundo do tabuleiro: só o gradiente, sem a palavra — é o que aparece
    // nos buracos das peças soltas.
    const bgPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(COLS, ROWS),
      new THREE.MeshBasicMaterial({ map: atlases.bg, transparent: true }),
    );
    bgPlane.position.set(0, ROWS / 2, -0.02);
    scene.add(bgPlane);

    const edgeFor = (c: number, r: number, dir: 'top' | 'right' | 'bottom' | 'left'): EdgeSign => {
      const dc = dir === 'right' ? 1 : dir === 'left' ? -1 : 0;
      const dr = dir === 'bottom' ? 1 : dir === 'top' ? -1 : 0;
      const nc = c + dc;
      const nr = r + dr;
      // Tabuleiro completo: só a borda externa é reta.
      if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS) return 0;
      // Aresta compartilhada: sinal único por par, invertido do outro lado.
      const key = dir === 'right' || dir === 'left' ? [Math.min(c, nc), r, 0] : [c, Math.min(r, nr), 1];
      const sign = hashSign(key[0] * 31 + key[2], key[1] * 17 + key[2]);
      const mine = dir === 'right' || dir === 'bottom';
      return (mine ? sign : -sign) as EdgeSign;
    };

    const inkCells: { c: number; r: number }[] = [];
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++) if (ink[r][c]) inkCells.push({ c, r });

    // Peças soltas: espalhadas pela palavra em duas dimensões — uma por
    // faixa de colunas, alternando a linha para não enfileirar os buracos.
    const looseKeys = new Set<string>();
    const rowPreference = [2, 1, 3, 0, 4];
    for (let i = 0; i < LOOSE_COUNT; i++) {
      const c0 = Math.floor((i * COLS) / LOOSE_COUNT);
      const c1 = Math.floor(((i + 1) * COLS) / LOOSE_COUNT);
      const band = inkCells.filter((cell) => cell.c >= c0 && cell.c < c1);
      const wantedRow = rowPreference[i % rowPreference.length];
      const cell =
        band.find((b) => b.r === wantedRow) ??
        band[Math.floor(band.length / 2)] ??
        inkCells[Math.floor((i + 0.5) * (inkCells.length / LOOSE_COUNT))];
      looseKeys.add(`${cell.c},${cell.r}`);
    }
    const looseOrder = new Map([...looseKeys].map((key, i) => [key, i]));

    // Peças sólidas, sem transparência: a face é o snapshot da posição
    // final (fundo + letra). A transparência só entra no fim da cena,
    // quando as emendas se dissolvem na palavra limpa.
    // Acabamento fosco, como o logo do protótipo: sem brilho especular
    // no início da cena — o único brilho é a varredura ao completar.
    const faceMaterial = new THREE.MeshPhysicalMaterial({
      map: atlases.full,
      roughness: 0.55,
      metalness: 0.05,
      clearcoat: 0.15,
      clearcoatRoughness: 0.5,
      envMapIntensity: 0.12,
    });
    const sideMaterial = new THREE.MeshStandardMaterial({
      color: 0x241243,
      roughness: 0.6,
      envMapIntensity: 0.25,
    });
    const holeMaterial = new THREE.MeshBasicMaterial({
      map: atlases.bg,
      color: 0x6f6f82,
      transparent: true,
    });

    const pieces: PieceState[] = [];
    const group = new THREE.Group();
    group.position.x = -COLS / 2;
    scene.add(group);

    // Dispersão dentro do enquadramento em qualquer proporção: margens
    // visíveis são ~1,2 unidade nas laterais e ~1,3 em cima/embaixo.
    const scatterSpots: [number, number][] = [
      [0.6, 5.25], [4.6, -0.85], [7.8, 5.25], [11.2, -0.85],
      [14.8, 5.25], [2.4, -0.85], [16.2, -0.85],
    ];
    let looseIndex = 0;

    const allCells: { c: number; r: number }[] = [];
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++) allCells.push({ c, r });

    for (const { c, r } of allCells) {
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

      const mesh = new THREE.Mesh(geo, [faceMaterial, sideMaterial]);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);

      const isLoose = looseKeys.has(`${c},${r}`);
      const home = new THREE.Vector3(0, 0, 0);
      if (isLoose) {
        // Buraco da peça: o encaixe vazio, um pouco mais escuro que o fundo.
        const holeGeo = new THREE.ShapeGeometry(shape, 10);
        const hPos = holeGeo.attributes.position;
        const hUv = new Float32Array(hPos.count * 2);
        for (let i = 0; i < hPos.count; i++) {
          hUv[i * 2] = hPos.getX(i) / COLS;
          hUv[i * 2 + 1] = hPos.getY(i) / ROWS;
        }
        holeGeo.setAttribute('uv', new THREE.BufferAttribute(hUv, 2));
        const hole = new THREE.Mesh(holeGeo, holeMaterial);
        hole.position.z = 0.005;
        group.add(hole);
        mesh.userData.hole = hole;
        const [sx, sy] = scatterSpots[looseIndex % scatterSpots.length];
        const piece: PieceState = {
          id: pieces.length,
          mesh,
          home,
          scatter: new THREE.Vector3(sx - c, sy - (ROWS - 1 - r), 0.55),
          scatterRot: (looseIndex % 2 === 0 ? 1 : -1) * (0.25 + looseIndex * 0.06),
          fitted: false,
          manual: false,
          order: looseOrder.get(`${c},${r}`) ?? looseIndex,
        };
        mesh.position.copy(piece.scatter);
        mesh.rotation.z = piece.scatterRot;
        mesh.userData.pieceId = piece.id;
        pieces.push(piece);
        looseIndex++;
      }
    }

    // Cena final limpa: aparece quando as emendas se dissolvem — é aqui
    // que a transparência entra (as peças somem sobre a imagem final).
    // O plano usa o atlas só da palavra (transparente fora das letras) e
    // o fundo do tabuleiro sai junto: no estado final não sobra placa,
    // a palavra fica direto sobre o fundo da página.
    const wordPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(COLS, ROWS),
      new THREE.MeshBasicMaterial({ map: atlases.word, transparent: true, opacity: 0, depthWrite: false }),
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
        faceMaterial.transparent = true;
        sideMaterial.transparent = true;
        gsap.to(wordPlane.material, { opacity: nowComplete ? 1 : 0, duration: 0.45, ease: 'power2.out' });
        // A placa sai com as peças: fundo do tabuleiro, buracos e sombra
        // dissolvem no mesmo gesto, e voltam se a montagem desfizer.
        gsap.to([bgPlane.material, holeMaterial], {
          opacity: nowComplete ? 0 : 1,
          duration: 0.45,
          ease: 'power2.out',
        });
        gsap.to(shadowPlane.material, {
          opacity: nowComplete ? 0 : 0.32,
          duration: 0.45,
          ease: 'power2.out',
        });
        gsap.to([faceMaterial, sideMaterial], {
          opacity: nowComplete ? 0 : 1,
          duration: 0.45,
          ease: 'power2.out',
          onComplete: () => {
            if (!isComplete) {
              faceMaterial.transparent = false;
              sideMaterial.transparent = false;
            }
          },
        });
        if (nowComplete) {
          wrapEl.classList.remove('hero-word--sweep');
          void wrapEl.offsetWidth;
          wrapEl.classList.add('hero-word--sweep');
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
      flyTo(piece, piece.home, 0, () => {
        const hole = piece.mesh.userData.hole as THREE.Mesh | undefined;
        if (hole) hole.visible = false;
        refresh();
      });
      refresh();
    };

    // Montagem contínua, como no protótipo: a posição de cada peça é
    // função direta do progresso da rolagem (sem voos discretos) — a
    // peça desliza da dispersão ao encaixe com um arco suave, e desfaz
    // pelo mesmo caminho ao rolar de volta.
    let scrubProgress = 0;
    const applyScrub = (progress: number) => {
      scrubProgress = progress;
      let changed = false;
      ordered.forEach((piece, i) => {
        if (piece.manual) return;
        const raw = THREE.MathUtils.clamp(progress * ordered.length - i, 0, 1);
        const e = raw * raw * (3 - 2 * raw);
        const arc = Math.sin(e * Math.PI);
        piece.mesh.position.set(
          THREE.MathUtils.lerp(piece.scatter.x, piece.home.x, e),
          THREE.MathUtils.lerp(piece.scatter.y, piece.home.y, e) + arc * 0.55,
          THREE.MathUtils.lerp(piece.scatter.z, piece.home.z, e) + arc * 0.35,
        );
        piece.mesh.rotation.z = piece.scatterRot * (1 - e);
        const fitted = raw >= 1;
        if (fitted !== piece.fitted) {
          piece.fitted = fitted;
          changed = true;
        }
        const hole = piece.mesh.userData.hole as THREE.Mesh | undefined;
        if (hole) hole.visible = raw < 0.92;
      });
      if (changed) refresh();
    };

    apiRef.current = {
      fitPiece: (id, manual) => {
        const piece = pieces.find((p) => p.id === id);
        if (piece) fitPiece(piece, manual);
      },
    };

    // Rolagem monta: pin do hero; o progresso dirige as peças de forma
    // contínua (applyScrub), como no protótipo validado.
    gsap.registerPlugin(ScrollTrigger);
    const heroSection = wrapEl.closest('section');
    let scrollTween: ScrollTrigger | undefined;
    if (heroSection) {
      scrollTween = ScrollTrigger.create({
        trigger: heroSection,
        start: 'top top',
        end: '+=130%',
        pin: true,
        scrub: 0.6,
        onUpdate: (self) => applyScrub(self.progress),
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
      const rect = canvasEl.getBoundingClientRect();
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
        canvasEl.setPointerCapture(e.pointerId);
      }
    };

    let hovered: PieceState | null = null;
    const onMove = (e: PointerEvent) => {
      if (!dragging) {
        // Hover levanta a peça solta, como no protótipo (só mouse).
        if (e.pointerType === 'mouse') {
          const piece = pick(e);
          if (piece !== hovered) {
            if (hovered) gsap.to(hovered.mesh.scale, { x: 1, y: 1, z: 1, duration: 0.25 });
            hovered = piece;
            if (hovered) gsap.to(hovered.mesh.scale, { x: 1.04, y: 1.04, z: 1.04, duration: 0.25 });
            canvasEl.style.cursor = hovered ? 'grab' : '';
          }
        }
        return;
      }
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
        // Solta sem encaixar: volta ao controle da rolagem.
        flyTo(piece, piece.scatter, piece.scatterRot, () => applyScrub(scrubProgress));
      }
    };

    canvasEl.addEventListener('pointerdown', onDown);
    canvasEl.addEventListener('pointermove', onMove);
    canvasEl.addEventListener('pointerup', onUp);
    canvasEl.addEventListener('pointercancel', onUp);

    let raf = 0;
    let visible = true;
    const render = () => {
      if (visible) renderer.render(scene, camera);
      raf = requestAnimationFrame(render);
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(wrapEl);

    fitCamera();
    render();
    setReady(true);
    refresh();

    let repaintTimer = 0;
    const ro = new ResizeObserver(() => {
      fitCamera();
      ScrollTrigger.refresh();
      // O recorte do gradiente depende da geometria da faixa: repinta
      // quando o redimensionamento assenta.
      window.clearTimeout(repaintTimer);
      repaintTimer = window.setTimeout(() => atlases.repaint(), 250);
    });
    ro.observe(wrapEl);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      scrollTween?.kill();
      canvasEl.removeEventListener('pointerdown', onDown);
      canvasEl.removeEventListener('pointermove', onMove);
      canvasEl.removeEventListener('pointerup', onUp);
      canvasEl.removeEventListener('pointercancel', onUp);
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) obj.geometry.dispose();
      });
      faceMaterial.dispose();
      sideMaterial.dispose();
      holeMaterial.dispose();
      atlases.full.dispose();
      atlases.bg.dispose();
      renderer.dispose();
      apiRef.current = null;
    };
    }
  }, []);

  const progressText = labels.progress
    .replace('{fitted}', String(fittedCount))
    .replace('{total}', String(LOOSE_COUNT));

  return (
    <div className={`hero-word${ready ? ' hero-word--ready' : ''}`} ref={wrapRef}>
      <div className="hero-word__stage">
        <p className="hero-word__text" aria-hidden={ready || undefined} role="img" aria-label={WORD}>
          {WORD}
        </p>
        <canvas ref={canvasRef} className="hero-word__canvas" aria-hidden="true" />
        <div className="hero-word__sweep" aria-hidden="true" />
      </div>
      {/* Sem botões visíveis: a rolagem monta. Progresso e encaixe por
          teclado ficam disponíveis só para tecnologias assistivas. */}
      <p className="sr-only" aria-live="polite">
        {complete ? labels.complete : progressText}
      </p>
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
  );
}
