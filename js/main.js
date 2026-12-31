/* ==========================================================================
   Cólera Buey — Interacciones, formulario y dirección de movimiento
   Basado en Sistema.json, Especificaciones_24 y contrato endurecido de envío.
   ========================================================================== */

(function () {
  'use strict';

  const CONFIG = window.CB_CONFIG || {};
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const desktopQuery = window.matchMedia('(min-width: 768px)');
  const wideDesktopQuery = window.matchMedia('(min-width: 1200px)');

  const clamp = (val, min, max) => Math.min(max, Math.max(min, val));
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ------------------------------------------------------------------------
     1. ENTRADA ÚNICA DE APERTURA (repeticiones: 1, cero parpadeo)
     ------------------------------------------------------------------------ */
  let heroPlayed = false;

  function initHeroEntrance() {
    const root = document.documentElement;
    const hero = document.getElementById('inicio');
    if (!hero || heroPlayed) {
      root.classList.remove('hero-preload');
      return;
    }

    const startsAtTop =
      window.scrollY < 100 && (!window.location.hash || window.location.hash === '#inicio');
    if (motionQuery.matches || !startsAtTop) {
      heroPlayed = true;
      root.classList.remove('hero-preload');
      return;
    }

    heroPlayed = true;
    hero.classList.add('hero-anim-ready');
    root.classList.remove('hero-preload');

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        hero.classList.add('hero-anim-play');
      });
    });

    window.setTimeout(() => {
      hero.classList.remove('hero-anim-ready', 'hero-anim-play');
    }, 1350);
  }

  const SECTION_ORDER = [
    'inicio',
    'estudio',
    'kiosco',
    'servicios',
    'metodo',
    'globo',
    'principios',
    'contacto',
    'pie'
  ];

  // Devuelve la posición Y real en flujo del documento de cualquier sección,
  // independientemente de si está fija con position: sticky.
  function getSectionDocumentTop(target) {
    if (!target) return 0;
    const targetId = target.id === 'contenido' ? 'estudio' : target.id;
    const idx = SECTION_ORDER.indexOf(targetId);
    if (idx <= 0) return 0;

    let top = 0;
    for (let i = 0; i < idx; i += 1) {
      const sec = document.getElementById(SECTION_ORDER[i]);
      if (!sec) continue;
      const cs = window.getComputedStyle(sec);
      const mb = parseFloat(cs.marginBottom) || 0;
      const mt = parseFloat(cs.marginTop) || 0;
      top += sec.getBoundingClientRect().height + mt + mb;
    }
    return Math.max(0, Math.round(top));
  }

  /* ------------------------------------------------------------------------
     2. MENÚ MÓVIL ACCESIBLE (con inert en fondo) Y ANCLAS EXACTAS
     ------------------------------------------------------------------------ */
  function initNavigation() {
    const heroSection = document.getElementById('inicio');
    const btnAbrir = document.getElementById('menu-abrir');
    const btnCerrar = document.getElementById('menu-cerrar');
    const panel = document.getElementById('menu-movil');
    const backgroundNodes = [
      document.querySelector('.cabecera'),
      document.querySelector('.apertura-contenido'),
      ...SECTION_ORDER.slice(1).map((id) => document.getElementById(id))
    ].filter(Boolean);

    let isOpen = false;
    let lastFocused = null;

    function setBackgroundInert(inert) {
      backgroundNodes.forEach((el) => {
        el.inert = inert;
      });
    }

    function getFocusable(container) {
      return Array.from(
        container.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')
      );
    }

    function openMenu() {
      if (!panel || isOpen) return;
      isOpen = true;
      lastFocused = document.activeElement;
      panel.hidden = false;
      if (heroSection) heroSection.classList.add('has-menu-open');
      btnAbrir.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
      setBackgroundInert(true);

      requestAnimationFrame(() => {
        panel.classList.add('is-open');
        if (btnCerrar) btnCerrar.focus();
      });
    }

    function closeMenu(restoreFocus) {
      if (!panel || !isOpen) return;
      isOpen = false;
      panel.classList.remove('is-open');
      btnAbrir.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
      setBackgroundInert(false);

      const finish = () => {
        if (!isOpen) {
          panel.hidden = true;
          if (heroSection) heroSection.classList.remove('has-menu-open');
        }
        if (restoreFocus && btnAbrir && typeof btnAbrir.focus === 'function') {
          btnAbrir.focus();
        } else if (restoreFocus && lastFocused && typeof lastFocused.focus === 'function') {
          lastFocused.focus();
        }
      };

      if (motionQuery.matches) {
        finish();
      } else {
        window.setTimeout(finish, 260);
      }
    }

    if (btnAbrir && panel) {
      btnAbrir.addEventListener('click', openMenu);
    }
    if (btnCerrar) {
      btnCerrar.addEventListener('click', () => closeMenu(true));
    }

    if (panel) {
      document.addEventListener('keydown', (event) => {
        if (!isOpen) return;
        if (event.key === 'Escape') {
          event.preventDefault();
          closeMenu(true);
          return;
        }
        if (event.key === 'Tab') {
          const items = getFocusable(panel);
          if (!items.length) return;
          const first = items[0];
          const last = items[items.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        }
      });

      panel.querySelectorAll('[data-menu-enlace], [data-menu-cerrar]').forEach((link) => {
        link.addEventListener('click', () => {
          closeMenu(false);
        });
      });

      desktopQuery.addEventListener('change', (ev) => {
        if (ev.matches && isOpen) {
          closeMenu(false);
        }
      });
    }

    // Navegación exacta a anclas internas (compatible con secciones sticky)
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener('click', (event) => {
        const href = anchor.getAttribute('href');
        if (!href || href.length < 2) return;
        const resolvedSelector = href === '#contenido' ? '#estudio' : href;
        const target = document.querySelector(resolvedSelector);
        if (!target) return;

        event.preventDefault();

        if (resolvedSelector === '#inicio') {
          heroPlayed = true;
        }

        const targetY = getSectionDocumentTop(target);
        window.scrollTo({
          top: targetY,
          behavior: motionQuery.matches ? 'auto' : 'smooth'
        });

        if (href !== '#contenido' && window.history && typeof window.history.pushState === 'function') {
          window.history.pushState(null, '', href);
        }

        const heading = target.querySelector('h1, h2[tabindex="-1"]');
        if (heading) {
          window.setTimeout(() => {
            heading.focus({ preventScroll: true });
          }, motionQuery.matches ? 20 : 420);
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     2B. TELONES DE COLOR + PAUSA FINAL + ASCENSO CONTINUO AMORTIGUADO
         - 1° El fondo de la nueva sección tapa la sección previa tras una pausa
           natural de 1–2 scrolls al final de cada pantalla.
         - 2° El texto o la imagen suben de forma progresiva y aterciopelada
           vinculada al scroll con amortiguación exponencial (sin cortes secos).
     ------------------------------------------------------------------------ */
  function initSectionTransitions() {
    const root = document.documentElement;
    const stickyIds = ['inicio', 'estudio', 'kiosco', 'servicios', 'metodo', 'principios', 'contacto'];
    const stickySections = stickyIds.map((id) => document.getElementById(id)).filter(Boolean);

    const smoothstep = (e0, e1, x) => {
      const t = clamp((x - e0) / (e1 - e0), 0, 1);
      return t * t * (3 - 2 * t);
    };
    const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);

    const revealItems = Array.from(
      document.querySelectorAll('[data-seccion-revelar], [data-imagen-revelar]')
    ).map((el) => {
      const section = el.closest('section, footer');
      const kind = el.classList.contains('kiosco-figura')
        ? 'kiosco'
        : el.classList.contains('globo-figura')
          ? 'globo'
          : 'texto';
      return {
        el,
        section,
        kind,
        cur: 0,
        target: 0,
        last: -1,
        settled: false
      };
    });

    let stickyResizeObserver = null;
    let rafId = null;
    let lastTs = 0;

    function updateStickyOffsets() {
      const vh = window.innerHeight || 800;
      stickySections.forEach((sec) => {
        const h = sec.offsetHeight;
        const offset = Math.min(0, Math.round(vh - h));
        sec.style.setProperty('--sec-sticky-top', `${offset}px`);
      });
    }

    function paintItem(item, p) {
      const x = clamp(p, 0, 1);
      if (item.kind === 'kiosco') {
        // Transición fotográfica orgánica y precisa: ventana limpia a pleno color
        // (sin barra negra ni velado oscuro) con asentamiento suave de escala y paralaje
        const eased = easeOutCubic(x);
        const ty = lerp(-64, 0, eased);
        const sc = lerp(1.11, 1, eased);
        item.el.style.setProperty('--img-y', `${ty.toFixed(2)}px`);
        item.el.style.setProperty('--img-scale', sc.toFixed(4));
        item.el.classList.toggle('is-revealed', x > 0.85);
        return;
      }

      if (item.kind === 'globo') {
        // Blanco puro tapa primero al azul, luego la figura del globo asciende y asienta con calma
        const eased = easeOutCubic(x);
        const op = smoothstep(0.0, 0.65, x);
        const ty = lerp(48, 0, eased);
        const sc = lerp(0.955, 1, eased);
        item.el.style.setProperty('--img-op', op.toFixed(3));
        item.el.style.setProperty('--img-y', `${ty.toFixed(2)}px`);
        item.el.style.setProperty('--img-scale', sc.toFixed(4));
        item.el.classList.toggle('is-revealed', x > 0.85);
        return;
      }

      // Bloques de texto: el color tapa primero (~32 %), luego el texto sube fluido y sereno
      const eased = easeOutCubic(x);
      const op = smoothstep(0.0, 0.62, x);
      const ty = lerp(52, 0, eased);
      item.el.style.setProperty('--rev-op', op.toFixed(3));
      item.el.style.setProperty('--rev-y', `${ty.toFixed(2)}px`);
      item.el.classList.toggle('is-revealed', x > 0.85);
    }

    function computeTargets() {
      const vh = window.innerHeight || 800;

      revealItems.forEach((item) => {
        if (!item.section) return;
        const rect = item.section.getBoundingClientRect();
        // cover = 0 al entrar por abajo, 1 al llegar al borde superior de la pantalla
        const cover = clamp(1 - rect.top / vh, 0, 1);

        if (rect.top <= 4) {
          item.settled = true;
          item.target = 1;
          return;
        }

        if (rect.top >= vh - 8) {
          item.settled = false;
          item.target = 0;
          return;
        }

        // Si el usuario viene subiendo desde una sección inferior ya leída, mantener visible
        if (item.settled) {
          item.target = 1;
          return;
        }

        if (item.kind === 'kiosco') {
          // Desde el primer píxel que sube la foto: asentamiento fotográfico continuo 0..96 %
          item.target = smoothstep(0.0, 0.96, cover);
        } else if (item.kind === 'globo') {
          // 0..26 % blanco cubre al azul -> 26..94 % ascenso sereno de la figura
          item.target = smoothstep(0.26, 0.94, cover);
        } else {
          // 0..32 % color cubre la sección anterior -> 32..94 % ascenso continuo del texto
          item.target = smoothstep(0.32, 0.94, cover);
        }
      });
    }

    function tickReveals(now) {
      if (motionQuery.matches) {
        rafId = null;
        return;
      }

      const dt = lastTs ? Math.min(0.05, (now - lastTs) / 1000) : 0.016;
      lastTs = now;
      const factor = 1 - Math.exp(-7.2 * dt);
      let moving = false;

      revealItems.forEach((item) => {
        const diff = item.target - item.cur;
        if (Math.abs(diff) < 0.001) {
          item.cur = item.target;
        } else {
          item.cur += diff * factor;
          moving = true;
        }
        if (Math.abs(item.cur - item.last) > 0.0005) {
          paintItem(item, item.cur);
          item.last = item.cur;
        }
      });

      if (moving) {
        rafId = requestAnimationFrame(tickReveals);
      } else {
        rafId = null;
        lastTs = 0;
      }
    }

    function scheduleReveals(snap) {
      if (motionQuery.matches) return;
      computeTargets();

      if (snap) {
        revealItems.forEach((item) => {
          item.cur = item.target;
          paintItem(item, item.cur);
          item.last = item.cur;
        });
        return;
      }

      if (!rafId) {
        lastTs = 0;
        rafId = requestAnimationFrame(tickReveals);
      }
    }

    function applyTransitionMode() {
      const reduced = motionQuery.matches;
      root.classList.toggle('transiciones-activas', !reduced);

      if (reduced) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        revealItems.forEach((item) => {
          item.settled = true;
          item.cur = 1;
          item.target = 1;
          item.last = 1;
          paintItem(item, 1);
        });
        stickySections.forEach((sec) => sec.style.removeProperty('--sec-sticky-top'));
        if (stickyResizeObserver) {
          stickyResizeObserver.disconnect();
          stickyResizeObserver = null;
        }
        return;
      }

      updateStickyOffsets();
      scheduleReveals(true);

      if (!stickyResizeObserver && typeof ResizeObserver === 'function') {
        stickyResizeObserver = new ResizeObserver(() => {
          updateStickyOffsets();
        });
        stickySections.forEach((sec) => stickyResizeObserver.observe(sec));
      }
    }

    window.addEventListener('scroll', () => scheduleReveals(false), { passive: true });
    window.addEventListener(
      'resize',
      () => {
        if (!motionQuery.matches) {
          updateStickyOffsets();
          scheduleReveals(true);
        }
      },
      { passive: true }
    );
    motionQuery.addEventListener('change', applyTransitionMode);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!motionQuery.matches) {
          updateStickyOffsets();
          scheduleReveals(true);
        }
      });
    }

    applyTransitionMode();

    // Si la página se abre directo con #hash, ir a la posición exacta del flujo
    if (window.location.hash && window.location.hash.length > 1) {
      const initialTarget = document.querySelector(
        window.location.hash === '#contenido' ? '#estudio' : window.location.hash
      );
      if (initialTarget) {
        requestAnimationFrame(() => {
          window.scrollTo({ top: getSectionDocumentTop(initialTarget), behavior: 'auto' });
          scheduleReveals(true);
        });
      }
    }
  }

  /* ------------------------------------------------------------------------
     3. ACORDEÓN DE SERVICIOS (5 filas cerradas, apertura exclusiva + inert)
     ------------------------------------------------------------------------ */
  function initAccordion() {
    const container = document.querySelector('[data-acordeon]');
    if (!container) return;

    const filas = Array.from(container.querySelectorAll('.servicio-fila'));

    function setRowState(fila, open) {
      const btn = fila.querySelector('.servicio-boton');
      const panel = fila.querySelector('.servicio-panel');
      if (!btn || !panel) return;
      btn.setAttribute('aria-expanded', String(open));
      panel.setAttribute('aria-hidden', String(!open));
      panel.inert = !open;
      fila.classList.toggle('is-open', open);
    }

    filas.forEach((fila) => {
      const btn = fila.querySelector('.servicio-boton');
      if (!btn) return;

      setRowState(fila, false);

      btn.addEventListener('click', () => {
        const expanded = btn.getAttribute('aria-expanded') === 'true';
        const nextState = !expanded;
        const clickedIndex = filas.indexOf(fila);
        let closedAbove = false;

        if (nextState) {
          filas.forEach((otraFila, idx) => {
            if (otraFila !== fila) {
              if (idx < clickedIndex && otraFila.classList.contains('is-open')) {
                closedAbove = true;
              }
              setRowState(otraFila, false);
            }
          });
        }

        setRowState(fila, nextState);

        if (nextState && closedAbove) {
          window.setTimeout(() => {
            const rect = fila.getBoundingClientRect();
            // Solo corregir si cerrar una fila superior desplazó la fila recién abierta
            // por encima del borde superior de la pantalla.
            if (rect.top < 20) {
              const targetY = Math.max(0, window.scrollY + rect.top - 24);
              window.scrollTo({
                top: targetY,
                behavior: motionQuery.matches ? 'auto' : 'smooth'
              });
            }
          }, motionQuery.matches ? 20 : 320);
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     4. ESCENAS NARRATIVAS (SIEMPRE, FUIMOS, GLOBO → PRINCIPIOS Y BRISA FLOR)
        Observadas por IntersectionObserver (cero trabajo fuera de pantalla),
        sombra GPU por transform y oscilador orgánico sin paradas mecánicas.
     ------------------------------------------------------------------------ */
  function initMotionScenes() {
    const tramoSiempre = document.getElementById('tramo-siempre');
    const palabraSiempre = document.getElementById('palabra-siempre');

    const tramoFuimos = document.getElementById('tramo-fuimos');
    const elFui = document.getElementById('fuimos-fui');
    const elMos = document.getElementById('fuimos-mos');
    const elQuienes = document.querySelector('.fuimos-quienes');

    const globoPista = document.getElementById('globo-pista');
    const globoEstatico = document.querySelector('.globo-estatico');
    const globoCapas = document.getElementById('globo-capas');
    const globoRojo = document.getElementById('globo-rojo');
    const globoLadrillo = document.getElementById('globo-ladrillo');
    const globoHiloTrazo = document.getElementById('globo-hilo-trazo');
    const globoSombraElipse = document.getElementById('globo-sombra-elipse');

    const florEscena = document.getElementById('flor-escena');
    const florEstatico = document.querySelector('.flor-estatico');
    const florCapas = document.getElementById('flor-capas');
    const florRecorte = document.getElementById('flor-recorte');

    const smoothstep = (e0, e1, x) => {
      const t = clamp((x - e0) / (e1 - e0), 0, 1);
      return t * t * (3 - 2 * t);
    };
    const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
    const easeInOutCubic = (t) => {
      const x = clamp(t, 0, 1);
      return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    };

    let globoCapasOk = true;
    let florCapasOk = true;
    let siempreInView = false;
    let fuimosInView = false;
    let globoInView = false;
    let florInView = false;
    let sceneObserver = null;
    let cachedGloboWidth = desktopQuery.matches ? 268 : 196;
    let cachedViewportWidth = window.innerWidth || 1440;
    let cachedMosMaxX = desktopQuery.matches ? 72 : 16;
    let cachedFuiMaxLeft = desktopQuery.matches ? 56 : 14;
    let resizeRafId = null;

    function bindLayerFallback(container, onFail) {
      if (!container) return;
      container.querySelectorAll('img').forEach((img) => {
        if (img.complete && img.naturalWidth === 0) {
          onFail();
          return;
        }
        img.addEventListener('error', onFail, { once: true });
      });
    }

    bindLayerFallback(globoCapas, () => {
      if (!globoCapasOk) return;
      globoCapasOk = false;
      applyMotionMode();
    });

    bindLayerFallback(florCapas, () => {
      if (!florCapasOk) return;
      florCapasOk = false;
      applyMotionMode();
    });

    // Estado interpolado con caché del último frame pintado
    const state = {
      siempre: { cur: 0, target: 0, last: -1 },
      fuimos: { cur: 0, target: 0, last: -1 },
      globo: { cur: 0, target: 0, last: -1 }
    };
    let animFrameId = null;
    let lastTime = 0;

    // Constantes físicas del globo en lienzo 1024 x 1536
    const CANVAS_SCALE = 1024 / 268;
    const MAX_LIFT_268 = 92;

    function measureLayoutMetrics() {
      cachedViewportWidth = window.innerWidth || 1440;
      if (globoCapas && !globoCapas.hidden && globoCapas.clientWidth > 0) {
        cachedGloboWidth = globoCapas.clientWidth;
      } else {
        cachedGloboWidth = desktopQuery.matches ? 268 : 196;
      }

      // Medir margen libre real de FUI y MOS. en reposo (evita que el punto de MOS. se corte fuera de pantalla)
      if (elFui && elMos) {
        const prevFx = elFui.style.getPropertyValue('--fui-x');
        const prevFy = elFui.style.getPropertyValue('--fui-y');
        const prevFr = elFui.style.getPropertyValue('--fui-r');
        const prevMx = elMos.style.getPropertyValue('--mos-x');
        const prevMy = elMos.style.getPropertyValue('--mos-y');
        const prevMr = elMos.style.getPropertyValue('--mos-r');

        elFui.style.setProperty('--fui-x', '0px');
        elFui.style.setProperty('--fui-y', '0px');
        elFui.style.setProperty('--fui-r', '0deg');
        elMos.style.setProperty('--mos-x', '0px');
        elMos.style.setProperty('--mos-y', '0px');
        elMos.style.setProperty('--mos-r', '0deg');

        const fRect = elFui.getBoundingClientRect();
        const mRect = elMos.getBoundingClientRect();
        const safeEdge = desktopQuery.matches ? 16 : 8;
        const desiredFui = desktopQuery.matches ? 60 * clamp(cachedViewportWidth / 1440, 0.45, 1) : 14;
        const desiredMos = wideDesktopQuery.matches
          ? 110 * clamp(cachedViewportWidth / 1440, 0.78, 1)
          : desktopQuery.matches
            ? 64 * clamp(cachedViewportWidth / 1440, 0.42, 0.72)
            : 16;

        cachedFuiMaxLeft = clamp(Math.min(desiredFui, Math.max(8, fRect.left - safeEdge)), 6, desiredFui);
        cachedMosMaxX = clamp(
          Math.min(desiredMos, Math.max(8, cachedViewportWidth - safeEdge - mRect.right)),
          6,
          desiredMos
        );

        elFui.style.setProperty('--fui-x', prevFx || '0px');
        elFui.style.setProperty('--fui-y', prevFy || '0px');
        elFui.style.setProperty('--fui-r', prevFr || '0deg');
        elMos.style.setProperty('--mos-x', prevMx || '0px');
        elMos.style.setProperty('--mos-y', prevMy || '0px');
        elMos.style.setProperty('--mos-r', prevMr || '0deg');
      }
    }

    function invalidateRenderedCache() {
      state.siempre.last = -1;
      state.fuimos.last = -1;
      state.globo.last = -1;
    }

    function renderSiempre(p) {
      if (!palabraSiempre) return;
      const isDesk = desktopQuery.matches;
      const delta = isDesk ? 76 * clamp(cachedViewportWidth / 1440, 0.58, 1) : 20;
      const eased = smoothstep(0, 1, p);
      const x = lerp(delta * 0.68, -delta * 0.32, eased);
      palabraSiempre.style.setProperty('--siempre-x', `${x.toFixed(2)}px`);
    }

    function renderFuimos(p) {
      if (!elFui || !elMos) return;
      const isDesk = desktopQuery.matches;
      const isWide = wideDesktopQuery.matches;
      const scaleY = isWide
        ? clamp(cachedViewportWidth / 1440, 0.78, 1)
        : isDesk
          ? clamp(cachedViewportWidth / 1440, 0.45, 0.72)
          : clamp(cachedViewportWidth / 414, 0.78, 1.04);

      // Dos actos orgánicos fieles al storyboard:
      // 1) 0..74 %: quiebre horizontal nítido entre FUI y MOS.
      // 2) 22..88 %: cambio de eje diagonal (FUI sube, MOS. baja) y clavado firme hacia 100 %
      const horiz = easeInOutCubic(smoothstep(0.0, 0.74, p));
      const vert = easeInOutCubic(smoothstep(0.22, 0.88, p));
      const tiltEnv = Math.sin(smoothstep(0.06, 0.88, p) * Math.PI);

      const maxFuiY = isDesk ? -36 : -14;
      const maxMosY = isWide ? 72 : isDesk ? 48 : 20;

      const fx = -cachedFuiMaxLeft * horiz;
      const fy = maxFuiY * vert * scaleY;
      const fr = (isDesk ? -1.35 : -0.85) * tiltEnv;

      const mx = cachedMosMaxX * horiz;
      const my = maxMosY * vert * scaleY;
      const mr = (isDesk ? 1.55 : 0.95) * tiltEnv;

      elFui.style.setProperty('--fui-x', `${fx.toFixed(2)}px`);
      elFui.style.setProperty('--fui-y', `${fy.toFixed(2)}px`);
      elFui.style.setProperty('--fui-r', `${fr.toFixed(3)}deg`);

      elMos.style.setProperty('--mos-x', `${mx.toFixed(2)}px`);
      elMos.style.setProperty('--mos-y', `${my.toFixed(2)}px`);
      elMos.style.setProperty('--mos-r', `${mr.toFixed(3)}deg`);

      if (elQuienes) {
        const qEase = easeOutCubic(smoothstep(0.08, 0.65, p));
        const qy = lerp(isDesk ? 12 : 6, 0, qEase);
        const qOp = lerp(0.76, 1, qEase);
        elQuienes.style.setProperty('--quienes-y', `${qy.toFixed(2)}px`);
        elQuienes.style.setProperty('--quienes-op', qOp.toFixed(3));
      }
    }

    function renderGloboAt(progress01, timeSec) {
      if (!globoCapas || !globoRojo || !globoLadrillo || !globoHiloTrazo || !globoSombraElipse) return;

      const p = clamp(progress01, 0, 1);
      const t = timeSec || 0;
      const displayScale = cachedGloboWidth / 268;

      // 1) 0..0.28: respiración en helio + tirón que endereza el hilo mientras el ladrillo resiste quieto
      const pullProgress = easeInOutCubic(smoothstep(0.04, 0.28, p));
      const slack = 1 - pullProgress;

      // 2) 0.28..0.52: resistencia y giro sobre el apoyo izquierdo (-7.2°);
      //    0.52..0.76: nivelación aérea con leve amortiguación orgánica
      const tiltUp = easeInOutCubic(smoothstep(0.28, 0.50, p));
      const tiltLevel = easeInOutCubic(smoothstep(0.50, 0.76, p));
      const settleSwing = Math.sin(smoothstep(0.56, 0.84, p) * Math.PI) * 0.9 * tiltLevel;
      const baseAngleDeg = -7.2 * tiltUp * (1 - tiltLevel) + settleSwing;

      // 3) 0.50..0.78: despegue limpio hasta suspensión central;
      //    0.78..1.00: levitación serena bien encuadrada sobre blanco puro mientras Principios sube encima
      const liftPhase = easeInOutCubic(smoothstep(0.50, 0.78, p));
      const exitLiftPhase = easeInOutCubic(smoothstep(0.78, 1.0, p));
      const extraLift268 = (desktopQuery.matches ? 18 : 12) * exitLiftPhase;

      // 4) Flotación viva en helio (amortiguada durante el tirón, serena al suspenderse)
      const suspendFloat = smoothstep(0.68, 0.88, p);
      const airBobY = Math.sin(t * 1.45) * 4.0 * suspendFloat;
      const airSwayDeg = Math.sin(t * 0.95 + 0.6) * 0.65 * suspendFloat;

      const idleBobX = Math.sin(t * 1.35) * 4.0 * slack;
      const idleBobY = Math.cos(t * 1.85) * 3.4 * slack;
      const idleTiltDeg = Math.sin(t * 1.35 - 0.5) * 1.5 * slack;

      const angleDeg = baseAngleDeg + airSwayDeg;
      const lift268 = MAX_LIFT_268 * liftPhase + extraLift268 - airBobY;
      const liftDisplayPx = -lift268 * displayScale;
      const liftCanvasUnits = -lift268 * CANVAS_SCALE;

      const rad = (angleDeg * Math.PI) / 180;
      const cosR = Math.cos(rad);
      const sinR = Math.sin(rad);
      const dxTie = 502 - 187;
      const dyTie = 946 - 1486;
      const rotTieX = 187 + dxTie * cosR - dyTie * sinR;
      const rotTieY = 1486 + dxTie * sinR + dyTie * cosR;

      const tieX = rotTieX;
      const tieY = rotTieY + liftCanvasUnits;

      // Tracción vertical real: el globo tira desde el eje central en lugar de correrse 1:1 hacia el costado
      const tautLength = 216;
      const pullAxisX = lerp(502, rotTieX, 0.28);
      const knotX = pullAxisX + idleBobX * CANVAS_SCALE;
      const knotY = tieY - tautLength + slack * 110 + idleBobY * CANVAS_SCALE;

      const balloonShiftX = ((knotX - 502) / CANVAS_SCALE) * displayScale;
      const balloonShiftY = ((knotY - 730) / CANVAS_SCALE) * displayScale;
      const balloonTiltDeg = idleTiltDeg + airSwayDeg * 0.85 - (rotTieX - pullAxisX) * 0.03;

      globoLadrillo.style.transform = `translate3d(0, ${liftDisplayPx.toFixed(2)}px, 0) rotate(${angleDeg.toFixed(2)}deg)`;
      globoRojo.style.transform = `translate3d(${balloonShiftX.toFixed(2)}px, ${balloonShiftY.toFixed(2)}px, 0) rotate(${balloonTiltDeg.toFixed(2)}deg)`;

      // Hilo en curva S orgánica que se tensa hasta quedar recto a plomo sobre fondo blanco puro
      const bulge = slack * 150;
      const wave = Math.sin(t * 1.35 + 0.4) * 16 * slack;
      const c1x = lerp(knotX, tieX, 0.33) + bulge * 0.88 + wave;
      const c1y = lerp(knotY, tieY, 0.33) + slack * 16;
      const c2x = lerp(knotX, tieX, 0.68) + bulge * 0.46 - wave * 0.5;
      const c2y = lerp(knotY, tieY, 0.68) - slack * 10;
      globoHiloTrazo.setAttribute(
        'd',
        `M${knotX.toFixed(1)} ${knotY.toFixed(1)} C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${tieX.toFixed(1)} ${tieY.toFixed(1)}`
      );

      // Sombra GPU por transform + opacity
      const shadowTiltFactor = tiltUp * (1 - liftPhase);
      const shadowDx = lerp(0, -145, shadowTiltFactor);
      const shadowScaleX = lerp(1, 0.634, shadowTiltFactor) * lerp(1, 0.38, liftPhase);
      const shadowScaleY = lerp(1, 0.7, shadowTiltFactor) * lerp(1, 0.48, liftPhase);
      const shadowOpacity = lerp(0.96, 0.72, shadowTiltFactor) * Math.pow(1 - liftPhase, 1.8);

      globoSombraElipse.style.transform = `translate3d(${shadowDx.toFixed(1)}px, 0, 0) scale(${shadowScaleX.toFixed(3)}, ${shadowScaleY.toFixed(3)})`;
      globoSombraElipse.style.opacity = shadowOpacity.toFixed(3);
    }

    function renderFlorBreeze(timeSec) {
      if (!florRecorte || !florCapas || florCapas.hidden) return;
      // Tres senoides de períodos no múltiplos: brisa orgánica viva e irrepetible sin paradas
      const t = timeSec || 0;
      const angleDeg =
        2.4 +
        3.8 * Math.sin(t * 1.15) +
        2.0 * Math.sin(t * 1.93 + 1.1) +
        1.1 * Math.sin(t * 3.05 + 2.4);
      florRecorte.style.transform = `rotate(${angleDeg.toFixed(3)}deg)`;
    }

    function renderDirtyScenes(timeSec, forceGloboBreath, forceFlorBreeze) {
      if (Math.abs(state.siempre.cur - state.siempre.last) > 0.0001) {
        renderSiempre(state.siempre.cur);
        state.siempre.last = state.siempre.cur;
      }
      if (Math.abs(state.fuimos.cur - state.fuimos.last) > 0.0001) {
        renderFuimos(state.fuimos.cur);
        state.fuimos.last = state.fuimos.cur;
      }
      if (
        globoCapas &&
        !globoCapas.hidden &&
        (forceGloboBreath || Math.abs(state.globo.cur - state.globo.last) > 0.0001)
      ) {
        renderGloboAt(state.globo.cur, timeSec);
        state.globo.last = state.globo.cur;
      }
      if (forceFlorBreeze) {
        renderFlorBreeze(timeSec);
      }
    }

    function computeScrollTargets(forceAll) {
      const vh = window.innerHeight || 800;

      if (tramoSiempre && (forceAll || siempreInView)) {
        const rect = tramoSiempre.getBoundingClientRect();
        state.siempre.target = clamp((vh * 0.96 - rect.top) / (vh * 0.8), 0, 1);
      }

      if (tramoFuimos && (forceAll || fuimosInView)) {
        const rect = tramoFuimos.getBoundingClientRect();
        const span = Math.max(1, vh * 0.82 + rect.height * 0.22);
        state.fuimos.target = clamp((vh * 0.88 - rect.top) / span, 0, 1);
      }

      if (globoPista && globoCapas && !globoCapas.hidden && (forceAll || globoInView)) {
        const rect = globoPista.getBoundingClientRect();
        // Restar 2 * vh (sticky visible + solapamiento de Principios) y dejar ~18 % final de pausa calma en levitación
        const liftRange = Math.max(1, rect.height - vh * 2);
        const startTop = 0;
        const endTop = -(liftRange * 0.82);
        state.globo.target = clamp((startTop - rect.top) / Math.max(1, startTop - endTop), 0, 1);
      }
    }

    function tickMotion(now) {
      if (motionQuery.matches) {
        animFrameId = null;
        return;
      }

      const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0.016;
      lastTime = now;

      const kDesktop = 8.8;
      const kGlobo = desktopQuery.matches ? 9.2 : 14;
      let stillMoving = false;

      ['siempre', 'fuimos', 'globo'].forEach((key) => {
        const item = state[key];
        const k = key === 'globo' ? kGlobo : kDesktop;
        const factor = 1 - Math.exp(-k * dt);
        const diff = item.target - item.cur;
        if (Math.abs(diff) < 0.0005) {
          item.cur = item.target;
        } else {
          item.cur += diff * factor;
          stillMoving = true;
        }
      });

      const globoBreathing = Boolean(globoInView && globoCapas && !globoCapas.hidden);
      const florBreezing = Boolean(florInView && florCapas && !florCapas.hidden && florRecorte);
      renderDirtyScenes(now / 1000, globoBreathing, florBreezing);

      if (stillMoving || globoBreathing || florBreezing) {
        animFrameId = requestAnimationFrame(tickMotion);
      } else {
        animFrameId = null;
        lastTime = 0;
      }
    }

    function ensureLoopRunning() {
      if (!animFrameId && !motionQuery.matches) {
        lastTime = 0;
        animFrameId = requestAnimationFrame(tickMotion);
      }
    }

    function scheduleMotionUpdate(snapImmediately) {
      if (motionQuery.matches) return;
      computeScrollTargets(snapImmediately);

      if (snapImmediately) {
        state.siempre.cur = state.siempre.target;
        state.fuimos.cur = state.fuimos.target;
        state.globo.cur = state.globo.target;
        const florActive = Boolean(florInView && florCapas && !florCapas.hidden);
        renderDirtyScenes(performance.now() / 1000, globoInView, florActive);
        if (globoInView || florActive) {
          ensureLoopRunning();
        }
        return;
      }

      if (siempreInView || fuimosInView || globoInView) {
        ensureLoopRunning();
      }
    }

    function setupSceneObservers() {
      if (sceneObserver) {
        sceneObserver.disconnect();
        sceneObserver = null;
      }

      if (motionQuery.matches) {
        siempreInView = false;
        fuimosInView = false;
        globoInView = false;
        florInView = false;
        return;
      }

      sceneObserver = new IntersectionObserver(
        (entries) => {
          let wake = false;
          entries.forEach((entry) => {
            const active = entry.isIntersecting;
            if (entry.target === tramoSiempre) {
              siempreInView = active;
              if (palabraSiempre) palabraSiempre.classList.toggle('is-active-gpu', active);
              if (active) wake = true;
            } else if (entry.target === tramoFuimos) {
              fuimosInView = active;
              if (tramoFuimos) tramoFuimos.classList.toggle('is-active-gpu', active);
              if (active) wake = true;
            } else if (entry.target === globoPista) {
              globoInView = active;
              if (globoCapas) globoCapas.classList.toggle('is-active-gpu', active);
              if (active) wake = true;
            } else if (entry.target === florEscena) {
              florInView = active;
              if (florRecorte) florRecorte.classList.toggle('is-active-gpu', active);
              if (active) wake = true;
            }
          });
          if (wake) {
            computeScrollTargets(false);
            ensureLoopRunning();
          }
        },
        { threshold: 0, rootMargin: '160px 0px 160px 0px' }
      );

      if (tramoSiempre) sceneObserver.observe(tramoSiempre);
      if (tramoFuimos) sceneObserver.observe(tramoFuimos);
      if (globoPista && globoCapas && globoCapasOk) sceneObserver.observe(globoPista);
      if (florEscena && florCapas && florRecorte && florCapasOk) sceneObserver.observe(florEscena);
    }

    function applyMotionMode() {
      const reduced = motionQuery.matches;

      if (reduced) {
        if (animFrameId) {
          cancelAnimationFrame(animFrameId);
          animFrameId = null;
        }
        if (palabraSiempre) palabraSiempre.style.setProperty('--siempre-x', '0px');
        if (elFui) {
          elFui.style.setProperty('--fui-x', '0px');
          elFui.style.setProperty('--fui-y', '0px');
          elFui.style.setProperty('--fui-r', '0deg');
        }
        if (elMos) {
          elMos.style.setProperty('--mos-x', '0px');
          elMos.style.setProperty('--mos-y', '0px');
          elMos.style.setProperty('--mos-r', '0deg');
        }
        if (elQuienes) {
          elQuienes.style.setProperty('--quienes-y', '0px');
          elQuienes.style.setProperty('--quienes-op', '1');
        }
        if (florRecorte) florRecorte.style.transform = '';
      }

      const useGloboLayers = !reduced && globoCapasOk;
      if (globoEstatico && globoCapas && globoPista) {
        globoEstatico.hidden = useGloboLayers;
        globoCapas.hidden = !useGloboLayers;
        globoPista.classList.toggle('is-scroll-scene', useGloboLayers);
      }

      const useFlorLayers = !reduced && florCapasOk;
      if (florEstatico && florCapas) {
        florEstatico.hidden = useFlorLayers;
        florCapas.hidden = !useFlorLayers;
      }

      setupSceneObservers();
      measureLayoutMetrics();
      invalidateRenderedCache();

      if (!reduced) {
        scheduleMotionUpdate(true);
      }
    }

    function handleResize() {
      if (resizeRafId) return;
      resizeRafId = requestAnimationFrame(() => {
        resizeRafId = null;
        measureLayoutMetrics();
        invalidateRenderedCache();
        if (!motionQuery.matches) {
          scheduleMotionUpdate(true);
        }
      });
    }

    window.addEventListener('scroll', () => scheduleMotionUpdate(false), { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });

    motionQuery.addEventListener('change', applyMotionMode);
    desktopQuery.addEventListener('change', applyMotionMode);
    wideDesktopQuery.addEventListener('change', applyMotionMode);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        measureLayoutMetrics();
        invalidateRenderedCache();
        if (!motionQuery.matches) scheduleMotionUpdate(true);
      });
    }

    applyMotionMode();
  }

  /* ------------------------------------------------------------------------
     5. FORMULARIO DE CONTACTO (6 estados + contrato JSON endurecido)
     ------------------------------------------------------------------------ */
  function initContactForm() {
    const form = document.getElementById('formulario-contacto');
    if (!form) return;

    const btnEnviar = document.getElementById('boton-enviar');
    const btnTexto = document.getElementById('boton-enviar-texto');
    const boxFalla = document.getElementById('contacto-falla');
    const boxConfirmacion = document.getElementById('contacto-confirmacion');
    const confNombre = document.getElementById('confirmacion-nombre');
    const confEmail = document.getElementById('confirmacion-email');
    const btnOtro = document.getElementById('boton-otro-mensaje');
    const srStatus = document.getElementById('contacto-estado-sr');

    const inputNombre = document.getElementById('campo-nombre');
    const inputProyecto = document.getElementById('campo-proyecto');
    const inputCorreo = document.getElementById('campo-correo');
    const inputMensaje = document.getElementById('campo-mensaje');
    const contadorMensaje = document.getElementById('contador-mensaje');
    const inputHoneypot = document.getElementById('campo-sitio');

    const FIELD_LIMITS = {
      nombre: 80,
      proyecto: 100,
      correo: 254,
      mensaje: 1000
    };
    const COUNTER_REVEAL_AT = 750;
    const COUNTER_WARN_AT = 980;

    const fields = [inputNombre, inputProyecto, inputCorreo, inputMensaje];
    let isSubmitting = false;

    function autoGrowTextarea(el) {
      if (!el) return;
      if (!el.value) {
        el.style.height = '';
        el.style.overflowY = 'hidden';
        return;
      }
      const cs = window.getComputedStyle(el);
      const parsedMin = parseFloat(cs.minHeight);
      const parsedMax = parseFloat(cs.maxHeight);
      const minH = Number.isFinite(parsedMin) && parsedMin > 0 ? parsedMin : 104;
      const maxH = Number.isFinite(parsedMax) && parsedMax > minH ? parsedMax : 230;
      el.style.height = `${minH}px`;
      if (el.scrollHeight > maxH) {
        el.style.height = `${maxH}px`;
        el.style.overflowY = 'auto';
      } else {
        el.style.height = `${Math.max(minH, el.scrollHeight)}px`;
        el.style.overflowY = 'hidden';
      }
    }

    function updateMessageCounter() {
      if (!contadorMensaje || !inputMensaje) return;
      const len = inputMensaje.value.length;
      if (len >= COUNTER_REVEAL_AT) {
        contadorMensaje.textContent = `${len} / ${FIELD_LIMITS.mensaje}`;
        contadorMensaje.classList.toggle('is-limit', len >= COUNTER_WARN_AT);
      } else {
        contadorMensaje.textContent = '';
        contadorMensaje.classList.remove('is-limit');
      }
    }

    function syncFieldVisualState(input) {
      const wrapper = input.closest('.campo');
      if (!wrapper) return;
      const hasValue = input.value.length > 0;
      wrapper.classList.toggle('is-filled', hasValue);
      if (input === inputMensaje) {
        autoGrowTextarea(input);
        updateMessageCounter();
      }
    }

    function setFieldError(input, message) {
      const wrapper = input.closest('.campo');
      const errorEl = document.getElementById(`error-${input.name}`);
      if (wrapper) {
        wrapper.classList.toggle('is-invalid', Boolean(message));
      }
      if (message) {
        input.setAttribute('aria-invalid', 'true');
      } else {
        input.removeAttribute('aria-invalid');
      }
      if (errorEl) {
        errorEl.textContent = message || '';
      }
    }

    function validateField(input) {
      const value = input.value.trim();

      if (input === inputNombre) {
        if (!value) {
          setFieldError(input, 'Nos falta tu nombre.');
          return false;
        }
        if (value.length > FIELD_LIMITS.nombre) {
          setFieldError(input, `Máximo ${FIELD_LIMITS.nombre} caracteres.`);
          return false;
        }
        setFieldError(input, '');
        return true;
      }

      if (input === inputCorreo) {
        if (!value) {
          setFieldError(input, '¿Dónde te respondemos?');
          return false;
        }
        if (!value.includes('@')) {
          setFieldError(input, 'Falta la @. Revisá el correo.');
          return false;
        }
        const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
        if (value.length > FIELD_LIMITS.correo || !emailRe.test(value)) {
          setFieldError(input, 'Revisá la dirección de correo.');
          return false;
        }
        setFieldError(input, '');
        return true;
      }

      if (input === inputMensaje) {
        if (!value) {
          setFieldError(input, 'Falta el mensaje. Con una frase alcanza.');
          return false;
        }
        if (value.length > FIELD_LIMITS.mensaje) {
          setFieldError(input, `El mensaje supera el límite de ${FIELD_LIMITS.mensaje} caracteres.`);
          return false;
        }
        setFieldError(input, '');
        return true;
      }

      setFieldError(input, '');
      return true;
    }

    fields.forEach((input) => {
      if (!input) return;
      const wrapper = input.closest('.campo');
      let touched = false;

      syncFieldVisualState(input);

      input.addEventListener('focus', () => {
        if (wrapper) wrapper.classList.add('is-active');
      });

      input.addEventListener('blur', () => {
        if (wrapper) wrapper.classList.remove('is-active');
        syncFieldVisualState(input);
        if (touched || input.value.trim().length > 0) {
          validateField(input);
        }
      });

      input.addEventListener('input', () => {
        touched = true;
        syncFieldVisualState(input);
        if (wrapper && wrapper.classList.contains('is-invalid')) {
          validateField(input);
        }
        if (boxFalla && !boxFalla.hidden) {
          boxFalla.hidden = true;
          btnTexto.textContent = 'Enviar mensaje';
        }
      });
    });

    function setSendingState(sending) {
      isSubmitting = sending;
      btnEnviar.disabled = sending;
      btnEnviar.setAttribute('aria-busy', String(sending));
      btnEnviar.classList.toggle('is-sending', sending);
      fields.forEach((input) => {
        if (input) input.readOnly = sending;
      });
      if (sending) {
        btnTexto.textContent = 'Enviando…';
        if (srStatus) srStatus.textContent = 'Enviando mensaje…';
      }
    }

    function showFailureState(reasonForConsole) {
      setSendingState(false);
      if (boxFalla) boxFalla.hidden = false;
      btnTexto.textContent = 'Reintentar';
      if (srStatus) {
        srStatus.textContent =
          'No pudimos enviar el mensaje. Lo que escribiste sigue acá. Probá de nuevo.';
      }
      if (reasonForConsole) {
        console.warn('[Cólera Buey · Contacto]', reasonForConsole);
      }
      btnEnviar.focus();
    }

    function showConfirmedState(nombre, correo) {
      setSendingState(false);
      btnTexto.textContent = 'Enviar mensaje';
      if (boxFalla) boxFalla.hidden = true;
      if (confNombre) confNombre.textContent = nombre;
      if (confEmail) confEmail.textContent = correo;

      form.hidden = true;
      boxConfirmacion.hidden = false;
      boxConfirmacion.classList.remove('is-entering');
      if (!motionQuery.matches) {
        void boxConfirmacion.offsetWidth;
        boxConfirmacion.classList.add('is-entering');
      }
      boxConfirmacion.focus();
    }

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (isSubmitting) return;

      // Defensa anti-spam silenciosa: si el honeypot fue completado por un bot, no llamar al backend
      if (inputHoneypot && inputHoneypot.value.trim().length > 0) {
        showFailureState('Envío descartado por campo trampa anti-spam.');
        return;
      }

      const requiredInputs = [inputNombre, inputCorreo, inputMensaje];
      let firstInvalid = null;

      requiredInputs.forEach((input) => {
        const ok = validateField(input);
        if (!ok && !firstInvalid) {
          firstInvalid = input;
        }
      });

      if (firstInvalid) {
        firstInvalid.focus();
        return;
      }

      if (boxFalla) boxFalla.hidden = true;
      setSendingState(true);

      const payload = {
        nombre: inputNombre.value.trim().slice(0, FIELD_LIMITS.nombre),
        proyecto: inputProyecto.value.trim().slice(0, FIELD_LIMITS.proyecto),
        correo: inputCorreo.value.trim().slice(0, FIELD_LIMITS.correo),
        mensaje: inputMensaje.value.trim().slice(0, FIELD_LIMITS.mensaje),
        origen: `${window.location.origin}${window.location.pathname}`,
        website: ''
      };

      const endpoint =
        typeof CONFIG.destinoFormulario === 'string'
          ? CONFIG.destinoFormulario.trim()
          : '';

      // Sin destino real configurado: nunca simular "Llegó." ni borrar lo escrito
      if (!endpoint) {
        window.setTimeout(() => {
          showFailureState(
            'destinoFormulario es null en js/config.js. Configurá un endpoint real antes de publicar.'
          );
        }, 260);
        return;
      }

      if (navigator.onLine === false) {
        showFailureState('Sin conexión de red detectada en el navegador.');
        return;
      }

      const controller = new AbortController();
      const timeoutMs = Number(CONFIG.timeoutEnvioMs) > 0 ? Number(CONFIG.timeoutEnvioMs) : 12000;
      const timerId = window.setTimeout(() => controller.abort(), timeoutMs);

      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json'
          },
          body: JSON.stringify(payload),
          signal: controller.signal
        });

        window.clearTimeout(timerId);

        const contentType = response.headers.get('content-type') || '';
        let data = null;
        if (contentType.includes('application/json')) {
          try {
            data = await response.json();
          } catch (_) {
            data = null;
          }
        }

        if (!response.ok || !data || data.ok !== true) {
          showFailureState(
            !response.ok
              ? `El destino respondió con estado HTTP ${response.status}.`
              : 'El destino no devolvió confirmación JSON válida ({ "ok": true }).'
          );
          return;
        }

        showConfirmedState(payload.nombre, payload.correo);
      } catch (err) {
        window.clearTimeout(timerId);
        showFailureState(`Error de red o tiempo excedido al enviar: ${err.message}`);
      }
    });

    if (btnOtro) {
      btnOtro.addEventListener('click', () => {
        form.reset();
        fields.forEach((input) => {
          setFieldError(input, '');
          syncFieldVisualState(input);
        });
        if (boxFalla) boxFalla.hidden = true;
        btnTexto.textContent = 'Enviar mensaje';
        boxConfirmacion.hidden = true;
        form.hidden = false;
        inputNombre.focus();
      });
    }
  }

  /* ------------------------------------------------------------------------
     6. ENLACES DEL PIE CONFIGURABLES DESDE js/config.js
        (los enlaces reales ya existen en index.html para funcionar sin JS)
     ------------------------------------------------------------------------ */
  function isSafeHttpUrl(raw) {
    if (typeof raw !== 'string' || !raw.trim()) return false;
    try {
      const parsed = new URL(raw.trim());
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch (_) {
      return false;
    }
  }

  function initFooterLinks() {
    const items = [
      { id: 'pie-instagram-item', label: 'Instagram', key: 'instagram' },
      { id: 'pie-linkedin-item', label: 'LinkedIn', key: 'linkedin' }
    ];

    items.forEach(({ id, label, key }) => {
      if (!Object.prototype.hasOwnProperty.call(CONFIG, key)) return;
      const li = document.getElementById(id);
      if (!li) return;

      const raw = CONFIG[key];
      if (isSafeHttpUrl(raw)) {
        const href = raw.trim();
        const existing = li.querySelector('a.pie-enlace');
        if (existing) {
          existing.href = href;
          return;
        }
        const a = document.createElement('a');
        a.className = 'pie-enlace';
        a.href = href;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = label;
        li.replaceChildren(a);
      } else if (raw === null) {
        const span = document.createElement('span');
        span.className = 'pie-enlace pie-enlace--pendiente';
        span.setAttribute('aria-disabled', 'true');
        span.title = 'Enlace pendiente de confirmación';
        span.textContent = label;
        li.replaceChildren(span);
      }
    });
  }

  /* ------------------------------------------------------------------------
     INICIALIZACIÓN
     ------------------------------------------------------------------------ */
  function init() {
    initHeroEntrance();
    initNavigation();
    initSectionTransitions();
    initAccordion();
    initMotionScenes();
    initContactForm();
    initFooterLinks();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
