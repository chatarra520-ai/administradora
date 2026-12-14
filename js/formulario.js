(function () {
  'use strict';

  var form = document.getElementById('contact-form');
  var estado = document.getElementById('form-estado');
  if (!form || !estado) return;

  var boton = form.querySelector('button[type="submit"]');
  var textoBoton = boton.textContent;
  var enviando = false;
  var TIMEOUT_MS = 20000;

  /* Quita el prefijo +57 si lo escribieron y deja solo dígitos */
  function digitos(v) {
    var d = v.replace(/\D/g, '');
    if (d.length === 12 && d.indexOf('57') === 0) d = d.slice(2);
    return d;
  }

  var reglas = {
    nombre: function (v) {
      if (!v) return 'Escribe tu nombre o el de la copropiedad.';
      if (v.length < 3) return 'El nombre es muy corto.';
      if (v.length > 120) return 'Usa máximo 120 caracteres.';
      return '';
    },
    correo: function (v) {
      if (!v) return 'Escribe tu correo electrónico.';
      if (v.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) {
        return 'Revisa el correo: debe tener la forma nombre@dominio.com.';
      }
      return '';
    },
    telefono: function (v) {
      if (!v) return 'Escribe un número de contacto.';
      if (!/^[\d\s+()\-]+$/.test(v)) return 'Usa solo números, espacios, + - y paréntesis.';
      if (digitos(v).length !== 10) return 'El número debe tener 10 dígitos, por ejemplo 310 000 0000.';
      return '';
    },
    mensaje: function (v) {
      if (!v) return 'Cuéntanos en qué podemos ayudarte.';
      if (v.length < 10) return 'Escribe al menos 10 caracteres para entender tu consulta.';
      if (v.length > 2000) return 'Usa máximo 2000 caracteres.';
      return '';
    },
    acepto: function (v) {
      return v ? '' : 'Debes autorizar el tratamiento de tus datos para poder enviar el mensaje.';
    }
  };

  var nombres = Object.keys(reglas);
  var tocados = {};

  function campo(nombre) { return form.elements[nombre]; }

  function valor(input) {
    return input.type === 'checkbox' ? input.checked : input.value.trim();
  }

  function pintarError(input, mensaje) {
    var caja = document.getElementById('e-' + input.name);
    if (mensaje) {
      input.setAttribute('aria-invalid', 'true');
      caja.textContent = mensaje;
      caja.hidden = false;
    } else {
      input.removeAttribute('aria-invalid');
      caja.textContent = '';
      caja.hidden = true;
    }
  }

  function validar(nombre) {
    var input = campo(nombre);
    var mensaje = reglas[nombre](valor(input));
    pintarError(input, mensaje);
    return !mensaje;
  }

  nombres.forEach(function (nombre) {
    var input = campo(nombre);
    var evento = input.type === 'checkbox' ? 'change' : 'input';
    input.addEventListener('blur', function () {
      tocados[nombre] = true;
      validar(nombre);
    });
    input.addEventListener(evento, function () {
      if (tocados[nombre]) validar(nombre);
    });
  });

  function mostrarEstado(tipo, titulo, texto, conWhatsApp) {
    estado.className = 'form-estado form-estado--' + tipo;
    estado.setAttribute('role', tipo === 'error' ? 'alert' : 'status');
    estado.textContent = '';

    var t = document.createElement('strong');
    t.textContent = titulo;
    var p = document.createElement('span');
    p.textContent = texto;
    estado.appendChild(t);
    estado.appendChild(p);

    if (conWhatsApp) {
      var a = document.createElement('a');
      a.href = 'https://wa.me/573102691863';
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = 'Escríbenos por WhatsApp';
      estado.appendChild(a);
    }
    estado.hidden = false;
    estado.focus();
  }

  function falloEnvio(mensajeServidor) {
    mostrarEstado(
      'error',
      'No pudimos enviar tu mensaje',
      mensajeServidor || 'Inténtalo de nuevo en unos minutos o llámanos al (601) 6951262.',
      true
    );
  }

  function enviar() {
    enviando = true;
    boton.disabled = true;
    boton.classList.add('cargando');
    boton.textContent = 'Enviando…';
    estado.hidden = true;

    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, TIMEOUT_MS);

    fetch(form.getAttribute('action'), {
      method: 'POST',
      body: new FormData(form),
      headers: { 'Accept': 'application/json' },
      signal: ctrl.signal
    })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (data && data.ok) {
          form.reset();
          nombres.forEach(function (n) { tocados[n] = false; pintarError(campo(n), ''); });
          mostrarEstado('ok', 'Mensaje enviado',
            'Gracias por escribirnos. Te responderemos lo antes posible.', false);
        } else if (data && data.errores) {
          var primero = null;
          Object.keys(data.errores).forEach(function (n) {
            if (campo(n) && reglas[n]) {
              pintarError(campo(n), data.errores[n]);
              if (!primero) primero = campo(n);
            }
          });
          if (primero) primero.focus(); else falloEnvio();
        } else {
          falloEnvio(data && data.mensaje);
        }
      })
      .catch(function () { falloEnvio(); })
      .then(function () {
        clearTimeout(timer);
        enviando = false;
        boton.disabled = false;
        boton.classList.remove('cargando');
        boton.textContent = textoBoton;
      });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (enviando) return;

    var primero = null;
    nombres.forEach(function (n) {
      tocados[n] = true;
      if (!validar(n) && !primero) primero = campo(n);
    });

    if (primero) { primero.focus(); return; }
    enviar();
  });
})();
