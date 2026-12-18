# Alea iacta est

Una tragaperras para sortear en clase quién presenta su práctica. Mientras el alumno presenta, el profesor apunta sus notas, y al final las exporta todas a un archivo `.md`.

**Probarla en el navegador:** https://leugim797.github.io/alea-iacta-est/ (pensada para ordenador y para proyectarse en clase).

Qué hace:

- Sortea entre los alumnos con una tragaperras animada (botón, palanca o barra espaciadora) y nadie sale dos veces, salvo que se le devuelva al bombo.
- Deja escribir notas de corrección y una nota numérica para cada alumno; se guardan mientras escribes.
- Muestra el orden del día: quién presenta, quién ya ha presentado y quién sigue en el bombo.
- Permite importar la lista de clase pegándola desde Excel o como CSV. En `ejemplos/` hay listas de prueba con nombres inventados.
- Exporta un `.md` con las presentaciones en orden, las notas y quién queda sin presentar.
- Las notas se pueden ocultar con un botón o con la tecla H, para cuando la pantalla está proyectada.

Todo se guarda en el propio navegador (localStorage): no hay cuentas ni servidor y ningún dato sale del ordenador.

Hecha con HTML, CSS y JavaScript, sin librerías.

## Créditos

Tipografías [Bungee y Bungee Shade](https://github.com/djrrb/Bungee), licencia SIL Open Font License 1.1 (incluida en `fuentes/`).

Más trabajos en mi portfolio: https://leugim797.github.io/
