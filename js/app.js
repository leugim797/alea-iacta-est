// Conecta la lógica con la vista. Va el último: usa lo que exponen los demás scripts.
(function () {
  const {
    cargarEstado, guardarEstado, sortear, devolverAlBombo, nombreAlumno, guardarTexto, guardarNota,
    leerNota, reiniciarSesion, pintarPantalla, pintarNotas, pintarAvisoNotas, pintarFalloGuardado,
    bloquearNotas, animarGiro, MAX_ALUMNOS, leerTotalAlumnos, numerosDeAlumnos, crearBombo, importarLista,
    leerNotasOcultas, guardarNotasOcultas, pintarPanelNotas, exportarSesion, leerSilencio, guardarSilencio,
    prepararSonido, sonarPaso, sonarParada, sonarPremio, ponerSilencio, celebrar, pararCelebracion, accionarPalanca,
  } = globalThis.Presentaperras;

  const AVISO_CON_COPIA = 'No he podido leer lo que tenías guardado. ' +
    'He apartado una copia en este navegador y empiezas de cero.';
  const AVISO_SIN_COPIA = 'No he podido leer lo que tenías guardado ni hacer una copia. ' +
    'Empiezas de cero y, mientras no pueda copiarlo, no guardaré nada para no borrarlo.';

  // Con el almacenamiento bloqueado, el mero acceso a localStorage lanza.
  function obtenerAlmacen() {
    try {
      return window.localStorage;
    } catch {
      return null;
    }
  }

  const almacen = obtenerAlmacen();
  let descarte = null;
  let estado = cargarEstado(almacen, (aviso) => {
    descarte = aviso;
  });
  pintarPantalla(estado);
  let notasOcultas = leerNotasOcultas(almacen);
  pintarPanelNotas(notasOcultas);
  let silenciado = leerSilencio(almacen);
  ponerSilencio(silenciado);

  const porId = (id) => document.getElementById(id);
  const anuncio = porId('anuncio-sorteo');
  let girando = false;
  // Ficha ya presentada que se está revisando. Va fuera del estado: no se guarda.
  let fichaRevisada = null;
  const alumnoDelPanel = () => (fichaRevisada ? Number(fichaRevisada.value) : estado.actual);

  // Toda escritura pasa por aquí: un fallo nunca queda en silencio.
  function guardar() {
    const guardado = guardarEstado(almacen, estado);
    pintarFalloGuardado(!guardado);
    return guardado;
  }

  // Reiniciar o cambiar los alumnos a mitad de giro dejaría que el final anunciara un sorteo ya borrado.
  // Exportar tampoco: el estado ya incluye a quien aún no se ha desvelado.
  function activarCambiosDeSorteo(activos) {
    for (const id of ['boton-reiniciar', 'campo-alumnos', 'boton-importar', 'boton-exportar']) {
      porId(id).disabled = !activos;
    }
  }

  // Se guarda antes de animar: recargar a mitad de giro no cambia ni pierde el resultado.
  function tirar() {
    if (girando) return;
    const { estado: bombo, numero } = sortear(estado.bombo, Math.random);
    if (numero === null) return;
    // Antes de cambiar el estado: durante el giro el panel no puede enseñar al nuevo.
    if (fichaRevisada) cerrarRevision();
    estado = { ...estado, bombo, actual: numero };
    guardar();
    // Aún dentro del clic o la tecla: es cuando el navegador permite arrancar el audio.
    prepararSonido();
    pararCelebracion();

    girando = true;
    anuncio.textContent = '';
    bloquearNotas();
    activarCambiosDeSorteo(false);
    // La palanca baja se tire como se tire, y solo cuando de verdad sale un número.
    accionarPalanca();
    // Hasta que paran los rodillos no se repinta nada que delate el resultado.
    animarGiro(numero, () => {
      girando = false;
      activarCambiosDeSorteo(true);
      // Se mira antes de repintar: al desactivarse, el botón pierde el foco.
      const tiradores = [porId('boton-tirar'), porId('boton-palanca')];
      const teniaElFoco = tiradores.includes(document.activeElement);
      pintarPantalla(estado);
      if (teniaElFoco && porId('boton-tirar').disabled) relevarFoco();
      anuncio.textContent = `Sale el número ${numero}: ${nombreAlumno(numero, estado.lista)}`;
      sonarPremio();
      celebrar();
    }, { alPaso: sonarPaso, alParar: sonarParada });
  }

  // La tecla que se traía pulsada de Tirar no puede escribir en las notas al llegar el foco.
  let teclaHeredada = false;
  porId('campo-notas').addEventListener('keydown', (evento) => {
    if (!evento.repeat) teclaHeredada = false;
    else if (teclaHeredada && ['Enter', ' '].includes(evento.key)) evento.preventDefault();
  });

  // Con el último número se apagan Tirar y la palanca: el foco sigue en lo que toca ahora.
  function relevarFoco() {
    teclaHeredada = !notasOcultas;
    porId(notasOcultas ? 'boton-notas' : 'campo-notas').focus();
  }

  // Durante el giro o sin alumno no hay notas sobre las que actuar.
  const puedeAnotar = () => !girando && alumnoDelPanel() !== null;

  const esNotaValida = (valor) => valor.trim() === '' || leerNota(valor) !== null;

  // Autoguardado: no repinta los campos para no mover el cursor mientras se teclea.
  function anotar(guardarDato, valor) {
    if (!puedeAnotar()) return;
    const notas = guardarDato(estado.notas, alumnoDelPanel(), valor);
    // Mismo objeto: valor rechazado, sigue guardada la última nota válida.
    const rechazado = notas === estado.notas;
    estado = { ...estado, notas };
    const guardado = !rechazado && guardar();
    pintarAvisoNotas({ guardado, notaValida: esNotaValida(porId('campo-nota').value) });
  }

  porId('campo-notas').addEventListener('input', () => {
    anotar(guardarTexto, porId('campo-notas').value);
  });
  porId('campo-nota').addEventListener('input', () => {
    anotar(guardarNota, porId('campo-nota').value);
  });

  // Al revisar solo cambia el panel: sin repintar las fichas, la pulsada sigue existiendo.
  porId('fichas-orden').addEventListener('click', (evento) => {
    const ficha = evento.target.closest('button');
    // Con las notas ocultas no hay dónde revisar.
    if (!ficha || girando || notasOcultas) return;
    fichaRevisada = ficha;
    pintarNotas(estado, alumnoDelPanel());
    porId('campo-notas').focus();
  });

  function cerrarRevision() {
    fichaRevisada = null;
    pintarNotas(estado, estado.actual);
  }

  // El botón pulsado puede quedar desactivado: el foco pasa a lo siguiente que se puede hacer.
  // Sin nadie en pantalla, Tirar solo está desactivado cuando han presentado todos: toca exportar.
  const enfocarSiguiente = () => porId(porId('boton-tirar').disabled ? 'boton-exportar-final' : 'boton-tirar').focus();

  // Los dos botones que cierran el turno dejan la pantalla sin nadie.
  function cerrarTurno(bombo) {
    pararCelebracion();
    estado = { ...estado, bombo, actual: null };
    guardar();
    anuncio.textContent = '';
    pintarPantalla(estado);
    // Se anuncia aquí, al llegar al final, y no al repintar: así no se repite.
    if (!porId('boton-exportar-final').hidden) anuncio.textContent = porId('marcador').textContent;
    enfocarSiguiente();
  }

  // El primer clic de un doble clic en una revisión devuelve el panel al actual: los
  // siguientes (detail > 1) cerrarían su turno sin querer. Con teclado, detail es 0.
  const alPulsarUnaVez = (id, accion) => porId(id).addEventListener('click', (evento) => {
    if (evento.detail <= 1) accion();
  });

  alPulsarUnaVez('boton-guardar', () => {
    if (!puedeAnotar()) return;
    if (!fichaRevisada) {
      cerrarTurno(estado.bombo);
      return;
    }
    // Desde una revisión solo se vuelve: el turno actual sigue abierto y el foco, en la ficha.
    const ficha = fichaRevisada;
    guardar();
    cerrarRevision();
    ficha.focus();
  });
  alPulsarUnaVez('boton-devolver', () => {
    if (!puedeAnotar()) return;
    const bombo = devolverAlBombo(estado.bombo, alumnoDelPanel());
    if (!fichaRevisada) {
      cerrarTurno(bombo);
      return;
    }
    // El devuelto es el revisado: el actual no cambia.
    pararCelebracion();
    fichaRevisada = null;
    estado = { ...estado, bombo };
    guardar();
    pintarPantalla(estado);
    enfocarSiguiente();
  });

  // Sin notas no se pregunta; cancelar la pregunta las conserva.
  const quiereBorrarNotas = () => Object.keys(estado.notas).length > 0 &&
    window.confirm('¿Borrar también las notas?');

  // Solo se pregunta si hay algo que perder. Devuelve si se puede seguir.
  function confirmarCambioDeAlumnos() {
    const hayLista = Object.keys(estado.lista || {}).length > 0;
    const haySorteo = estado.bombo.orden.length > 0;
    if (!hayLista && !haySorteo) return true;
    return window.confirm('¿Cambiar el número de alumnos?' +
      (hayLista ? ' Se quitarán los nombres de la lista.' : '') +
      (haySorteo ? ' Se reiniciará el sorteo.' : ''));
  }

  porId('campo-alumnos').addEventListener('change', () => {
    if (girando) return;
    const campo = porId('campo-alumnos');
    const anterior = estado.bombo.numeros.length;
    const total = leerTotalAlumnos(campo.value);
    if (total === null || total === anterior || !confirmarCambioDeAlumnos()) {
      // El campo nunca enseña un número que no se ha aplicado.
      campo.value = String(anterior);
      if (total === null) window.alert(`Escribe un número de 1 a ${MAX_ALUMNOS}.`);
      return;
    }
    aplicarSesionNueva(total, null, quiereBorrarNotas() ? {} : estado.notas);
  });

  // Cambiar el número e importar empiezan de cero: bombo nuevo, sin actual ni revisión.
  function aplicarSesionNueva(total, lista, notas) {
    pararCelebracion();
    fichaRevisada = null;
    const bombo = crearBombo(numerosDeAlumnos(total, lista));
    estado = { numeroAlumnos: total, lista, bombo, notas, actual: null };
    guardar();
    anuncio.textContent = '';
    pintarPantalla(estado);
  }

  const MAX_ERRORES_DETALLADOS = 10;

  // Con muchas líneas malas, el aviso nativo no cabría en la pantalla.
  function describirErrores(errores) {
    const cabecera = errores.length === 1 ? '1 línea con errores:' : `${errores.length} líneas con errores:`;
    const detalle = errores.slice(0, MAX_ERRORES_DETALLADOS)
      .map(({ linea, motivo }) => `Línea ${linea}: ${motivo}`);
    const resto = errores.length - detalle.length;
    if (resto > 0) detalle.push(`y ${resto} más`);
    return [cabecera, ...detalle].join('\n');
  }

  const dialogoImportar = porId('dialogo-importar');

  porId('boton-importar').addEventListener('click', () => {
    if (girando) return;
    porId('campo-lista').value = '';
    dialogoImportar.showModal();
  });
  porId('boton-cancelar-importar').addEventListener('click', () => dialogoImportar.close());

  // El diálogo solo se cierra al importar o si no hay nada que importar: así no se pierde lo pegado.
  porId('boton-confirmar-importar').addEventListener('click', () => {
    if (girando) return;
    const { lista, errores } = importarLista(porId('campo-lista').value);
    const validas = Object.keys(lista).length;
    if (validas === 0) {
      if (errores.length === 0) dialogoImportar.close();
      else window.alert(describirErrores(errores));
      return;
    }
    if (leerTotalAlumnos(validas) === null) {
      window.alert(`La lista tiene ${validas} alumnos y el máximo es ${MAX_ALUMNOS}.`);
      return;
    }
    const soloValidas = validas === 1 ? '¿Importar solo la válida?' : `¿Importar solo las ${validas} válidas?`;
    if (errores.length > 0 && !window.confirm(`${describirErrores(errores)}\n${soloValidas}`)) return;
    if (estado.bombo.orden.length > 0 && !window.confirm('¿Importar la lista? Se reiniciará el sorteo.')) return;
    aplicarSesionNueva(validas, lista, quiereBorrarNotas() ? {} : estado.notas);
    dialogoImportar.close();
  });

  porId('boton-reiniciar').addEventListener('click', () => {
    if (girando || !window.confirm('¿Reiniciar el sorteo?')) return;
    const borrarNotas = quiereBorrarNotas();
    pararCelebracion();
    fichaRevisada = null;
    estado = { ...estado, ...reiniciarSesion(estado.bombo, estado.notas, borrarNotas), actual: null };
    guardar();
    anuncio.textContent = '';
    pintarPantalla(estado);
  });

  const ignorarIntroMantenido = (id) => porId(id).addEventListener('keydown', (evento) => {
    if (evento.key === 'Enter' && evento.repeat) evento.preventDefault();
  });

  // Con movimiento reducido no hay giro que frene el segundo clic de un doble clic,
  // ni las repeticiones de Intro mantenido sobre el botón.
  for (const id of ['boton-tirar', 'boton-palanca']) {
    alPulsarUnaVez(id, tirar);
    ignorarIntroMantenido(id);
  }

  function alternarNotas() {
    notasOcultas = !notasOcultas;
    // El foco no puede quedarse en algo que desaparece.
    const perderiaElFoco = notasOcultas &&
      ['panel-notas', 'fichas-orden'].some((id) => porId(id).contains(document.activeElement));
    pintarPanelNotas(notasOcultas);
    // Al volver a mostrar tiene que salir el actual, no la ficha que se revisaba.
    if (notasOcultas && fichaRevisada) cerrarRevision();
    if (perderiaElFoco) porId('boton-notas').focus();
    guardarNotasOcultas(almacen, notasOcultas);
  }

  porId('boton-notas').addEventListener('click', alternarNotas);
  // Puede recibir el foco con Intro aún pulsado: mantenerlo no debe enseñar las notas.
  ignorarIntroMantenido('boton-notas');

  // Se puede pulsar a mitad de giro: silenciar corta al momento.
  porId('boton-sonido').addEventListener('click', () => {
    silenciado = !silenciado;
    ponerSilencio(silenciado);
    prepararSonido();
    guardarSilencio(almacen, silenciado);
  });

  // La descarga sale de la propia página: funciona con file:// y nada sale del navegador.
  function descargarSesion() {
    if (girando) return;
    const { nombreArchivo, texto } = exportarSesion(estado, new Date());
    const enlace = document.createElement('a');
    enlace.href = URL.createObjectURL(new Blob([texto], { type: 'text/markdown;charset=utf-8' }));
    enlace.download = nombreArchivo;
    enlace.click();
    URL.revokeObjectURL(enlace.href);
  }

  for (const id of ['boton-exportar', 'boton-exportar-final']) {
    porId(id).addEventListener('click', descargarSesion);
  }
  // Recibe el foco desde «Guardar y siguiente»: Intro mantenido no debe descargar en cadena.
  ignorarIntroMantenido('boton-exportar-final');

  // La H alterna las notas, salvo al escribir: ahí es una letra más.
  document.addEventListener('keydown', (evento) => {
    if (dialogoImportar.open || evento.repeat) return;
    if (evento.key?.toLowerCase() !== 'h' || evento.ctrlKey || evento.altKey || evento.metaKey) return;
    if (evento.target.closest('input, textarea, select, [contenteditable]')) return;
    alternarNotas();
  });

  // En botones y campos, Espacio hace lo suyo: Tirar y la palanca ya reciben su clic nativo
  // (uno solo, al soltar), así que actuar aquí también tiraría dos veces.
  document.addEventListener('keydown', (evento) => {
    // Con el diálogo abierto no se tira, esté donde esté el foco.
    if (dialogoImportar.open) return;
    if (evento.code !== 'Space' || evento.ctrlKey || evento.altKey || evento.metaKey) return;
    if (evento.target.closest('button, input, textarea, select, a, [contenteditable]')) return;
    evento.preventDefault();
    if (!evento.repeat) tirar();
  });

  // Se avisa después de pintar para que detrás no quede una pantalla a medias.
  if (descarte) window.alert(descarte.copiado ? AVISO_CON_COPIA : AVISO_SIN_COPIA);
})();
