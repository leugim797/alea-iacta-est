// Sonido sintetizado con Web Audio: sin archivos. Solo acompaña al giro, no decide nada.
(function () {
  // Pensado para altavoces de aula: se oye sin saturar aunque se solapen las notas del premio.
  const VOLUMEN = 0.5;
  // Premio: arpegio ascendente (do, mi, sol, do) y acorde final. En hercios y segundos.
  const ARPEGIO = [523.25, 659.25, 783.99, 1046.5];
  const PASO_ARPEGIO = 0.11;
  const ACORDE = [1046.5, 1318.51, 1567.98];
  const DURACION_ACORDE = 0.8;

  let silenciado = false;
  let audio = null;
  // Todo suena a través de este nodo: desconectarlo corta al momento lo que esté sonando.
  let salida = null;

  // El sonido es un adorno: si Web Audio falta o falla, el sorteo sigue sin enterarse.
  function sinFallar(accion) {
    try {
      accion();
    } catch {
      // No hay nada que avisar.
    }
  }

  // Reanudar es asíncrono: el premio que llegue antes tiene que esperar a esta promesa.
  let reanudacion = null;
  // Cambia con cada sorteo y al silenciar, para descartar un premio que haya quedado atrasado.
  let turno = 0;

  // Hay que llamarla desde un gesto del usuario: si no, el navegador no deja sonar.
  function prepararSonido() {
    if (silenciado) return;
    turno += 1;
    reanudacion = null;
    sinFallar(() => {
      const Contexto = window.AudioContext || window.webkitAudioContext;
      if (!Contexto) return;
      audio ??= new Contexto();
      if (audio.state === 'suspended') reanudacion = audio.resume()?.catch(() => {});
    });
  }

  // Una nota que se apaga sola. `retraso` se cuenta desde ahora.
  function tocar(frecuencia, { forma, volumen, duracion, retraso = 0 }) {
    if (!salida) {
      const nueva = audio.createGain();
      nueva.gain.value = VOLUMEN;
      nueva.connect(audio.destination);
      salida = nueva;
    }
    const inicio = audio.currentTime + retraso;
    const oscilador = audio.createOscillator();
    const envolvente = audio.createGain();
    oscilador.type = forma;
    oscilador.frequency.value = frecuencia;
    envolvente.gain.setValueAtTime(volumen, inicio);
    envolvente.gain.exponentialRampToValueAtTime(0.001, inicio + duracion);
    oscilador.connect(envolvente);
    envolvente.connect(salida);
    oscilador.start(inicio);
    oscilador.stop(inicio + duracion);
  }

  // Con el reloj de audio parado, las notas se acumularían y sonarían de golpe al reanudarse.
  function sonar(notas) {
    if (silenciado || audio?.state !== 'running') return;
    sinFallar(notas);
  }

  // Chasquido de cada paso del giro.
  const sonarPaso = () => sonar(() => {
    tocar(880, { forma: 'square', volumen: 0.12, duracion: 0.035 });
  });

  // Golpe grave al encajar un rodillo.
  const sonarParada = () => sonar(() => {
    tocar(150, { forma: 'triangle', volumen: 0.6, duracion: 0.14 });
  });

  function notasPremio() {
    ARPEGIO.forEach((frecuencia, indice) => {
      tocar(frecuencia, { forma: 'square', volumen: 0.18, duracion: 0.16, retraso: indice * PASO_ARPEGIO });
    });
    for (const frecuencia of ACORDE) {
      tocar(frecuencia, {
        forma: 'triangle', volumen: 0.3, duracion: DURACION_ACORDE, retraso: ARPEGIO.length * PASO_ARPEGIO,
      });
    }
  }

  // Con movimiento reducido llega en la misma tarea que el gesto, quizá con el audio aún arrancando.
  function sonarPremio() {
    if (audio?.state !== 'suspended' || !reanudacion) {
      sonar(notasPremio);
      return;
    }
    const turnoDelPremio = turno;
    // `sonar` vuelve a mirar el silencio y el reloj: si no se pudo reanudar, no suena.
    reanudacion.then(() => {
      if (turno === turnoDelPremio) sonar(notasPremio);
    });
  }

  // El texto del botón dice lo que hará al pulsarlo.
  function ponerSilencio(silencio) {
    silenciado = silencio;
    if (silencio) turno += 1;
    document.getElementById('boton-sonido').textContent = silencio ? 'Activar sonido' : 'Silenciar';
    if (!silencio || !salida) return;
    sinFallar(() => salida.disconnect());
    // Lo ya programado se queda en el nodo viejo: al reactivar no vuelve a oírse.
    salida = null;
  }

  Object.assign(globalThis.Presentaperras, {
    prepararSonido, sonarPaso, sonarParada, sonarPremio, ponerSilencio,
  });
})();
