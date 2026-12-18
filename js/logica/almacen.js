// Función envolvente: los scripts clásicos comparten el ámbito global.
(function () {
  // En el navegador, alumnos.js y bombo.js tienen que cargarse antes que este archivo.
  const { ALUMNOS_POR_DEFECTO, leerNumeroAlumnos, numerosDeAlumnos, crearBombo } =
    typeof module !== 'undefined'
      ? { ...require('./alumnos.js'), ...require('./bombo.js') }
      : globalThis.Presentaperras;

  const CLAVE_ALMACEN = 'presentaperras';
  const CLAVE_COPIA = 'presentaperras-copia';
  const CLAVE_NOTAS_OCULTAS = 'presentaperras-notas-ocultas';
  const CLAVE_SILENCIO = 'presentaperras-silencio';

  // `actual` va aparte: `orden` no dice si hay un alumno en pantalla.
  // Sin lista es null y no undefined, que JSON perdería.
  function estadoInicial() {
    return {
      numeroAlumnos: ALUMNOS_POR_DEFECTO,
      lista: null,
      bombo: crearBombo(numerosDeAlumnos(ALUMNOS_POR_DEFECTO)),
      notas: {},
      actual: null,
    };
  }

  // Comprobaciones de forma: lo guardado puede venir editado, cortado o de otra versión.
  function esObjeto(valor) {
    return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
  }

  // Cada clave es un número de alumno escrito de una sola forma ('7', no '07').
  function esMapaPorAlumno(mapa, esDatoValido) {
    return esObjeto(mapa) && Object.entries(mapa).every(
      ([clave, dato]) => String(leerNumeroAlumnos(clave)) === clave && esDatoValido(dato),
    );
  }

  function esNombre(nombre) {
    return typeof nombre === 'string' && nombre.trim() !== '';
  }

  function sonNotasDeUnAlumno(datos) {
    return esObjeto(datos) && typeof datos.texto === 'string' &&
      (datos.nota === null || (Number.isFinite(datos.nota) && datos.nota >= 0));
  }

  function esBombo(bombo, numeroAlumnos, lista) {
    if (!esObjeto(bombo) || !Array.isArray(bombo.numeros) || !Array.isArray(bombo.orden)) return false;
    // Sin lista se mira antes la longitud: un total disparatado no debe llegar a generar los números.
    const sinLista = Object.keys(lista || {}).length === 0;
    if (sinLista && bombo.numeros.length !== numeroAlumnos) return false;
    const esperados = numerosDeAlumnos(numeroAlumnos, lista);
    return bombo.numeros.length === esperados.length &&
      esperados.every((numero, indice) => bombo.numeros[indice] === numero) &&
      new Set(bombo.orden).size === bombo.orden.length &&
      bombo.orden.every((numero) => bombo.numeros.includes(numero));
  }

  // Las notas de números que ya no participan se admiten: rechazarlas perdería la sesión.
  function esEstado(estado) {
    if (!esObjeto(estado)) return false;
    const { numeroAlumnos, lista, bombo, notas, actual } = estado;
    return Number.isSafeInteger(numeroAlumnos) && numeroAlumnos >= 1 &&
      (lista === null || esMapaPorAlumno(lista, esNombre)) &&
      esBombo(bombo, numeroAlumnos, lista) &&
      esMapaPorAlumno(notas, sonNotasDeUnAlumno) &&
      (actual === null || bombo.orden.includes(actual));
  }

  // El estado que contiene un texto guardado, o null si no es válido.
  function leerEstado(texto) {
    try {
      const estado = JSON.parse(texto);
      return esEstado(estado) ? estado : null;
    } catch {
      return null;
    }
  }

  // Nunca lanza: sin dato, con el almacén bloqueado o con algo corrupto se empieza de cero.
  // Lo que no es válido puede tener aún notas: se copia tal cual y se avisa con
  // `alDescartar({ copiado })`; `copiado` es false si no se ha podido hacer la copia.
  function cargarEstado(almacen, alDescartar) {
    let texto;
    try {
      texto = almacen.getItem(CLAVE_ALMACEN);
    } catch {
      return estadoInicial();
    }
    if (!texto) return estadoInicial();
    const estado = leerEstado(texto);
    if (estado) return estado;

    let copiado = true;
    try {
      almacen.setItem(CLAVE_COPIA, texto);
    } catch {
      copiado = false;
    }
    if (alDescartar) alDescartar({ copiado });
    return estadoInicial();
  }

  // Devuelve si se ha guardado. Se valida lo que saldría del JSON (NaN pasa a null,
  // por ejemplo) para no machacar una sesión buena con algo que luego no se podría cargar.
  function guardarEstado(almacen, estado) {
    try {
      const texto = JSON.stringify(estado);
      if (!esEstado(JSON.parse(texto))) return false;
      // Un original no válido solo se sobrescribe con su copia hecha: si falla, no se guarda.
      const anterior = almacen.getItem(CLAVE_ALMACEN);
      if (anterior && !leerEstado(anterior)) almacen.setItem(CLAVE_COPIA, anterior);
      almacen.setItem(CLAVE_ALMACEN, texto);
      return true;
    } catch {
      return false;
    }
  }

  // La preferencia de ocultar las notas va en su clave: no forma parte de la sesión.
  // Si el almacén falla, se ven las notas y simplemente no se recuerda.
  function leerNotasOcultas(almacen) {
    try {
      return almacen.getItem(CLAVE_NOTAS_OCULTAS) === 'true';
    } catch {
      return false;
    }
  }

  function guardarNotasOcultas(almacen, ocultas) {
    try {
      almacen.setItem(CLAVE_NOTAS_OCULTAS, String(ocultas));
    } catch {
      // Es solo una comodidad: no hay nada que avisar.
    }
  }

  // El silencio, igual que las notas ocultas. Si el almacén falla, hay sonido.
  function leerSilencio(almacen) {
    try {
      return almacen.getItem(CLAVE_SILENCIO) === 'true';
    } catch {
      return false;
    }
  }

  function guardarSilencio(almacen, silenciado) {
    try {
      almacen.setItem(CLAVE_SILENCIO, String(silenciado));
    } catch {
      // Es solo una comodidad: no hay nada que avisar.
    }
  }

  // Cada archivo añade lo suyo sin pisar lo que expusieron los anteriores.
  const funciones = {
    CLAVE_ALMACEN, CLAVE_COPIA, CLAVE_NOTAS_OCULTAS, estadoInicial, cargarEstado, guardarEstado,
    leerNotasOcultas, guardarNotasOcultas, CLAVE_SILENCIO, leerSilencio, guardarSilencio,
  };
  globalThis.Presentaperras = Object.assign(globalThis.Presentaperras || {}, funciones);
  // En Node (pruebas) se exporta solo lo de este archivo.
  if (typeof module !== 'undefined') module.exports = funciones;
})();
