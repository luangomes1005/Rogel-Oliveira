/**
 * Clínica Rogel Oliveira — script.js
 * Vanilla JS ES6+ | Zero dependências externas
 *
 * Funcionalidades:
 * 1. IntersectionObserver — reveal animado (fade-in up) via scroll
 * 2. Navbar — estado scrollado e menu mobile
 * 3. Footer — ano dinâmico
 * 4. Carrossel — pausa ao hover (CSS-driven, mas evento aqui para fallback)
 * 5. Smooth scroll polyfill leve
 */

/* ================================================================
   1. UTILITÁRIO: DOMContentLoaded guard
================================================================ */
document.addEventListener('DOMContentLoaded', () => {

  /* --------------------------------------------------------------
     2. INTERSECTION OBSERVER — Reveal on Scroll
     Estratégia: observamos todos os elementos `.reveal-up`.
     Quando entram no viewport (threshold 0.12), adicionamos
     `.is-visible` que dispara a transição CSS definida no style.css.
     O stagger (delay escalonado) é calculado pela posição do elemento
     dentro do seu pai — isso cria o efeito de "onda" sequencial.
  -------------------------------------------------------------- */
  const revealEls = document.querySelectorAll('.reveal-up');

  if (revealEls.length === 0) return;

  /**
   * Calcula o delay de stagger baseado na posição do elemento
   * entre seus irmãos com a mesma classe `.reveal-up`.
   * Cada filho consecutivo recebe +100ms de delay.
   *
   * @param {Element} el — Elemento a calcular
   * @returns {number} delay em ms
   */
  const getStaggerDelay = (el) => {
    const siblings = el.parentElement
      ? [...el.parentElement.querySelectorAll(':scope > .reveal-up')]
      : [];
    const index = siblings.indexOf(el);
    // Max delay de 400ms para não retardar demasiado elementos distantes
    return Math.min(index * 100, 400);
  };

  // Aplica o delay como CSS custom property antes de observar
  revealEls.forEach((el) => {
    const delay = getStaggerDelay(el);
    el.style.setProperty('--reveal-delay', `${delay}ms`);
  });

  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          // Desconecta após revelar — sem overhead de observação contínua
          revealObserver.unobserve(entry.target);
        }
      });
    },
    {
      /*
        rootMargin: inicia a animação 40px antes do elemento
        entrar no viewport, suavizando a percepção visual.
        threshold: 12% do elemento visível para disparar.
      */
      rootMargin: '0px 0px -40px 0px',
      threshold: 0.12,
    }
  );

  revealEls.forEach((el) => revealObserver.observe(el));


  /* --------------------------------------------------------------
     3. NAVBAR — Estado scrollado + Menu mobile
  -------------------------------------------------------------- */
  const nav = document.querySelector('.nav');
  const hamburger = document.querySelector('.nav__hamburger');
  const mobileMenu = document.querySelector('.nav__mobile');

  // Adiciona classe `is-scrolled` ao nav quando usuário desce 80px
  if (nav) {
    const scrollThreshold = 80;

    const onScroll = () => {
      const scrolled = window.scrollY > scrollThreshold;
      nav.classList.toggle('is-scrolled', scrolled);
    };

    // Passive: não bloqueia a thread de scroll
    window.addEventListener('scroll', onScroll, { passive: true });

    // Executa na carga para caso a página já esteja scrollada
    onScroll();
  }

  // Toggle do menu mobile
  if (hamburger && mobileMenu) {
    hamburger.addEventListener('click', () => {
      const isOpen = mobileMenu.classList.toggle('is-open');
      hamburger.setAttribute('aria-expanded', String(isOpen));

      // Previne scroll do body quando menu está aberto
      document.body.style.overflow = isOpen ? 'hidden' : '';
    });

    // Fecha ao clicar em um link interno
    mobileMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        mobileMenu.classList.remove('is-open');
        hamburger.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      });
    });

    // Fecha ao pressionar Escape (acessibilidade)
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mobileMenu.classList.contains('is-open')) {
        mobileMenu.classList.remove('is-open');
        hamburger.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
        hamburger.focus(); // Retorna foco ao botão
      }
    });
  }


  /* --------------------------------------------------------------
     4. FOOTER — Ano dinâmico
     Evita que o copyright fique desatualizado.
  -------------------------------------------------------------- */
  const yearEl = document.getElementById('footer-year');
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }


  /* --------------------------------------------------------------
     5. SMOOTH SCROLL — Links âncora internos
     O CSS `scroll-behavior: smooth` cobre a maioria dos casos,
     mas este handler garante suporte e controle de offset
     para compensar a altura do nav fixo.
  -------------------------------------------------------------- */
  const NAV_HEIGHT = 76; // altura em px do nav fixo

  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const targetId = anchor.getAttribute('href');

      // Ignora links de apenas "#" (sem target)
      if (targetId === '#') return;

      const target = document.querySelector(targetId);
      if (!target) return;

      e.preventDefault();

      const targetTop = target.getBoundingClientRect().top + window.scrollY;
      const offsetTop = targetTop - NAV_HEIGHT - 16; // 16px de respiro

      window.scrollTo({
        top: offsetTop,
        behavior: 'smooth',
      });
    });
  });


  /* --------------------------------------------------------------
     6. CAROUSEL — Pausa/retoma via JavaScript (fallback robusto)
     A pausa principal é feita em CSS (:hover), mas aqui garantimos
     comportamento correto para touch devices e focus via teclado.
  -------------------------------------------------------------- */
  const carouselTrack = document.querySelector('.carousel__track');
  const carousel = document.querySelector('.carousel');

  if (carousel && carouselTrack) {

    // Touch devices: pausa durante o toque
    carousel.addEventListener('touchstart', () => {
      carouselTrack.style.animationPlayState = 'paused';
    }, { passive: true });

    carousel.addEventListener('touchend', () => {
      carouselTrack.style.animationPlayState = 'running';
    }, { passive: true });

    // Acessibilidade: foco via teclado pausa o carrossel
    carousel.addEventListener('focusin', () => {
      carouselTrack.style.animationPlayState = 'paused';
    });

    carousel.addEventListener('focusout', () => {
      carouselTrack.style.animationPlayState = 'running';
    });

    /*
      Respeita `prefers-reduced-motion`:
      Se o usuário prefere menos movimento, paramos permanentemente
      a animação do carrossel via JS também (redundância de segurança).
    */
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    );

    if (prefersReducedMotion.matches) {
      carouselTrack.style.animationPlayState = 'paused';
    }

    // Ouve mudanças em tempo real (usuário muda nas configs do sistema)
    prefersReducedMotion.addEventListener('change', (e) => {
      carouselTrack.style.animationPlayState = e.matches ? 'paused' : 'running';
    });
  }


  /* --------------------------------------------------------------
     7. LOGO FALLBACK — Oculta texto se a imagem da logo carregar
  -------------------------------------------------------------- */
  const logoImg = document.querySelector('.nav__logo-img');
  const logoText = document.querySelector('.nav__logo-text');

  if (logoImg && logoText) {
    // Se a imagem carregar com sucesso, oculta o fallback de texto
    const hideFallback = () => {
      logoText.style.display = 'none';
    };

    if (logoImg.complete && logoImg.naturalWidth > 0) {
      hideFallback();
    } else {
      logoImg.addEventListener('load', hideFallback);
      // Se a imagem falhar, mostra apenas o texto
      logoImg.addEventListener('error', () => {
        logoImg.style.display = 'none';
      });
    }
  }


  /* --------------------------------------------------------------
     8. ACTIVE NAV LINK — Destaca link ativo conforme seção visível
     Usa IntersectionObserver para detectar qual seção está na tela.
  -------------------------------------------------------------- */
  const sections = document.querySelectorAll('section[id], footer[id]');
  const navLinks = document.querySelectorAll('.nav__link');

  if (sections.length > 0 && navLinks.length > 0) {
    const activeLinkObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute('id');

            navLinks.forEach((link) => {
              const href = link.getAttribute('href');
              link.classList.toggle('is-active', href === `#${id}`);
            });
          }
        });
      },
      {
        // Considera "ativa" a seção que ocupa 40%+ do viewport
        threshold: 0.4,
        rootMargin: '-76px 0px 0px 0px', // compensa o nav fixo
      }
    );

    sections.forEach((section) => activeLinkObserver.observe(section));
  }

}); // fim DOMContentLoaded


/* ================================================================
   CSS DINÂMICO — Estilo do link ativo no nav
   Injetado via JS para evitar estilos estáticos no CSS principal
   que dependeriam de estado dinâmico.
================================================================ */
const activeNavStyle = document.createElement('style');
activeNavStyle.textContent = `
  .nav__link.is-active {
    color: var(--gold-primary) !important;
  }
`;
document.head.appendChild(activeNavStyle);