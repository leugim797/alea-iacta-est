// Plantilla de la lógica: la función envolvente evita que los nombres choquen
// entre scripts clásicos, que comparten el ámbito global.
(function () {
  // `lista` es un objeto número -> nombre, p. ej. { 7: 'Ana Pérez' }.
  // Se guarda tal cual como JSON; sin lista puede ser undefined o null.
  function nombreAlumno(numero, lista) {
    if (lista && Object.hasOwn(lista, numero)) return lista[numero];
    return `Alumno ${numero}`;
  }

  const ALUMNOS_POR_DEFECTO = 17;

  // Solo cifras: Number() daría por buenos '1e3', true o ''. Devuelve null si
  // se rechaza, para que quien llama conserve el valor que ya tenía.
  function leerNumeroAlumnos(valor) {
    if (typeof valor !== 'number' && typeof valor !== 'string') return null;
    const cifras = String(valor).trim();
    const numero = Number(cifras);
    return /^\d+$/.test(cifras) && Number.isSafeInteger(numero) && numero >= 1 ? numero : null;
  }

  // Topes de la clase: cuántos alumnos caben y qué número puede llevar uno de una lista.
  const MAX_ALUMNOS = 120;
  const MAX_NUMERO_LISTA = 999;

  // Aparte de leerNumeroAlumnos, que también lee números de lista y claves guardadas.
  function leerTotalAlumnos(valor) {
    const numero = leerNumeroAlumnos(valor);
    return numero !== null && numero <= MAX_ALUMNOS ? numero : null;
  }

  // El CSV entrecomilla las celdas con comas y duplica sus comillas.
  function limpiarCelda(celda) {
    const texto = celda.trim();
    const entrecomillada = /^"(.*)"$/.exec(texto);
    return entrecomillada ? entrecomillada[1].replaceAll('""', '"').trim() : texto;
  }

  // No se para en el primer fallo: devuelve las líneas buenas y todas las
  // erróneas (numeradas desde 1) para poder corregirlas de una vez.
  function importarLista(textoPegado) {
    const lista = {};
    const errores = [];

    textoPegado.split(/\r\n|\r|\n/).forEach((texto, indice) => {
      if (texto.trim() === '') return;

      // El tabulador manda: así un nombre pegado de Excel puede llevar comas.
      const separador = texto.includes('\t') ? '\t' : ',';
      let [celdaNumero, ...resto] = texto.split(separador);
      // Las hojas de cálculo dejan columnas vacías al final: no son parte del nombre.
      while (resto.length > 0 && resto.at(-1).trim() === '') resto.pop();
      // Una línea de una sola celda que no es un número es un nombre suelto.
      if (resto.length === 0 && leerNumeroAlumnos(celdaNumero) === null) {
        resto = [celdaNumero];
        celdaNumero = '';
      }
      // Las comas de más son parte del nombre; los tabuladores de más, columnas.
      const nombre = limpiarCelda(resto.join(separador).trim());
      const cifras = limpiarCelda(celdaNumero);
      const numero = leerNumeroAlumnos(cifras);

      let motivo = null;
      if (cifras === '') motivo = 'sin número';
      else if (numero === null) motivo = 'número no válido';
      else if (numero > MAX_NUMERO_LISTA) motivo = `número mayor que ${MAX_NUMERO_LISTA}`;
      else if (nombre === '') motivo = 'sin nombre';
      else if (nombre.includes('\t')) motivo = 'sobran columnas';
      else if (Object.hasOwn(lista, numero)) motivo = 'número repetido';

      if (motivo) errores.push({ linea: indice + 1, texto, motivo });
      else lista[numero] = nombre;
    });

    return { lista, errores };
  }

  // Cada archivo añade lo suyo sin pisar lo que expusieron los anteriores.
  const funciones = {
    nombreAlumno, ALUMNOS_POR_DEFECTO, MAX_ALUMNOS, leerNumeroAlumnos, leerTotalAlumnos, importarLista,
  };
  globalThis.Presentaperras = Object.assign(globalThis.Presentaperras || {}, funciones);
  // En Node (pruebas) se exporta solo lo de este archivo.
  if (typeof module !== 'undefined') module.exports = funciones;
})();
