(function () {
  'use strict';

  var boton = document.getElementById('wa-flotante');
  var aviso = document.getElementById('wa-aviso');
  if (!boton || !aviso) return;

  var cerrar = aviso.querySelector('.wa-aviso__cerrar');
  var irForm = aviso.querySelector('.wa-aviso__accion');

  /* ---------- Horario de atención (hora de Colombia, UTC-5 todo el año) ---------- */
  var DIAS_ATENCION = [1, 2, 3, 4, 5];   // lunes a viernes
  var ABRE = 8 * 60;                     // 08:00
  var CIERRA = 17 * 60;                  // 17:00 (a las 17:00 en punto ya está cerrado)
  var OFFSET_COLOMBIA_MS = -5 * 3600 * 1000;
  var DIA_MS = 86400000;

  /* ---------- Reloj: hora del servidor; si falla, la del dispositivo ---------- */
  var desfase = 0;                       // servidor - dispositivo, en ms
  function ahora() { return Date.now() + desfase; }

  function sincronizar() {
    if (!window.fetch) return;
    var control = window.AbortController ? new AbortController() : null;
    var corte = setTimeout(function () { if (control) control.abort(); }, 4000);
    var t0 = Date.now();
    fetch('horario.php', { cache: 'no-store', signal: control ? control.signal : undefined })
      .then(function (r) { if (!r.ok) throw new Error('http'); return r.json(); })
      .then(function (d) {
        if (!d || typeof d.ts !== 'number') throw new Error('formato');
        var t1 = Date.now();
        desfase = d.ts + (t1 - t0) / 2 - t1;   // compensa la demora de la red
      })
      .catch(function () { /* sin servidor: se queda con la hora del dispositivo */ })
      .then(function () { clearTimeout(corte); });
  }

  /* ---------- Festivos de Colombia (Ley 51 de 1983 / Ley Emiliani) ---------- */
  var cacheFestivos = {};

  function pascua(anio) {                // algoritmo gregoriano (Meeus/Jones/Butcher)
    var a = anio % 19, b = Math.floor(anio / 100), c = anio % 100;
    var d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
    var g = Math.floor((b - f + 1) / 3);
    var h = (19 * a + b - d - g + 15) % 30;
    var i = Math.floor(c / 4), k = c % 4;
    var l = (32 + 2 * e + 2 * i - h - k) % 7;
    var m = Math.floor((a + 11 * h + 22 * l) / 451);
    var mes = Math.floor((h + l - 7 * m + 114) / 31);
    var dia = ((h + l - 7 * m + 114) % 31) + 1;
    return Date.UTC(anio, mes - 1, dia);
  }

  function aLunes(t) {                   // si no es lunes, pasa al lunes siguiente
    var dow = new Date(t).getUTCDay();
    return dow === 1 ? t : t + ((8 - dow) % 7) * DIA_MS;
  }

  function festivosDe(anio) {
    if (cacheFestivos[anio]) return cacheFestivos[anio];
    var set = {};
    function add(t) { set[t] = true; }
    [[0, 1], [4, 1], [6, 20], [7, 7], [11, 8], [11, 25]].forEach(function (f) {
      add(Date.UTC(anio, f[0], f[1]));                       // fijos
    });
    [[0, 6], [2, 19], [5, 29], [7, 15], [9, 12], [10, 1], [10, 11]].forEach(function (f) {
      add(aLunes(Date.UTC(anio, f[0], f[1])));               // trasladables al lunes
    });
    if (anio >= 2027) {                                      // Ley 2578 de 2026: 9 de julio, Chiquinquirá
      add(aLunes(Date.UTC(anio, 6, 9)));
    }
    var p = pascua(anio);
    add(p - 3 * DIA_MS);                                     // Jueves Santo
    add(p - 2 * DIA_MS);                                     // Viernes Santo
    add(p + 43 * DIA_MS);                                    // Ascensión (lunes)
    add(p + 64 * DIA_MS);                                    // Corpus Christi (lunes)
    add(p + 71 * DIA_MS);                                    // Sagrado Corazón (lunes)
    cacheFestivos[anio] = set;
    return set;
  }

  function estaAbierto(ts) {
    var c = new Date(ts + OFFSET_COLOMBIA_MS);               // leer siempre con getUTC*
    if (DIAS_ATENCION.indexOf(c.getUTCDay()) === -1) return false;
    var min = c.getUTCHours() * 60 + c.getUTCMinutes();
    if (min < ABRE || min >= CIERRA) return false;
    var hoy = Date.UTC(c.getUTCFullYear(), c.getUTCMonth(), c.getUTCDate());
    return !festivosDe(c.getUTCFullYear())[hoy];
  }

  /* ---------- Aviso ---------- */
  function abrirAviso() {
    aviso.hidden = false;
    boton.setAttribute('aria-expanded', 'true');
    cerrar.focus();
  }

  function cerrarAviso(devolverFoco) {
    aviso.hidden = true;
    boton.setAttribute('aria-expanded', 'false');
    if (devolverFoco) boton.focus();
  }

  boton.addEventListener('click', function (e) {
    if (estaAbierto(ahora())) return;      // en horario: el enlace abre WhatsApp normal
    e.preventDefault();
    if (aviso.hidden) abrirAviso(); else cerrarAviso(true);
  });

  cerrar.addEventListener('click', function () { cerrarAviso(true); });
  irForm.addEventListener('click', function () { cerrarAviso(false); });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !aviso.hidden) cerrarAviso(true);
  });

  document.addEventListener('click', function (e) {
    if (!aviso.hidden && !aviso.contains(e.target) && !boton.contains(e.target)) cerrarAviso(false);
  });

  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) sincronizar();   // al volver a la pestaña, reajusta el reloj
  });

  sincronizar();
})();
