// Función envolvente: los scripts clásicos comparten el ámbito global.
(function () {
  // En el navegador, alumnos.js tiene que cargarse antes que este archivo.
  const { ALUMNOS_POR_DEFECTO } =
    typeof module !== 'undefined' ? require('./alumnos.js') : globalThis.Presentaperras;

  // La lista manda: sus números pueden no ser consecutivos. Sin ella, del 1 al total.
  // Quien llama valida antes el total con leerNumeroAlumnos.
  function numerosDeAlumnos(numeroAlumnos = ALUMNOS_POR_DEFECTO, lista) {
    const numerosDeLista = Object.keys(lista || {}).map(Number);
    if (numerosDeLista.length > 0) return numerosDeLista.sort((a, b) => a - b);
    return Array.from({ length: numeroAlumnos }, (hueco, indice) => indice + 1);
  }

  // El estado solo guarda participantes y orden de salida: lo que queda se calcula,
  // así no pueden contradecirse. Ninguna función modifica el estado que recibe.
  function crearBombo(numeros = numerosDeAlumnos()) {
    return { numeros: [...numeros], orden: [] };
  }

  function numerosEnBombo({ numeros, orden }) {
    return numeros.filter((numero) => !orden.includes(numero));
  }

  // `azar` devuelve un valor en [0, 1), como Math.random. Con el bombo vacío
  // el número es null y no se consume azar.
  function sortear(estado, azar) {
    const restantes = numerosEnBombo(estado);
    if (restantes.length === 0) return { estado, numero: null };
    const numero = restantes[Math.floor(azar() * restantes.length)];
    return { estado: { ...estado, orden: [...estado.orden, numero] }, numero };
  }

  // Al salir del orden vuelve solo al bombo; si no había salido, no cambia nada.
  function devolverAlBombo(estado, numero) {
    return { ...estado, orden: estado.orden.filter((presentado) => presentado !== numero) };
  }

  function reiniciarBombo(estado) {
    return crearBombo(estado.numeros);
  }

  // Para el contador «Quedan X/Y».
  function contarBombo(estado) {
    return { quedan: numerosEnBombo(estado).length, total: estado.numeros.length };
  }

  // Cada archivo añade lo suyo sin pisar lo que expusieron los anteriores.
  const funciones = {
    numerosDeAlumnos, crearBombo, numerosEnBombo, sortear, devolverAlBombo, reiniciarBombo, contarBombo,
  };
  globalThis.Presentaperras = Object.assign(globalThis.Presentaperras || {}, funciones);
  // En Node (pruebas) se exporta solo lo de este archivo.
  if (typeof module !== 'undefined') module.exports = funciones;
})();
