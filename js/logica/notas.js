// Función envolvente: los scripts clásicos comparten el ámbito global.
(function () {
  // En el navegador, alumnos.js y bombo.js tienen que cargarse antes que este archivo.
  const { reiniciarBombo } =
    typeof module !== 'undefined' ? require('./bombo.js') : globalThis.Presentaperras;

  // `notas` es un objeto número -> { texto, nota }, con nota numérica o null.
  // Va aparte del bombo: así devolver a un alumno no toca sus notas.
  // Ninguna función modifica el objeto que recibe.
  function notasDeAlumno(notas, numero) {
    return Object.hasOwn(notas, numero) ? { ...notas[numero] } : { texto: '', nota: null };
  }

  // Solo cifras con coma o punto decimal: Number() daría por buenos '1e3' o ''.
  // Devuelve null si se rechaza (incluidos los negativos).
  function leerNota(valor) {
    if (typeof valor !== 'number' && typeof valor !== 'string') return null;
    const cifras = String(valor).trim().replace(',', '.');
    const numero = Number(cifras);
    return /^\d+(\.\d+)?$/.test(cifras) && Number.isFinite(numero) ? numero : null;
  }

  // Un alumno sin texto ni nota no se guarda: «sin notas» tiene una sola forma.
  function conDatos(notas, numero, datos) {
    const nuevas = { ...notas, [numero]: datos };
    if (datos.texto === '' && datos.nota === null) delete nuevas[numero];
    return nuevas;
  }

  function guardarTexto(notas, numero, texto) {
    return conDatos(notas, numero, { ...notasDeAlumno(notas, numero), texto });
  }

  // Vaciar el campo quita la nota. Un valor no válido devuelve el mismo objeto
  // recibido: se conserva la nota anterior y quien llama puede detectar el rechazo.
  function guardarNota(notas, numero, valor) {
    const vacio = String(valor).trim() === '';
    const nota = vacio ? null : leerNota(valor);
    if (!vacio && nota === null) return notas;
    return conDatos(notas, numero, { ...notasDeAlumno(notas, numero), nota });
  }

  // Las notas solo se borran si se pide expresamente con `true`.
  function reiniciarSesion(bombo, notas, borrarNotas = false) {
    return { bombo: reiniciarBombo(bombo), notas: borrarNotas === true ? {} : notas };
  }

  // Cada archivo añade lo suyo sin pisar lo que expusieron los anteriores.
  const funciones = { notasDeAlumno, leerNota, guardarTexto, guardarNota, reiniciarSesion };
  globalThis.Presentaperras = Object.assign(globalThis.Presentaperras || {}, funciones);
  // En Node (pruebas) se exporta solo lo de este archivo.
  if (typeof module !== 'undefined') module.exports = funciones;
})();
