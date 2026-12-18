/**
 * HeroPuzzle — island React do hero.
 *
 * Hoje renderiza o tabuleiro 2D jogável (SVG/DOM): peças clicáveis que
 * encaixam com snap, botão "Montar", progresso anunciado e branch de
 * movimento reduzido. Na Fase 3, `PuzzleScene3D` assume a renderização
 * com o mesmo estado (ver contrato em PuzzleScene3D.tsx) e este
 * componente permanece como fallback acessível.
 *
 * SSR entrega o tabuleiro montado (poster instantâneo, sem JS também
 * funciona como imagem); ao hidratar, se o movimento for permitido, as
 * peças se dispersam convidando ao jogo.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { buildBoard, type PieceDef } from '../lib/puzzle';
import PuzzleScene3D, { type PuzzleRendererProps } from './PuzzleScene3D';
import './HeroPuzzle.css';

/** Fase 3 liga isto quando a cena 3D estiver pronta e medida. */
const USE_3D_SCENE = false;

export interface HeroPuzzleLabels {
  assemble: string;
  reset: string;
  progress: string;
  complete: string;
  piece: string;
  fit: string;
  unfit: string;
  missingPiece: string;
  caption: string;
}

interface Props {
  labels: HeroPuzzleLabels;
}

export default function HeroPuzzle({ labels }: Props) {
  const board = useMemo(() => buildBoard(4, 3, 100), []);
  const total = board.pieces.length;
  // Estado inicial montado: é o poster do SSR e o estado de reduced-motion.
  const [fitted, setFitted] = useState<ReadonlySet<number>>(
    () => new Set(board.pieces.map((p) => p.id)),
  );
  const [reducedMotion, setReducedMotion] = useState(false);
  const [assembling, setAssembling] = useState(false);
  const mounted = useRef(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    if (!mounted.current) {
      mounted.current = true;
      if (!mq.matches) {
        // Dispersa após a hidratação: o tabuleiro "desmonta" e convida.
        const t = window.setTimeout(() => setFitted(new Set()), 350);
        return () => window.clearTimeout(t);
      }
    }
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const togglePiece = (id: number) => {
    setAssembling(false);
    setFitted((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const assembleAll = () => {
    setAssembling(true);
    setFitted(new Set(board.pieces.map((p) => p.id)));
  };

  const resetAll = () => {
    setAssembling(false);
    setFitted(new Set());
  };

  const fittedCount = fitted.size;
  const complete = fittedCount === total;

  const rendererProps: PuzzleRendererProps = {
    board,
    fitted,
    onTogglePiece: togglePiece,
    reducedMotion,
    labels: {
      piece: labels.piece,
      fit: labels.fit,
      unfit: labels.unfit,
      missingPiece: labels.missingPiece,
    },
  };

  return (
    <div className="hero-puzzle">
      {USE_3D_SCENE ? (
        <PuzzleScene3D {...rendererProps} />
      ) : (
        <PuzzleBoard2D
          {...rendererProps}
          assembling={assembling}
          complete={complete}
        />
      )}

      <div className="hero-puzzle__controls">
        <button type="button" className="btn btn--green" onClick={assembleAll}>
          {labels.assemble}
        </button>
        <button type="button" className="btn btn--ghost-light" onClick={resetAll}>
          {labels.reset}
        </button>
        <p className="hero-puzzle__progress" role="status" aria-live="polite">
          {complete
            ? labels.complete
            : `${fittedCount} / ${total} ${labels.progress}`}
        </p>
      </div>
      <p className="hero-puzzle__caption">{labels.caption}</p>
    </div>
  );
}

interface Board2DProps extends PuzzleRendererProps {
  assembling: boolean;
  complete: boolean;
}

/** Renderizador 2D: SVG com peças-botão (teclado completo). */
function PuzzleBoard2D({
  board,
  fitted,
  onTogglePiece,
  labels,
  assembling,
  complete,
}: Board2DProps) {
  return (
    <svg
      className="hero-puzzle__board"
      viewBox={`-30 -30 ${board.width + 60} ${board.height + 60}`}
      role="group"
      aria-label={`${labels.piece} 1–${board.pieces.length}`}
    >
      <defs>
        {/* Arte em espaço do tabuleiro: o gradiente atravessa as peças. */}
        <linearGradient
          id="board-art"
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="0"
          x2={board.width}
          y2={board.height}
        >
          <stop offset="0%" stopColor="#002d88" />
          <stop offset="55%" stopColor="#3a86ff" />
          <stop offset="100%" stopColor="#5b0069" />
        </linearGradient>
        <filter id="piece-shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="3" stdDeviation="3" floodOpacity="0.35" />
        </filter>
      </defs>

      {/* Silhuetas dos encaixes: onde cada peça mora. */}
      {board.pieces.map((piece) => (
        <path
          key={`slot-${piece.id}`}
          d={piece.path}
          className="hero-puzzle__slot"
        />
      ))}

      {board.pieces.map((piece, index) => (
        <PieceShape
          key={piece.id}
          piece={piece}
          fitted={fitted.has(piece.id)}
          delay={assembling ? index * 60 : 0}
          complete={complete}
          labels={labels}
          onToggle={() => onTogglePiece(piece.id)}
        />
      ))}
    </svg>
  );
}

function PieceShape({
  piece,
  fitted,
  delay,
  complete,
  labels,
  onToggle,
}: {
  piece: PieceDef;
  fitted: boolean;
  delay: number;
  complete: boolean;
  labels: PuzzleRendererProps['labels'];
  onToggle: () => void;
}) {
  const transform = fitted
    ? 'translate(0px, 0px) rotate(0deg)'
    : `translate(${piece.scatter.dx}px, ${piece.scatter.dy}px) rotate(${piece.scatter.rotate}deg)`;
  const name = piece.isMissingPiece
    ? `${labels.piece} ${piece.id + 1} — ${labels.missingPiece}`
    : `${labels.piece} ${piece.id + 1}`;
  return (
    <g
      className={`hero-puzzle__piece${fitted ? ' is-fitted' : ''}${
        piece.isMissingPiece ? ' is-missing-piece' : ''
      }${complete && piece.isMissingPiece ? ' is-complete' : ''}`}
      style={{
        transform,
        transformOrigin: `${piece.cx}px ${piece.cy}px`,
        transitionDelay: `${delay}ms`,
      }}
      tabIndex={0}
      role="button"
      aria-pressed={fitted}
      aria-label={`${name}: ${fitted ? labels.unfit : labels.fit}`}
      onClick={onToggle}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onToggle();
        }
      }}
    >
      <path d={piece.path} filter="url(#piece-shadow)" />
    </g>
  );
}
