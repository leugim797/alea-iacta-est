// Función envolvente: los scripts clásicos comparten el ámbito global.
(function () {
  // En el navegador, alumnos.js, bombo.js y notas.js tienen que cargarse antes que este archivo.
  const { nombreAlumno, numerosEnBombo, notasDeAlumno } =
    typeof module !== 'undefined'
      ? { ...require('./alumnos.js'), ...require('./bombo.js'), ...require('./notas.js') }
      : globalThis.Presentaperras;

  // Lo que en el texto libre abriría un encabezado (con # o subrayado con = o -) o un bloque
  // que se tragaría el resto del archivo (código o HTML), también dentro de citas y listas.
  const MARCA_QUE_ROMPE = /^((?:\s|>|(?:[-+*]|\d{1,9}[.)])(?=\s))*)(#|```|~~~|<|(?:=+|-+)\s*$)/;

  function dosCifras(numero) {
    return String(numero).padStart(2, '0');
  }

  function tituloAlumno(numero, lista) {
    return `${dosCifras(numero)} · ${nombreAlumno(numero, lista)}`;
  }

  // Nota (si la hay) y texto de un alumno; sin datos no devuelve ninguna línea.
  function lineasDeNotas(notas, numero) {
    const { texto, nota } = notasDeAlumno(notas, numero);
    const lineas = nota === null ? [] : [`Nota: ${String(nota).replace('.', ',')}`];
    if (texto.trim() === '') return lineas;
    // Solo se recortan las líneas en blanco de los extremos: la sangría es del profesor.
    const escrito = texto.replace(/^(\s*[\r\n])+/, '').trimEnd();
    return lineas.concat(
      escrito.split(/\r\n|\r|\n/).map((linea) => linea.replace(MARCA_QUE_ROMPE, '$1\\$2')),
    );
  }

  // La sangría mantiene las notas dentro del elemento de su alumno; la línea en blanco
  // evita que Markdown las junte en el mismo renglón que el nombre.
  function elementoDeLista(numero, { lista, notas }) {
    const detalle = lineasDeNotas(notas, numero).map((linea) => (linea === '' ? '' : `  ${linea}`));
    const nombre = `- ${tituloAlumno(numero, lista)}`;
    return detalle.length === 0 ? [nombre] : [nombre, '', ...detalle];
  }

  // `fecha` es un Date inyectado y se lee en hora local: la de la clase.
  // `estado` es el de almacen.js.
  function exportarSesion(estado, fecha) {
    const { bombo, lista, notas } = estado;
    const anio = fecha.getFullYear();
    const mes = dosCifras(fecha.getMonth() + 1);
    const dia = dosCifras(fecha.getDate());

    const lineas = [
      `# Presentaciones — ${dia}/${mes}/${anio}`,
      `Alumnos: ${bombo.numeros.length} · Presentaron: ${bombo.orden.length}`,
    ];
    bombo.orden.forEach((numero, indice) => {
      lineas.push('', `## ${indice + 1}. ${tituloAlumno(numero, lista)}`, ...lineasDeNotas(notas, numero));
    });

    const sinPresentar = numerosEnBombo(bombo);
    if (sinPresentar.length > 0) {
      lineas.push('', '## Sin presentar', ...sinPresentar.flatMap((numero) => elementoDeLista(numero, estado)));
    }

    // Tras cambiar de lista puede haber notas de números que ya no participan: no deben perderse.
    const fueraDeLista = Object.keys(notas)
      .map(Number)
      .filter((numero) => !bombo.numeros.includes(numero) && lineasDeNotas(notas, numero).length > 0)
      .sort((uno, otro) => uno - otro);
    if (fueraDeLista.length > 0) {
      lineas.push('', '## Notas de números fuera de la lista',
        ...fueraDeLista.flatMap((numero) => elementoDeLista(numero, estado)));
    }

    return { nombreArchivo: `presentaciones-${anio}-${mes}-${dia}.md`, texto: `${lineas.join('\n')}\n` };
  }

  // Cada archivo añade lo suyo sin pisar lo que expusieron los anteriores.
  const funciones = { exportarSesion };
  globalThis.Presentaperras = Object.assign(globalThis.Presentaperras || {}, funciones);
  // En Node (pruebas) se exporta solo lo de este archivo.
  if (typeof module !== 'undefined') module.exports = funciones;
})();
