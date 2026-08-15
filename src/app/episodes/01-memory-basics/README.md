# Episodio 01 — ¿Qué es un memory leak?

## Objetivo

Comprender la diferencia entre asignación de memoria, garbage collection,
crecimiento temporal de memoria y un memory leak real, antes de tocar
cualquier API de limpieza específica de Angular. Este episodio establece
el modelo mental sobre el que se construye el resto del curso: **¿qué
mantiene vivo a este objeto?**

## Concepto

- Referencias de JavaScript y alcanzabilidad (reachability)
- Garbage collection
- Tiempo de vida de un objeto
- Crecimiento temporal de memoria vs. objetos retenidos vs. memory leaks reales

Este episodio intencionalmente no usa subscriptions de RxJS ni ninguna API
de limpieza del ciclo de vida de Angular (`ngOnDestroy`,
`takeUntilDestroyed`, `DestroyRef`). Esas se cubren desde el Episodio 02
en adelante. Aquí, el mecanismo es puramente referencias de objetos de
JavaScript.

## La demostración

La página expone dos paneles independientes:

- **Objetos liberables** — al hacer clic en "Asignar objetos" se agregan
  lotes de objetos `MemoryBlock` a un campo propiedad de este componente
  (`releasableBlocks`). Al hacer clic en "Liberar referencia" se vacía ese
  campo. Como el array solo era alcanzable a través de la instancia del
  componente, los objetos se vuelven recolectables en cuanto se borra la
  referencia.
- **Objetos retenidos** — al hacer clic en "Asignar objetos" se agregan
  objetos del mismo tipo a `retainedStore`, un array declarado a nivel de
  módulo, fuera del componente. Este array no desaparece cuando el
  componente se destruye ni cuando se limpian sus propios campos — los
  objetos permanecen alcanzables, y por lo tanto en memoria, hasta que
  `retainedStore` se borra explícitamente.

Ambos paneles usan un tamaño de lote fijo por clic (25 objetos, cada uno
con un array numérico de 20.000 elementos) para que la demostración sea
determinista y no dependa de timers ni de tiempos de ejecución.

## Pasos de reproducción

1. Abre este episodio con Chrome DevTools conectado.
2. Abre el panel Memory y toma una heap snapshot con la etiqueta "start".
3. Haz clic varias veces en "Asignar objetos" dentro de Objetos
   liberables.
4. Haz clic en "Liberar referencia" y luego usa el control "Collect
   garbage" del panel Memory.
5. Toma una segunda heap snapshot y compárala con "start".
6. Repite la misma secuencia con el panel Objetos retenidos, pero haz
   clic en "Borrar referencia de retención" solo cuando quieras reiniciar
   la demostración.

## Observación esperada en DevTools

- Después de liberar la referencia y ejecutar garbage collection, una
  comparación de snapshots debería mostrar que las instancias de
  `MemoryBlock` del panel "Objetos liberables" desaparecieron (o se
  redujeron a lo que se haya asignado en ese momento) — no estaban
  retenidas en ningún otro lugar.
- Después de asignar "Objetos retenidos" y ejecutar garbage collection,
  las instancias de `MemoryBlock` agregadas a `retainedStore` siguen
  presentes en la snapshot, porque `retainedStore` todavía las
  referencia.
- Este documento intencionalmente no indica cantidades exactas de objetos
  ni cifras en megabytes. Compara las snapshots tú mismo y lee los
  números reales que reporta Chrome; no asumas cifras a partir de la
  documentación.

## Causa raíz

Ambos paneles asignan el mismo tipo de objeto. La diferencia está
completamente en las referencias: un objeto permanece en memoria mientras
algo alcanzable desde un GC root siga apuntando a él, sin importar si el
componente que lo creó todavía existe.

- "Objetos liberables" está referenciado únicamente por
  `this.releasableBlocks`, un campo de la instancia del componente.
  Limpiar ese campo (o destruir el componente) elimina el único camino
  hacia esos objetos.
- "Objetos retenidos" está referenciado por `retainedStore`, un array a
  nivel de módulo. Los bindings a nivel de módulo viven durante todo el
  tiempo de vida del módulo de JavaScript, independientemente del ciclo
  de vida de un componente en particular — por lo que esta referencia no
  desaparece cuando el componente lo hace.

## Por qué Angular no lo corrige automáticamente

La change detection y el ciclo de vida de los componentes de Angular no
tienen ninguna relación con la alcanzabilidad (reachability) de
JavaScript. Destruir un componente lo elimina del árbol de componentes y
llama a `ngOnDestroy`, pero no inspecciona —ni puede inspeccionar—
estado arbitrario a nivel de módulo para decidir que parte de él debería
limpiarse. Si el código de la aplicación mantiene una referencia en un
lugar que Angular no controla, Angular no tiene forma de saber que esa
referencia ya no es deseada.

## Solución

Aquí no hay nada específico de Angular que corregir. La solución general
que aplica a todos los episodios de leaks que siguen es la misma:
**eliminar la referencia que ya no debería existir.** En este episodio,
eso es exactamente lo que hace "Borrar referencia de retención" sobre
`retainedStore`.

## Verificación

1. Toma una heap snapshot antes de asignar cualquier objeto retenido.
2. Haz clic en "Asignar objetos" dentro de Objetos retenidos y toma otra
   snapshot.
3. Ejecuta garbage collection y toma una tercera snapshot sin borrar la
   referencia de retención: los objetos deberían seguir presentes.
4. Haz clic en "Borrar referencia de retención", ejecuta garbage
   collection de nuevo y toma una cuarta snapshot: los objetos deberían
   haber desaparecido.
5. Usa la vista de comparación de snapshots para confirmar el número de
   instancias de `MemoryBlock` en lugar de confiar solo en los
   contadores de la página.

## Conclusión clave

Un memory leak no es "la memoria subió". Un memory leak es un objeto que
permanece alcanzable cuando ya no debería serlo. La alcanzabilidad, no el
tamaño de memoria, es la pregunta que hay que responder primero — y es la
pregunta a la que vuelve cada episodio posterior del curso.
