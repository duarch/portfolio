/**
 * SectionPuzzle — o buraco e a peça de cada seção.
 *
 * A rolagem promove a montagem: quando a seção entra na tela, a peça
 * solta deriva 55% do caminho até o buraco. O usuário completa o
 * gesto arrastando (desktop/tablet) ou tocando (celular); teclado
 * encaixa com Enter/Espaço. Encaixar completa a seção e avança o
 * progresso global (persistido em localStorage).
 *
 * Sem JS, o poster estático mostra buraco e peça lado a lado.
 * Com prefers-reduced-motion, não há deriva nem voo: encaixe direto.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SECTION_PIECES, singlePiecePath } from '../lib/puzzle';
import './SectionPuzzle.css';

export interface SectionPuzzleLabels {
  hint: string;
  fit: string;
  fitted: string;
  progress: string;
  complete: string;
}

interface Props {
  sectionId: string;
  index: number;
  total: number;
  labels: SectionPuzzleLabels;
}

const STORAGE_KEY = 'duarch2027-section-pieces';

function readFitted(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]'));
  } catch {
    return new Set();
  }
}

/** Arte por seção: pôr-do-sol da marca em quatro temperaturas. */
const ART: Record<string, [string, string, string]> = {
  projetos: ['#002d88', '#3a86ff', '#5b0069'],
  'como-trabalho': ['#5b0069', '#b5179e', '#ff5d8f'],
  trajetoria: ['#3a86ff', '#2ecc71', '#002d88'],
  contato: ['#ff5d8f', '#5b0069', '#002d88'],
};

export default function SectionPuzzle({
  sectionId,
  index,
  total,
  labels,
}: Props) {
  const path = useMemo(
    () => singlePiecePath(SECTION_PIECES[sectionId] ?? SECTION_PIECES.projetos),
    [sectionId],
  );
  const [c1, c2, c3] = ART[sectionId] ?? ART.projetos;
  const gradId = `sp-grad-${sectionId}`;
  const clipId = `sp-clip-${sectionId}`;

  const [fitted, setFitted] = useState(false);
  const [fittedCount, setFittedCount] = useState(0);
  const [drifted, setDrifted] = useState(false);
  const [drag, setDrag] = useState<{ dx: number; dy: number } | null>(null);
  // Movimento reduzido é tratado no CSS (sem deriva nem voo).

  const rootRef = useRef<HTMLDivElement>(null);
  const holeRef = useRef<HTMLDivElement>(null);
  const pieceRef = useRef<HTMLButtonElement>(null);
  const dragStart = useRef<{ x: number; y: number; moved: boolean } | null>(
    null,
  );

  /* Estado inicial vindo da persistência + progresso global. */
  useEffect(() => {
    const set = readFitted();
    setFitted(set.has(sectionId));
    setFittedCount(set.size);
    const onFit = () => setFittedCount(readFitted().size);
    window.addEventListener('duarch:puzzle-fit', onFit);
    return () => window.removeEventListener('duarch:puzzle-fit', onFit);
  }, [sectionId]);

  /* A rolagem promove a montagem: deriva ao entrar na tela. */
  useEffect(() => {
    const el = rootRef.current;
    if (!el || fitted) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setDrifted(true);
          io.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [fitted]);

  const fit = useCallback(() => {
    setDrag(null);
    setFitted(true);
    const set = readFitted();
    set.add(sectionId);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...set]));
    } catch {
      /* persistência é bônus; o encaixe vale na sessão */
    }
    setFittedCount(set.size);
    window.dispatchEvent(new CustomEvent('duarch:puzzle-fit'));
  }, [sectionId]);

  /* Distância atual da peça ao centro do buraco (px). */
  const distanceToHole = useCallback(() => {
    const hole = holeRef.current?.getBoundingClientRect();
    const piece = pieceRef.current?.getBoundingClientRect();
    if (!hole || !piece) return Infinity;
    return Math.hypot(
      hole.left + hole.width / 2 - (piece.left + piece.width / 2),
      hole.top + hole.height / 2 - (piece.top + piece.height / 2),
    );
  }, []);

  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (fitted) return;
    dragStart.current = { x: e.clientX, y: e.clientY, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const start = dragStart.current;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.hypot(dx, dy) > 6) start.moved = true;
    if (start.moved) setDrag({ dx, dy });
  };

  const onPointerUp = () => {
    const start = dragStart.current;
    dragStart.current = null;
    if (!start) return;
    // Toque (sem arrastar) também encaixa: celular não exige precisão.
    if (!start.moved || distanceToHole() < 56) fit();
    else setDrag(null); // volta à posição de deriva
  };

  const complete = fittedCount >= total;

  return (
    <div
      className={`section-puzzle${fitted ? ' is-fitted' : ''}`}
      ref={rootRef}
    >
      <div className="section-puzzle__stage">
        <div className="section-puzzle__hole" ref={holeRef} aria-hidden="true">
          <svg viewBox="-22 -22 144 144" role="presentation">
            <path d={path} className="section-puzzle__hole-shape" />
          </svg>
        </div>

        {!fitted && (
          <button
            type="button"
            ref={pieceRef}
            className={`section-puzzle__piece${drifted ? ' is-drifted' : ''}${
              drag ? ' is-dragging' : ''
            }`}
            style={
              drag
                ? {
                    transform: `translate(calc(-70% + ${drag.dx}px), calc(-50% + ${drag.dy}px)) rotate(0deg)`,
                  }
                : undefined
            }
            aria-label={labels.fit}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={() => setDrag(null)}
            onClick={(e) => {
              // Clique de teclado (Enter/Espaço) chega sem pointerdown.
              if (e.detail === 0) fit();
            }}
          >
            <svg viewBox="-22 -22 144 144" role="presentation">
              <defs>
                <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor={c1} />
                  <stop offset="0.55" stopColor={c2} />
                  <stop offset="1" stopColor={c3} />
                </linearGradient>
                <clipPath id={clipId}>
                  <path d={path} />
                </clipPath>
              </defs>
              <g clipPath={`url(#${clipId})`}>
                <rect x="-22" y="-22" width="144" height="144" fill={`url(#${gradId})`} />
                <circle cx="50" cy="38" r="16" fill="#f5f5f5" opacity="0.85" />
                <path
                  d="M-22 122 L18 74 L44 98 L72 66 L122 122 Z"
                  fill="#0f0f0f"
                  opacity="0.35"
                />
              </g>
              <path d={path} className="section-puzzle__piece-edge" />
            </svg>
          </button>
        )}

        {fitted && (
          <div className="section-puzzle__placed" aria-hidden="true">
            <svg viewBox="-22 -22 144 144" role="presentation">
              <defs>
                <linearGradient id={`${gradId}-in`} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor={c1} />
                  <stop offset="0.55" stopColor={c2} />
                  <stop offset="1" stopColor={c3} />
                </linearGradient>
                <clipPath id={`${clipId}-in`}>
                  <path d={path} />
                </clipPath>
              </defs>
              <g clipPath={`url(#${clipId}-in)`}>
                <rect x="-22" y="-22" width="144" height="144" fill={`url(#${gradId}-in)`} />
                <circle cx="50" cy="38" r="16" fill="#f5f5f5" opacity="0.85" />
                <path
                  d="M-22 122 L18 74 L44 98 L72 66 L122 122 Z"
                  fill="#0f0f0f"
                  opacity="0.35"
                />
              </g>
              <path d={path} className="section-puzzle__piece-edge" />
            </svg>
          </div>
        )}
      </div>

      <div className="section-puzzle__text">
        <p role="status" aria-live="polite">
          {fitted ? labels.fitted : labels.hint}
        </p>
        <p className="section-puzzle__progress">
          {complete
            ? labels.complete
            : `${fittedCount}/${total} ${labels.progress} · ${index}/${total}`}
        </p>
      </div>
    </div>
  );
}
