/**
 * Geometria do tabuleiro de quebra-cabeça (2D hoje, 3D na Fase 3).
 *
 * A mesma definição de peças alimenta o fallback SVG jogável e, depois,
 * a cena Three.js/R3F: bordas paramétricas (reta/aba/encaixe) geradas de
 * forma determinística — nada de Math.random() em render, o erro da v2026.
 */

export type EdgeKind = 'flat' | 'tab' | 'blank';

export interface PieceDef {
  id: number;
  col: number;
  row: number;
  /** Path SVG da peça em coordenadas do tabuleiro (unidades do viewBox). */
  path: string;
  /** Centro da peça (para rotação/transformações). */
  cx: number;
  cy: number;
  /** Deslocamento inicial quando "espalhada" (determinístico). */
  scatter: { dx: number; dy: number; rotate: number };
  /** A peça do André: a última a encaixar, destacada em verde. */
  isMissingPiece: boolean;
}

export interface BoardDef {
  cols: number;
  rows: number;
  width: number;
  height: number;
  pieces: PieceDef[];
}

/** PRNG determinístico (mulberry32): mesma dispersão em todo carregamento. */
function mulberry32(seed: number) {
  return function next() {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Desenha uma borda de peça de (x0,y0) até (x1,y1) com aba ou encaixe.
 * O botão do quebra-cabeça é uma curva cúbica clássica: pescoço estreito,
 * cabeça redonda. `dir` = +1 aba para fora, -1 encaixe para dentro.
 */
function edgePath(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  kind: EdgeKind,
): string {
  if (kind === 'flat') return `L ${x1} ${y1}`;
  const dir = kind === 'tab' ? 1 : -1;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  // Normal para fora da peça no percurso horário: (uy, -ux).
  const nx = uy * dir;
  const ny = -ux * dir;
  const p = (t: number, n: number) =>
    `${(x0 + ux * len * t + nx * n).toFixed(2)} ${(y0 + uy * len * t + ny * n).toFixed(2)}`;
  const s = len; // escala do botão proporcional ao lado da peça
  return [
    `L ${p(0.35, 0)}`,
    `C ${p(0.4, 0)} ${p(0.37, 0.05 * s)} ${p(0.38, 0.1 * s)}`,
    `C ${p(0.4, 0.22 * s)} ${p(0.6, 0.22 * s)} ${p(0.62, 0.1 * s)}`,
    `C ${p(0.63, 0.05 * s)} ${p(0.6, 0)} ${p(0.65, 0)}`,
    `L ${x1} ${y1}`,
  ].join(' ');
}

function opposite(kind: EdgeKind): EdgeKind {
  return kind === 'tab' ? 'blank' : kind === 'blank' ? 'tab' : 'flat';
}

/**
 * Constrói o tabuleiro. Bordas internas são complementares por construção:
 * a aba de uma peça é o encaixe da vizinha.
 */
export function buildBoard(cols = 4, rows = 3, cell = 100): BoardDef {
  const rand = mulberry32(2027);
  // Bordas verticais (entre colunas) e horizontais (entre linhas).
  const vEdges: EdgeKind[][] = []; // vEdges[row][col] = borda esquerda da peça
  const hEdges: EdgeKind[][] = []; // hEdges[row][col] = borda superior da peça
  // Cada borda interna é sorteada uma única vez (como borda esquerda/
  // superior da peça); a borda da vizinha é o complemento dela.
  for (let r = 0; r < rows; r++) {
    vEdges.push([]);
    hEdges.push([]);
    for (let c = 0; c < cols; c++) {
      vEdges[r].push(c === 0 ? 'flat' : rand() > 0.5 ? 'tab' : 'blank');
      hEdges[r].push(r === 0 ? 'flat' : rand() > 0.5 ? 'tab' : 'blank');
    }
  }
  // Bordas externas sempre retas.
  const rightOf = (r: number, c: number): EdgeKind =>
    c === cols - 1 ? 'flat' : opposite(vEdges[r][c + 1]);
  const bottomOf = (r: number, c: number): EdgeKind =>
    r === rows - 1 ? 'flat' : opposite(hEdges[r + 1][c]);

  const missingId = Math.floor((cols * rows) / 2) + 1; // peça central-ish
  const pieces: PieceDef[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * cell;
      const y = r * cell;
      const id = r * cols + c;
      // Percurso horário: topo → direita → base → esquerda.
      const path = [
        `M ${x} ${y}`,
        edgePath(x, y, x + cell, y, hEdges[r][c]),
        edgePath(x + cell, y, x + cell, y + cell, rightOf(r, c)),
        edgePath(x + cell, y + cell, x, y + cell, bottomOf(r, c)),
        edgePath(x, y + cell, x, y, vEdges[r][c]),
        'Z',
      ].join(' ');
      pieces.push({
        id,
        col: c,
        row: r,
        path,
        cx: x + cell / 2,
        cy: y + cell / 2,
        scatter: {
          dx: Math.round((rand() - 0.5) * cell * 0.9),
          dy: Math.round((rand() - 0.5) * cell * 0.9),
          rotate: Math.round((rand() - 0.5) * 36),
        },
        isMissingPiece: id === missingId,
      });
    }
  }
  return { cols, rows, width: cols * cell, height: rows * cell, pieces };
}

/**
 * Path de uma peça única (para os buracos/peças das seções).
 * Origem no canto superior esquerdo da célula; abas podem ultrapassar
 * os limites — quem renderiza deve dar respiro no viewBox.
 */
export function singlePiecePath(
  edges: { top: EdgeKind; right: EdgeKind; bottom: EdgeKind; left: EdgeKind },
  size = 100,
): string {
  return [
    `M 0 0`,
    edgePath(0, 0, size, 0, edges.top),
    edgePath(size, 0, size, size, edges.right),
    edgePath(size, size, 0, size, edges.bottom),
    edgePath(0, size, 0, 0, edges.left),
    'Z',
  ].join(' ');
}

/** Variações clássicas por seção (determinísticas, uma por buraco). */
export const SECTION_PIECES: Record<
  string,
  { top: EdgeKind; right: EdgeKind; bottom: EdgeKind; left: EdgeKind }
> = {
  projetos: { top: 'tab', right: 'blank', bottom: 'tab', left: 'blank' },
  'como-trabalho': { top: 'blank', right: 'tab', bottom: 'blank', left: 'tab' },
  trajetoria: { top: 'tab', right: 'tab', bottom: 'blank', left: 'blank' },
  contato: { top: 'blank', right: 'blank', bottom: 'tab', left: 'tab' },
};
