/**
 * PuzzleScene3D — CONTRATO da cena 3D (Fase 3), ainda não implementada.
 *
 * Este arquivo é o placeholder claramente marcado onde a cena
 * Three.js + React Three Fiber entrará. A fundação (Fase 2) entrega o
 * tabuleiro 2D jogável (HeroPuzzle) com o MESMO estado e as MESMAS
 * callbacks definidos aqui — trocar o renderizador não muda a página.
 *
 * Implementação prevista (blueprint do estudo, seção 4):
 * - Peças extrudadas de verdade: THREE.Shape programático a partir das
 *   bordas paramétricas de `buildBoard()` + ExtrudeGeometry com bevel.
 * - UV em espaço do tabuleiro (atlas único ≤2048²) para a arte atravessar
 *   as peças sem costura; meshPhysicalMaterial com clearcoat.
 * - Environment com Lightformers (PMREM local), sombra híbrida que aperta
 *   no pouso, drag em plano matemático com snap determinístico.
 * - frameloop="demand", DPR adaptativo, merge das peças encaixadas.
 * - Canvas monta após idle, sobre o poster 2D; H1 em HTML segue sendo o LCP.
 * - Sem WebGL ou com reduced-motion: permanece o fallback 2D jogável.
 */

import type { BoardDef } from '../lib/puzzle';

export interface PuzzleRendererProps {
  board: BoardDef;
  /** Índices das peças encaixadas. */
  fitted: ReadonlySet<number>;
  /** Encaixa/solta uma peça (clique, toque, teclado ou drag). */
  onTogglePiece: (id: number) => void;
  /** true quando o usuário prefere movimento reduzido. */
  reducedMotion: boolean;
  /** Rótulos acessíveis já traduzidos. */
  labels: {
    piece: string;
    fit: string;
    unfit: string;
    missingPiece: string;
  };
}

/**
 * Placeholder da Fase 3. Retorna null: quem renderiza hoje é o
 * fallback 2D em HeroPuzzle. Ao implementar, este componente passa a
 * renderizar o <Canvas> do R3F consumindo PuzzleRendererProps.
 */
export default function PuzzleScene3D(_props: PuzzleRendererProps) {
  return null;
}
