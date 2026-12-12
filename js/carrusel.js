(function () {
  var INTERVALO = 6000; // milisegundos entre diapositivas
  var carrusel = document.querySelector('.carrusel');
  var slides = carrusel.querySelectorAll('.slide');
  var contPuntos = carrusel.querySelector('.puntos');
  var actual = 0, timer = null;

  slides.forEach(function (_, i) {
    var p = document.createElement('button');
    p.className = 'punto' + (i === 0 ? ' activo' : '');
    p.setAttribute('role', 'tab');
    p.setAttribute('aria-label', 'Ir a la diapositiva ' + (i + 1));
    p.addEventListener('click', function () { ir(i); reiniciar(); });
    contPuntos.appendChild(p);
  });
  var puntos = contPuntos.querySelectorAll('.punto');

  function ir(n) {
    slides[actual].classList.remove('activo');
    puntos[actual].classList.remove('activo');
    actual = (n + slides.length) % slides.length;
    slides[actual].classList.add('activo');
    puntos[actual].classList.add('activo');
  }
  function iniciar() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    timer = setInterval(function () { ir(actual + 1); }, INTERVALO);
  }
  function detener() { clearInterval(timer); }
  function reiniciar() { detener(); iniciar(); }

  carrusel.querySelector('.prev').addEventListener('click', function () { ir(actual - 1); reiniciar(); });
  carrusel.querySelector('.next').addEventListener('click', function () { ir(actual + 1); reiniciar(); });
  carrusel.addEventListener('mouseenter', detener);
  carrusel.addEventListener('mouseleave', iniciar);
  carrusel.addEventListener('focusin', detener);
  carrusel.addEventListener('focusout', iniciar);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { ir(actual - 1); reiniciar(); }
    if (e.key === 'ArrowRight') { ir(actual + 1); reiniciar(); }
  });

  iniciar();
})();
