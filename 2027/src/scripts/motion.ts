/**
 * Sistema de movimento do portfólio 2027 (Fase 3, antecipado a pedido).
 *
 * Princípios:
 * - Tokens do estudo: expo.out (chegar), power3.inOut (viajar),
 *   back.out(1.5) (pousar/encaixar); durações 0.2 / 0.45 / 0.8s.
 * - Cada seção tem um gesto próprio ligado à metáfora do quebra-cabeça,
 *   nada de fade+translate genérico repetido.
 * - Sem JS ou com prefers-reduced-motion, o conteúdo nasce visível:
 *   os estados iniciais são aplicados só aqui, nunca no CSS.
 * - Funciona com View Transitions (astro:page-load) e limpa os
 *   ScrollTriggers ao trocar de página.
 */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const EASE_CHEGAR = 'expo.out';
const EASE_VIAJAR = 'power3.inOut';
const EASE_ENCAIXE = 'back.out(1.5)';

let ctx: gsap.Context | undefined;

function initMotion() {
  ctx?.revert();

  const mm = gsap.matchMedia();

  mm.add('(prefers-reduced-motion: no-preference)', () => {
    ctx = gsap.context(() => {
      /* ---- Hero: timeline de entrada --------------------------------
         A palavra chega primeiro (é o LCP em HTML), depois a frase,
         os CTAs e por fim o tabuleiro "pousa" com overshoot. */
      const hero = document.querySelector('.hero');
      if (hero) {
        const tl = gsap.timeline({ defaults: { ease: EASE_CHEGAR } });
        tl.from('.hero .eyebrow', { y: 16, opacity: 0, duration: 0.45 })
          .from(
            '.hero h1',
            { y: 34, opacity: 0, duration: 0.8, ease: EASE_ENCAIXE },
            '-=0.25',
          )
          .from('.hero .lead', { y: 22, opacity: 0, duration: 0.6 }, '-=0.45')
          .from(
            '.hero .cta-row .btn',
            { y: 18, opacity: 0, duration: 0.45, stagger: 0.08 },
            '-=0.35',
          )
          .from(
            '.hero .hero-puzzle',
            {
              y: 44,
              opacity: 0,
              scale: 0.985,
              duration: 0.8,
              ease: EASE_ENCAIXE,
            },
            '-=0.2',
          );
      }

      /* ---- Revelações por seção --------------------------------------
         [data-reveal] sobe com leve rotação que assenta (peça se
         aproximando do encaixe); grupos usam stagger. */
      gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((el) => {
        gsap.from(el, {
          y: 36,
          opacity: 0,
          rotate: 0.6,
          duration: 0.8,
          ease: EASE_CHEGAR,
          scrollTrigger: { trigger: el, start: 'top 85%', once: true },
        });
      });

      gsap.utils
        .toArray<HTMLElement>('[data-reveal-group]')
        .forEach((group) => {
          gsap.from(group.children, {
            y: 44,
            opacity: 0,
            rotate: (i: number) => (i % 2 === 0 ? -1.2 : 1.2),
            duration: 0.8,
            ease: EASE_ENCAIXE,
            stagger: 0.1,
            scrollTrigger: { trigger: group, start: 'top 82%', once: true },
          });
        });

      /* ---- Trajetória: a linha se desenha e as eras pousam ---------- */
      const eras = document.querySelector('.journey');
      if (eras) {
        gsap.from('.journey__era', {
          x: -28,
          opacity: 0,
          duration: 0.6,
          ease: EASE_VIAJAR,
          stagger: 0.14,
          scrollTrigger: { trigger: eras, start: 'top 80%', once: true },
        });
      }

      /* ---- Passos de "Como trabalho": números contam ---------------- */
      gsap.utils
        .toArray<HTMLElement>('.steps__number')
        .forEach((num) => {
          gsap.from(num, {
            scale: 0.6,
            opacity: 0,
            duration: 0.45,
            ease: EASE_ENCAIXE,
            scrollTrigger: { trigger: num, start: 'top 88%', once: true },
          });
        });
    });
  });
}

// Navegação é entre documentos (View Transitions nativas): cada página
// nasce com seu próprio ciclo de vida, sem roteador para limpar.
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initMotion);
} else {
  initMotion();
}
