// Dicionários de interface PT/EN/ES.
// PT é a fonte; EN e ES são tipados contra ele — chave faltando vira
// erro de compilação, não texto quebrado em produção.

export const locales = ['pt', 'en', 'es'] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = 'pt';

/** Segmento de URL dos cases por idioma (rotas simétricas, nomes locais). */
export const caseSegment: Record<Locale, string> = {
  pt: 'projetos',
  en: 'projects',
  es: 'proyectos',
};

const pt = {
  'meta.title': 'André Duarch — Sou a peça que falta no seu time',
  'meta.description':
    'Portfólio de André Duarch, desenvolvedor full-stack: produtos web e mobile, dataviz e open source. Sou a peça que conecta as outras.',
  'a11y.skipToContent': 'Pular para o conteúdo',
  'nav.home': 'Início',
  'nav.projects': 'Projetos',
  'nav.howIWork': 'Como trabalho',
  'nav.journey': 'Trajetória',
  'nav.contact': 'Contato',
  'nav.language': 'Idioma',
  'nav.menu': 'Menu',
  'hero.eyebrow': 'André Duarch · desenvolvedor full-stack · Brasília, DF',
  'hero.title': 'Sou a peça que falta no seu time',
  'hero.lead':
    'Eu não sou apenas mais uma peça. Sou a peça que conecta as outras — 26 anos de setor bancário e uma trajetória que virou código: produtos publicados, dados que provam e open source mantido.',
  'hero.cta.projects': 'Ver projetos',
  'hero.cta.resume': 'Currículo',
  'hero.cta.hire': 'Tenho um projeto',
  'hero.puzzle.caption':
    'Tabuleiro jogável em 2D — a cena 3D com peças extrudadas chega na próxima fase.',
  'hero.puzzle.assemble': 'Montar',
  'hero.puzzle.reset': 'Desmontar',
  'hero.puzzle.progress': 'peças encaixadas',
  'hero.puzzle.complete':
    'Tabuleiro completo. A última peça é a que conecta as outras.',
  'hero.puzzle.pieceLabel': 'Peça',
  'hero.puzzle.fit': 'encaixar',
  'hero.puzzle.unfit': 'soltar',
  'hero.puzzle.missingPiece': 'a peça que faltava',
  'section.puzzle.hint':
    'Falta uma peça nesta seção. Arraste a peça solta até o buraco — ou toque nela.',
  'section.puzzle.fit': 'Encaixar a peça desta seção',
  'section.puzzle.fitted': 'Peça encaixada. Seção completa.',
  'section.puzzle.progress': 'peças das seções encaixadas',
  'section.puzzle.complete':
    'Todas as peças encaixadas. O quebra-cabeça inteiro se completa com você no time.',
  'projects.title': 'Projetos em destaque',
  'projects.lead':
    'Quatro peças completadas do tabuleiro: produto, dados, design system e engenharia de biblioteca. Cada case mostra problema, decisões e resultado com fonte.',
  'projects.readCase': 'Ler o case',
  'projects.stubBadge': 'Case em produção',
  'how.title': 'Como trabalho',
  'how.lead':
    'Para vagas e para projetos avulsos, o processo é o mesmo: entender antes de construir, prototipar o risco e entregar com evidência.',
  'how.step1.title': 'Entender',
  'how.step1.text':
    'Problema, contexto e critério de sucesso antes de qualquer linha de código.',
  'how.step2.title': 'Prototipar',
  'how.step2.text':
    'O risco técnico vira protótipo medido — performance e sensação testadas no aparelho real.',
  'how.step3.title': 'Construir',
  'how.step3.text':
    'Código limpo, acessível e testado, com decisões registradas e números verificáveis.',
  'how.step4.title': 'Entregar e acompanhar',
  'how.step4.text':
    'Publicação, medição e iteração. Portfólio é processo: 2027.1, 2027.2, sempre montando.',
  'how.types':
    'Tipos de projeto: produto web e mobile, dashboards e dataviz, automação e design systems.',
  'journey.title': 'Trajetória',
  'journey.lead':
    'A ordem em que as peças foram encontradas: do setor bancário ao desenvolvimento full-stack.',
  'journey.era1.title': 'Setor bancário',
  'journey.era1.period': '2000 — 2023',
  'journey.era1.text':
    'Carreira construída dentro de um grande banco brasileiro: área comercial e gestão, com o domínio de negócio que hoje vira software.',
  'journey.era2.title': 'A virada para o código',
  'journey.era2.period': '2023 — hoje',
  'journey.era2.text':
    'Transição para desenvolvimento full-stack (Assessor III UE desde dezembro de 2023): Angular, Node e AngularJS em sistemas reais.',
  'journey.era3.title': 'Produtos públicos',
  'journey.era3.period': '2026',
  'journey.era3.text':
    'Persiga nas lojas, @duarch/bbdv no npm e o tema Canindé no Marketplace: o domínio virou artefato público.',
  'journey.era4.title': 'Aprendendo agora',
  'journey.era4.period': '2027',
  'journey.era4.text':
    'A peça que ainda falta no tabuleiro — e é assim que ela deve estar: rotulada, não escondida.',
  'contact.title': 'Vamos montar algo juntos?',
  'contact.lead':
    'Dois caminhos, um tabuleiro: para vagas, o currículo e o e-mail; para projetos, uma conversa sobre o seu problema.',
  'contact.jobs.title': 'Para vagas',
  'contact.jobs.text': 'Currículo completo em PT, EN e ES, com trajetória e stack.',
  'contact.jobs.cta': 'Ver currículo',
  'contact.projects.title': 'Para projetos',
  'contact.projects.text':
    'Projetos selecionados de produto, dataviz e automação. Posso detalhar experiência sigilosa em conversa, sob NDA quando necessário.',
  'contact.projects.cta': 'Tenho um projeto',
  'contact.availability':
    'Base em Brasília, DF.',
  'case.role': 'Meu papel',
  'case.stack': 'Stack',
  'case.results': 'Resultados',
  'case.metrics': 'Números com fonte',
  'case.links': 'Links',
  'case.backToProjects': 'Voltar aos projetos',
  'case.stubNote':
    'Este case está em produção: o resumo e os links já são reais; a narrativa completa chega na próxima iteração do portfólio.',
  'case.confidentialBadge': 'Peça de verso — trabalho sigiloso, frente reservada',
  'footer.versions': 'Arquivo de versões',
  'footer.rights': 'Feito peça a peça em Brasília.',
  'footer.source': 'Código-fonte no GitHub',
  'notFound.title': 'Esta peça não existe neste tabuleiro',
  'notFound.lead': 'A página que você procura não foi encontrada.',
  'notFound.cta': 'Voltar ao início',
} as const;

export type UIKey = keyof typeof pt;
type Dictionary = Record<UIKey, string>;

const en: Dictionary = {
  'meta.title': 'André Duarch — I am the missing piece on your team',
  'meta.description':
    'Portfolio of André Duarch, full-stack developer: web and mobile products, dataviz and maintained open source. I am the piece that connects the others.',
  'a11y.skipToContent': 'Skip to content',
  'nav.home': 'Home',
  'nav.projects': 'Projects',
  'nav.howIWork': 'How I work',
  'nav.journey': 'Journey',
  'nav.contact': 'Contact',
  'nav.language': 'Language',
  'nav.menu': 'Menu',
  'hero.eyebrow': 'André Duarch · full-stack developer · Brasília, Brazil',
  'hero.title': 'I am the missing piece on your team',
  'hero.lead':
    'I am not just another piece. I am the piece that connects the others — 26 years in banking and a career that turned into code: published products, data that proves and maintained open source.',
  'hero.cta.projects': 'See projects',
  'hero.cta.resume': 'Resume',
  'hero.cta.hire': 'I have a project',
  'hero.puzzle.caption':
    'Playable 2D board — the 3D scene with extruded pieces arrives in the next phase.',
  'hero.puzzle.assemble': 'Assemble',
  'hero.puzzle.reset': 'Reset',
  'hero.puzzle.progress': 'pieces fitted',
  'hero.puzzle.complete':
    'Board complete. The last piece is the one that connects the others.',
  'hero.puzzle.pieceLabel': 'Piece',
  'hero.puzzle.fit': 'fit',
  'hero.puzzle.unfit': 'release',
  'hero.puzzle.missingPiece': 'the missing piece',
  'section.puzzle.hint':
    'A piece is missing in this section. Drag the loose piece into the hole — or tap it.',
  'section.puzzle.fit': 'Fit this section’s piece',
  'section.puzzle.fitted': 'Piece fitted. Section complete.',
  'section.puzzle.progress': 'section pieces fitted',
  'section.puzzle.complete':
    'Every piece fitted. The whole puzzle is completed with you on the team.',
  'projects.title': 'Featured projects',
  'projects.lead':
    'Four completed regions of the board: product, data, design system and library engineering. Each case shows the problem, the decisions and results with sources.',
  'projects.readCase': 'Read the case',
  'projects.stubBadge': 'Case in production',
  'how.title': 'How I work',
  'how.lead':
    'For jobs and for freelance projects, the process is the same: understand before building, prototype the risk and deliver with evidence.',
  'how.step1.title': 'Understand',
  'how.step1.text':
    'Problem, context and success criteria before any line of code.',
  'how.step2.title': 'Prototype',
  'how.step2.text':
    'Technical risk becomes a measured prototype — performance and feel tested on a real device.',
  'how.step3.title': 'Build',
  'how.step3.text':
    'Clean, accessible, tested code, with recorded decisions and verifiable numbers.',
  'how.step4.title': 'Deliver and follow through',
  'how.step4.text':
    'Publishing, measuring and iterating. A portfolio is a process: 2027.1, 2027.2, always assembling.',
  'how.types':
    'Project types: web and mobile products, dashboards and dataviz, automation and design systems.',
  'journey.title': 'Journey',
  'journey.lead':
    'The order in which the pieces were found: from banking to full-stack development.',
  'journey.era1.title': 'Banking',
  'journey.era1.period': '2000 — 2023',
  'journey.era1.text':
    'A career built inside a major Brazilian bank: commercial and management roles, with the domain knowledge that now becomes software.',
  'journey.era2.title': 'The turn to code',
  'journey.era2.period': '2023 — today',
  'journey.era2.text':
    'Transition to full-stack development (Assessor III UE since December 2023): Angular, Node and AngularJS in real systems.',
  'journey.era3.title': 'Public products',
  'journey.era3.period': '2026',
  'journey.era3.text':
    'Persiga on the app stores, @duarch/bbdv on npm and the Canindé theme on the Marketplace: domain knowledge turned into public artifacts.',
  'journey.era4.title': 'Learning now',
  'journey.era4.period': '2027',
  'journey.era4.text':
    'The piece still missing from the board — exactly as it should be: labeled, not hidden.',
  'contact.title': 'Shall we assemble something together?',
  'contact.lead':
    'Two paths, one board: for jobs, the resume and email; for projects, a conversation about your problem.',
  'contact.jobs.title': 'For jobs',
  'contact.jobs.text': 'Full resume in PT, EN and ES, with journey and stack.',
  'contact.jobs.cta': 'See resume',
  'contact.projects.title': 'For projects',
  'contact.projects.text':
    'Selected product, dataviz and automation projects. I can detail confidential experience in conversation, under NDA when needed.',
  'contact.projects.cta': 'I have a project',
  'contact.availability':
    'Based in Brasília, Brazil.',
  'case.role': 'My role',
  'case.stack': 'Stack',
  'case.results': 'Results',
  'case.metrics': 'Numbers with sources',
  'case.links': 'Links',
  'case.backToProjects': 'Back to projects',
  'case.stubNote':
    'This case is in production: the summary and links are already real; the full narrative arrives in the next portfolio iteration.',
  'case.confidentialBadge': 'Back-of-piece case — confidential work, front reserved',
  'footer.versions': 'Version archive',
  'footer.rights': 'Built piece by piece in Brasília.',
  'footer.source': 'Source code on GitHub',
  'notFound.title': 'This piece does not exist on this board',
  'notFound.lead': 'The page you are looking for was not found.',
  'notFound.cta': 'Back to home',
};

const es: Dictionary = {
  'meta.title': 'André Duarch — Soy la pieza que falta en tu equipo',
  'meta.description':
    'Portafolio de André Duarch, desarrollador full-stack: productos web y móviles, dataviz y open source mantenido. Soy la pieza que conecta a las demás.',
  'a11y.skipToContent': 'Saltar al contenido',
  'nav.home': 'Inicio',
  'nav.projects': 'Proyectos',
  'nav.howIWork': 'Cómo trabajo',
  'nav.journey': 'Trayectoria',
  'nav.contact': 'Contacto',
  'nav.language': 'Idioma',
  'nav.menu': 'Menú',
  'hero.eyebrow': 'André Duarch · desarrollador full-stack · Brasilia, Brasil',
  'hero.title': 'Soy la pieza que falta en tu equipo',
  'hero.lead':
    'No soy una pieza más. Soy la pieza que conecta a las demás — 26 años en el sector bancario y una trayectoria que se convirtió en código: productos publicados, datos que prueban y open source mantenido.',
  'hero.cta.projects': 'Ver proyectos',
  'hero.cta.resume': 'Currículo',
  'hero.cta.hire': 'Tengo un proyecto',
  'hero.puzzle.caption':
    'Tablero jugable en 2D — la escena 3D con piezas extruidas llega en la próxima fase.',
  'hero.puzzle.assemble': 'Armar',
  'hero.puzzle.reset': 'Desarmar',
  'hero.puzzle.progress': 'piezas encajadas',
  'hero.puzzle.complete':
    'Tablero completo. La última pieza es la que conecta a las demás.',
  'hero.puzzle.pieceLabel': 'Pieza',
  'hero.puzzle.fit': 'encajar',
  'hero.puzzle.unfit': 'soltar',
  'hero.puzzle.missingPiece': 'la pieza que faltaba',
  'section.puzzle.hint':
    'Falta una pieza en esta sección. Arrastra la pieza suelta hasta el hueco — o tócala.',
  'section.puzzle.fit': 'Encajar la pieza de esta sección',
  'section.puzzle.fitted': 'Pieza encajada. Sección completa.',
  'section.puzzle.progress': 'piezas de las secciones encajadas',
  'section.puzzle.complete':
    'Todas las piezas encajadas. El rompecabezas entero se completa contigo en el equipo.',
  'projects.title': 'Proyectos destacados',
  'projects.lead':
    'Cuatro regiones completadas del tablero: producto, datos, design system e ingeniería de biblioteca. Cada caso muestra el problema, las decisiones y resultados con fuente.',
  'projects.readCase': 'Leer el caso',
  'projects.stubBadge': 'Caso en producción',
  'how.title': 'Cómo trabajo',
  'how.lead':
    'Para empleos y para proyectos freelance, el proceso es el mismo: entender antes de construir, prototipar el riesgo y entregar con evidencia.',
  'how.step1.title': 'Entender',
  'how.step1.text':
    'Problema, contexto y criterio de éxito antes de cualquier línea de código.',
  'how.step2.title': 'Prototipar',
  'how.step2.text':
    'El riesgo técnico se convierte en prototipo medido — rendimiento y sensación probados en el dispositivo real.',
  'how.step3.title': 'Construir',
  'how.step3.text':
    'Código limpio, accesible y probado, con decisiones registradas y números verificables.',
  'how.step4.title': 'Entregar y acompañar',
  'how.step4.text':
    'Publicación, medición e iteración. Un portafolio es un proceso: 2027.1, 2027.2, siempre armando.',
  'how.types':
    'Tipos de proyecto: producto web y móvil, dashboards y dataviz, automatización y design systems.',
  'journey.title': 'Trayectoria',
  'journey.lead':
    'El orden en que se encontraron las piezas: del sector bancario al desarrollo full-stack.',
  'journey.era1.title': 'Sector bancario',
  'journey.era1.period': '2000 — 2023',
  'journey.era1.text':
    'Carrera construida dentro de un gran banco brasileño: área comercial y gestión, con el dominio de negocio que hoy se convierte en software.',
  'journey.era2.title': 'El giro al código',
  'journey.era2.period': '2023 — hoy',
  'journey.era2.text':
    'Transición al desarrollo full-stack (Assessor III UE desde diciembre de 2023): Angular, Node y AngularJS en sistemas reales.',
  'journey.era3.title': 'Productos públicos',
  'journey.era3.period': '2026',
  'journey.era3.text':
    'Persiga en las tiendas, @duarch/bbdv en npm y el tema Canindé en el Marketplace: el dominio se convirtió en artefacto público.',
  'journey.era4.title': 'Aprendiendo ahora',
  'journey.era4.period': '2027',
  'journey.era4.text':
    'La pieza que aún falta en el tablero — exactamente como debe estar: etiquetada, no escondida.',
  'contact.title': '¿Armamos algo juntos?',
  'contact.lead':
    'Dos caminos, un tablero: para empleos, el currículo y el correo; para proyectos, una conversación sobre tu problema.',
  'contact.jobs.title': 'Para empleos',
  'contact.jobs.text': 'Currículo completo en PT, EN y ES, con trayectoria y stack.',
  'contact.jobs.cta': 'Ver currículo',
  'contact.projects.title': 'Para proyectos',
  'contact.projects.text':
    'Proyectos seleccionados de producto, dataviz y automatización. Puedo detallar experiencia confidencial en conversación, bajo NDA cuando sea necesario.',
  'contact.projects.cta': 'Tengo un proyecto',
  'contact.availability':
    'Base en Brasilia, Brasil.',
  'case.role': 'Mi papel',
  'case.stack': 'Stack',
  'case.results': 'Resultados',
  'case.metrics': 'Números con fuente',
  'case.links': 'Enlaces',
  'case.backToProjects': 'Volver a proyectos',
  'case.stubNote':
    'Este caso está en producción: el resumen y los enlaces ya son reales; la narrativa completa llega en la próxima iteración del portafolio.',
  'case.confidentialBadge': 'Pieza de verso — trabajo confidencial, frente reservada',
  'footer.versions': 'Archivo de versiones',
  'footer.rights': 'Hecho pieza a pieza en Brasilia.',
  'footer.source': 'Código fuente en GitHub',
  'notFound.title': 'Esta pieza no existe en este tablero',
  'notFound.lead': 'La página que buscas no fue encontrada.',
  'notFound.cta': 'Volver al inicio',
};

export const ui: Record<Locale, Dictionary> = { pt, en, es };
