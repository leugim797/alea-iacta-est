// La vista solo pinta el estado que recibe: no decide resultados ni guarda nada.
(function () {
  // En el navegador, alumnos.js, bombo.js y notas.js tienen que cargarse antes que este archivo.
  const { nombreAlumno, contarBombo, notasDeAlumno } = globalThis.Presentaperras;

  const porId = (id) => document.getElementById(id);
  const dosCifras = (numero) => String(numero).padStart(2, '0');

  // Se cuentan letras y no unidades UTF-16 para elegir el cuerpo de los nombres.
  const longitud = (texto) => [...texto].length;

  function pintarDigito(rodillo, digito) {
    rodillo.querySelector('.digito').textContent = String(digito);
    rodillo.querySelector('.arriba').textContent = String((digito + 9) % 10);
    rodillo.querySelector('.abajo').textContent = String((digito + 1) % 10);
  }

  // El rodillo de las centenas solo existe cuando algún número tiene 3 cifras.
  function pintarRodillos(numero, tresRodillos) {
    let centenas = porId('rodillo-centenas');
    if (tresRodillos && !centenas) {
      centenas = porId('rodillo-decenas').cloneNode(true);
      centenas.id = 'rodillo-centenas';
      porId('rodillo-decenas').before(centenas);
    } else if (!tresRodillos && centenas) {
      centenas.remove();
    }
    document.querySelector('.ventana').classList.toggle('tres-rodillos', tresRodillos);

    const ids = ['rodillo-decenas', 'rodillo-unidades'];
    if (tresRodillos) ids.unshift('rodillo-centenas');
    const cifras = String(numero).padStart(ids.length, '0').slice(-ids.length);
    ids.forEach((id, indice) => pintarDigito(porId(id), Number(cifras[indice])));
  }

  function pintarMarcador(nombre, terminado) {
    const marcador = porId('marcador');
    marcador.textContent = terminado ? 'Ya han presentado todos' : nombre ?? '¡A jugar!';
    const letras = longitud(nombre ?? '');
    // El aviso final usa el cuerpo de los nombres largos: con el grande no cabría en una línea.
    marcador.classList.toggle('largo', terminado || (letras >= 25 && letras <= 40));
    marcador.classList.toggle('muy-largo', letras > 40);
  }

  // El alumno del panel puede no ser el actual (ficha en revisión). Con null queda vacío
  // y desactivado: no hay de quién tomar notas.
  function pintarNotas({ lista, notas }, numero) {
    const hayAlumno = numero !== null;
    const nombre = hayAlumno ? nombreAlumno(numero, lista) : '';
    const { texto, nota } = hayAlumno ? notasDeAlumno(notas, numero) : { texto: '', nota: null };

    const titulo = porId('titulo-notas');
    titulo.textContent = hayAlumno ? `${dosCifras(numero)} · ${nombre}` : '';
    titulo.hidden = !hayAlumno;
    titulo.classList.toggle('muy-largo', longitud(nombre) > 40);

    porId('campo-notas').value = texto;
    porId('campo-nota').value = nota === null ? '' : String(nota).replace('.', ',');
    // Los campos recién repintados no avisan de nada: «Guardado» solo sale tras un guardado real.
    pintarAvisoNotas({ guardado: false, notaValida: true });
    activarNotas(hayAlumno);
  }

  // El aviso comparte hueco con el de las notas. El fallo se recuerda aquí para que
  // ningún repintado lo borre: solo lo quita una escritura que vuelva a funcionar.
  let falloAlGuardar = false;
  let avisoDeNotas = { guardado: false, notaValida: true };

  const TEXTO_FALLO = 'No se ha podido guardar';

  // Los avisos son role="status": solo se tocan si cambian, para no repetir el anuncio en cada tecla.
  function escribirAviso(aviso, texto) {
    if (aviso.textContent !== texto) aviso.textContent = texto;
  }

  // Un fallo pesa más que una nota no válida, y esta más que un guardado: nada debe taparlos.
  function pintarTextoAviso() {
    const aviso = porId('estado-guardado');
    const { guardado, notaValida } = avisoDeNotas;
    const texto = falloAlGuardar ? TEXTO_FALLO
      : !notaValida ? 'Nota no válida' : guardado ? '✓ Guardado' : '';
    escribirAviso(aviso, texto);
    // Con el panel oculto, el fallo se dice en la cabecera.
    escribirAviso(porId('aviso-cabecera'), falloAlGuardar && porId('panel-notas').hidden ? TEXTO_FALLO : '');
    aviso.classList.toggle('no-valida', !falloAlGuardar && !notaValida);
    aviso.classList.toggle('fallo', falloAlGuardar);
  }

  function pintarAvisoNotas({ guardado, notaValida }) {
    avisoDeNotas = { guardado, notaValida };
    pintarTextoAviso();
    porId('campo-nota').setAttribute('aria-invalid', String(!notaValida));
  }

  function pintarFalloGuardado(fallo) {
    falloAlGuardar = fallo;
    pintarTextoAviso();
  }

  function activarNotas(activas) {
    for (const id of ['campo-notas', 'campo-nota', 'boton-devolver', 'boton-guardar']) {
      porId(id).disabled = !activas;
    }
  }

  // Durante el giro el panel aún enseña al alumno anterior: no se puede actuar sobre él.
  const bloquearNotas = () => activarNotas(false);

  // `hidden` lo quita también al lector de pantalla. Repintar el resto no lo toca.
  function pintarPanelNotas(oculto) {
    porId('panel-notas').hidden = oculto;
    porId('boton-notas').textContent = oculto ? 'Mostrar notas' : 'Ocultar notas';
    // Sin panel no hay dónde revisar: las fichas se desactivan sin repintarlas.
    for (const ficha of porId('fichas-orden').children) {
      if (ficha.type === 'button') ficha.disabled = oculto;
    }
    pintarTextoAviso();
  }

  // Solo quien ya presentó es botón; en los demás el estado se dice con texto oculto.
  function crearFicha(numero, estado) {
    const cifras = dosCifras(numero);
    const esActual = numero === estado.actual;
    const yaPresento = !esActual && estado.bombo.orden.includes(numero);

    const ficha = document.createElement(yaPresento ? 'button' : 'span');
    ficha.className = `ficha ${esActual ? 'ahora' : yaPresento ? 'ya' : 'bombo'}`;
    ficha.textContent = cifras;
    if (yaPresento) {
      ficha.type = 'button';
      // Al repintar con las notas ocultas tiene que nacer ya sin poder pulsarse.
      ficha.disabled = porId('panel-notas').hidden;
      ficha.value = String(numero);
      ficha.setAttribute('aria-label', `${cifras}, ya presentó`);
      return ficha;
    }
    if (esActual) ficha.setAttribute('aria-current', 'true');
    const oculto = document.createElement('span');
    oculto.className = 'oculto';
    oculto.textContent = esActual ? ', ahora' : ', en el bombo';
    ficha.append(oculto);
    return ficha;
  }

  function pintarPantalla(estado) {
    const { numeros } = estado.bombo;
    const tresRodillos = numeros.some((numero) => numero > 99);
    // Tres rodillos solo tienen estilos en modo denso, aunque la lista sea corta.
    document.querySelector('.app').classList.toggle('densa', numeros.length >= 18 || tresRodillos);

    porId('campo-alumnos').value = String(numeros.length);
    pintarRodillos(estado.actual ?? 0, tresRodillos);
    const { quedan, total } = contarBombo(estado.bombo);
    // Mientras presenta el último aún no ha terminado: se sigue viendo su nombre.
    const terminado = quedan === 0 && estado.actual === null;
    pintarMarcador(estado.actual === null ? null : nombreAlumno(estado.actual, estado.lista), terminado);
    porId('ayuda-tirar').hidden = terminado;
    porId('boton-exportar-final').hidden = !terminado;

    porId('contador-quedan').textContent = `${quedan}/${total}`;
    for (const id of ['boton-tirar', 'boton-palanca']) porId(id).disabled = quedan === 0;

    pintarNotas(estado, estado.actual);
    porId('fichas-orden').replaceChildren(...numeros.map((numero) => crearFicha(numero, estado)));
  }

  Object.assign(globalThis.Presentaperras, {
    pintarPantalla, pintarNotas, pintarDigito, pintarAvisoNotas, pintarFalloGuardado, bloquearNotas,
    pintarPanelNotas,
  });
})();
