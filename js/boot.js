/* Alterna el estado inicial sin bloquear políticas CSP estrictas (sin script inline).
   Marca hero-preload antes del primer pintado solo si se entra arriba y sin movimiento reducido. */
(function () {
  var root = document.documentElement;
  root.classList.remove('no-js');
  root.classList.add('js');

  var reduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var atTop =
    (window.scrollY || window.pageYOffset || 0) < 100 &&
    (!window.location.hash || window.location.hash === '#inicio');

  if (!reduced && atTop) {
    root.classList.add('hero-preload');
    /* Resguardo: nunca dejar texto oculto si main.js tardara o no cargara */
    window.setTimeout(function () {
      root.classList.remove('hero-preload');
    }, 2400);
  }
})();
