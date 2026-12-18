// Giro de los rodillos y celebración. Recibe el número ya sorteado: aquí solo se anima hasta llegar a él.
(function () {
  // En el navegador, pantalla.js tiene que cargarse antes que este archivo.
  const { pintarDigito } = globalThis.Presentaperras;

  // En milisegundos: el último rodillo fija la duración y los demás paran antes.
  const PASO_GIRO = 80;
  const DURACION_GIRO = 2500;
  const DESFASE_PARADA = 450;

  const PIEZAS_CONFETI = 32;

  // Se consulta cada vez: la preferencia puede cambiar con la página abierta.
  const prefiereMenosMovimiento = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

  let confeti = null;

  function pararCelebracion() {
    if (!confeti) return;
    confeti.remove();
    confeti = null;
    document.querySelector('.letrero').classList.toggle('celebrando', false);
  }

  // La duración la marca el CSS: acaba con el parpadeo, que dura tanto o más que el confeti.
  function acabarCelebracion({ animationName }) {
    if (animationName === 'parpadear') pararCelebracion();
  }

  // El confeti vive dentro del letrero, que lo recorta: así no puede tapar ni el número ni el nombre.
  function celebrar() {
    pararCelebracion();
    if (prefiereMenosMovimiento()) return;
    const letrero = document.querySelector('.letrero');
    confeti = document.createElement('div');
    confeti.className = 'confeti';
    confeti.setAttribute('aria-hidden', 'true');
    // Reparto fijo por índice: la vista no usa azar.
    for (let indice = 0; indice < PIEZAS_CONFETI; indice++) {
      const pieza = document.createElement('span');
      const posicion = ((indice + 0.5) * 100) / PIEZAS_CONFETI;
      pieza.setAttribute('style', `left: ${posicion}%; animation-delay: ${((indice * 5) % 7) / 10}s`);
      confeti.append(pieza);
    }
    letrero.append(confeti);
    letrero.classList.toggle('celebrando', true);
    letrero.addEventListener('animationend', acabarCelebracion);
  }

  // Eje y bola avisan por separado al acabar y sus avisos llegan al botón; los de otras animaciones no cuentan.
  function soltarPalanca({ animationName }) {
    if (animationName === 'tirar-eje' || animationName === 'tirar-bola') {
      document.getElementById('boton-palanca').classList.toggle('tirando', false);
    }
  }

  function accionarPalanca() {
    if (prefiereMenosMovimiento()) return;
    const palanca = document.getElementById('boton-palanca');
    palanca.classList.toggle('tirando', false);
    // Leer una medida fuerza el reflujo: sin él, quitar y poner la clase no reinicia la animación.
    void palanca.offsetWidth;
    palanca.classList.toggle('tirando', true);
    // También al cancelarse (p. ej. si a mitad se pide menos movimiento), que no avisa de final.
    // Siempre la misma función: el navegador no la registra dos veces.
    for (const aviso of ['animationend', 'animationcancel']) palanca.addEventListener(aviso, soltarPalanca);
  }

  // `avisos` (opcional) cuenta cada paso y cada parada intermedia para acompañar el giro.
  function animarGiro(numero, alTerminar, { alPaso, alParar } = {}) {
    const rodillos = ['rodillo-centenas', 'rodillo-decenas', 'rodillo-unidades']
      .map((id) => document.getElementById(id))
      .filter(Boolean);
    const cifras = String(numero).padStart(rodillos.length, '0').slice(-rodillos.length);

    // Sin movimiento no hay nada que esperar: el resultado aparece en el mismo gesto.
    if (prefiereMenosMovimiento()) {
      rodillos.forEach((rodillo, indice) => pintarDigito(rodillo, Number(cifras[indice])));
      alTerminar();
      return;
    }

    // Cada rodillo lleva su temporizador de parada: así paran de izquierda a derecha.
    rodillos.forEach((rodillo, indice) => {
      const esUltimo = indice === rodillos.length - 1;
      let digito = Number(rodillo.querySelector('.digito').textContent);
      rodillo.classList.toggle('girando', true);
      // Cuenta atrás porque el siguiente dígito baja desde el vecino de arriba.
      const giro = setInterval(() => {
        digito = (digito + 9) % 10;
        pintarDigito(rodillo, digito);
        // Solo el último, que gira de principio a fin: así hay un aviso por paso y no tres.
        if (esUltimo) alPaso?.();
      }, PASO_GIRO);

      setTimeout(() => {
        clearInterval(giro);
        rodillo.classList.toggle('girando', false);
        pintarDigito(rodillo, Number(cifras[indice]));
        if (esUltimo) alTerminar();
        else alParar?.();
      }, DURACION_GIRO - DESFASE_PARADA * (rodillos.length - 1 - indice));
    });
  }

  Object.assign(globalThis.Presentaperras, { accionarPalanca, animarGiro, celebrar, pararCelebracion });
})();
