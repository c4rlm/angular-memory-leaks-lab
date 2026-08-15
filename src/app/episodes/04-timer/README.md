# Episodio 04 — Memory Leak de timer

## Objetivo

Comprender cómo un timer como `setInterval()` puede sobrevivir a un
componente de Angular y retener el estado de su callback después de que
el componente haya sido destruido. La pregunta central de este episodio,
como la de todo el curso, es:

> ¿Quién es dueño del timer, y cuándo se detiene ese timer?

El estudiante debe salir de este episodio entendiendo que un timer es un
recurso externo con su propio ciclo de vida, gestionado por el
navegador, no por Angular.

## Concepto

- `setInterval()` vs. `setTimeout()`
- Limpiar timers con `clearInterval()`
- Callback (la función que el timer invoca) vs. estado del componente que
  ese callback captura
- Ciclo de vida del componente vs. garbage collection — dos cosas
  distintas

**Distinción importante:** `setTimeout()` se dispara una sola vez y
luego el navegador libera su referencia al callback por sí solo.
`setInterval()` es distinto: sigue disparándose indefinidamente, una y
otra vez, hasta que algo llama explícitamente a `clearInterval()` con el
id correcto. Por eso olvidar limpiar un `setInterval()` es
particularmente peligroso: no se trata de una referencia que desaparece
sola después de una ejecución, sino de una referencia que se mantiene
viva para siempre.

A diferencia de los episodios anteriores, este no usa ningún servicio ni
objetivo global de larga vida (`LiveTicksService`, `window`). Aquí el
propio componente crea el timer con `setInterval()`; el componente es
tanto quien lo origina como quien debería ser responsable de detenerlo.

## La demostración

Dos rutas alojan dos componentes que, al hacer clic en "Iniciar timer",
llaman a `setInterval()` y guardan el id devuelto:

- **`TimerLeakComponent`** (`/episodes/04-timer`) guarda el id en
  `this.intervalId`, pero nunca llama a `clearInterval()` — ni siquiera
  cuando Angular destruye el componente.
- **`TimerFixedComponent`** (`/episodes/04-timer/fixed`) hace lo mismo,
  pero implementa `OnDestroy` y llama a
  `clearInterval(this.intervalId)` con el mismo id.

El timer de cada instancia es local a esa instancia: iniciar el timer en
una página y navegar fuera no afecta a otras instancias. Esto es
intencional — demuestra que un componente puede generar su propio leak
sin depender de ningún productor compartido.

Ambas páginas muestran un contador de "ticks" en vivo para su propia
instancia y un **Registro de actividad** compartido que registra la
creación del timer, cada tick y (en la versión con el leak) la
destrucción — a lo largo de las navegaciones. Como el registro se
almacena a nivel de módulo, no en el componente, sobrevive a navegar
fuera y volver, por lo que se puede ver si el timer de una instancia
antigua y ya destruida sigue generando ticks después de que ya se creó
una nueva instancia. **Este registro es solo educativo — un indicio
fuerte, no una prueba.** Un contador que sigue cambiando es evidencia de
que el timer sigue activo, pero por sí solo no es prueba de un memory
leak. La prueba está en Chrome DevTools.

## Reproducción

1. Abre `/episodes/04-timer` (la implementación con el leak) con Chrome
   DevTools conectado y selecciona el panel **Memory**.
2. Toma una heap snapshot de referencia.
3. Haz clic en "Iniciar timer" para arrancar el `setInterval` de esta
   instancia.
4. Observa el contador de ticks durante unos segundos para confirmar que
   el timer está activo.
5. Haz clic en "Navegar fuera (Home)", espera un momento y luego usa la
   barra de navegación superior para volver al Episodio 04.
6. Repite los pasos anteriores varias veces: crea una nueva instancia y
   arranca su timer en cada vuelta.
7. Lee el Registro de actividad — los ticks registrados para una
   instancia anterior después de haber navegado fuera de ella merecen
   una mirada más de cerca.
8. Usa "Collect garbage" en el panel Memory y luego toma otra heap
   snapshot.
9. Compara las dos snapshots.

## Observación esperada en DevTools

- Al filtrar una snapshot por nombre de clase (`TimerLeakComponent`)
  después de varios ciclos de iniciar el timer, navegar fuera, volver y
  una garbage collection forzada, deberías ver más de una instancia
  retenida — incluidas instancias con el timer todavía iniciado de
  visitas anteriores que deberían haberse recolectado.
- Al seleccionar una de esas instancias retenidas e inspeccionar su
  panel de **Retainers**, deberías ver un camino que lleva de regreso a
  través del callback del timer hasta la instancia del componente.
- Al repetir los mismos pasos en `/episodes/04-timer/fixed` deberías ver
  que las instancias antiguas desaparecen después de suficientes idas y
  vueltas y una garbage collection forzada.

Este documento intencionalmente no indica cantidades exactas de objetos
ni cifras en megabytes, ni afirma un incremento de memoria específico. Un
contador de ticks que sigue subiendo demuestra que el timer sigue
activo, no que exista un memory leak — para eso hace falta inspeccionar
la heap snapshot real y confirmar que instancias antiguas siguen siendo
alcanzables.

## Causa raíz

Mientras un intervalo esté activo, el navegador mantiene una referencia
a su función de callback en su tabla interna de timers, y la invoca en
cada tick. Esa referencia no depende de si el componente que creó el
timer sigue existiendo — depende únicamente de si `clearInterval()` se
llamó con el id correcto.

El callback pasado a `setInterval()` es una función flecha definida
dentro de `startTimer()`, así que captura `this` —la instancia del
componente— por closure. Mientras el navegador mantenga ese callback
registrado en su tabla de timers, el callback —y todo lo alcanzable
desde él, incluida la instancia del componente— permanece alcanzable.

## Referencia de retención

Conceptualmente, la relación es:

```
setInterval()
    ↓
callback del timer
    ↓
closure/referencia relacionada con el componente
    ↓
componente destruido
    ↓
el timer sigue activo
    ↓
la referencia permanece alcanzable
```

Esto describe la forma de la relación tal como la implementa este
episodio, no una transcripción literal de la retaining path de Chrome
DevTools. Los nombres exactos que Chrome usa internamente para
representar los timers activos pueden variar entre versiones del
navegador. Verifica el camino real en el panel Retainers de tu propia
snapshot en lugar de confiar solo en esta descripción.

## Ciclo de vida

- El componente se crea cuando el router activa su ruta.
- Al hacer clic en "Iniciar timer", `startTimer()` llama a
  `setInterval()` y guarda el id devuelto.
- El estudiante navega fuera; el router desactiva la ruta y Angular
  llama a `ngOnDestroy()` (en la versión con el leak, esto solo registra
  un mensaje — no limpia el timer).
- En este punto el componente **debería** volverse inalcanzable y
  elegible para garbage collection.
- Como el intervalo sigue activo en la tabla de timers del navegador, no
  ocurre así: el callback sigue disparándose y el componente sigue
  siendo alcanzable.

## Por qué Angular no lo corrige automáticamente

El ciclo de vida de los componentes de Angular y el garbage collector de
JavaScript son sistemas distintos. Destruir un componente significa que
Angular lo quita del árbol de componentes, destruye su vista y llama a
sus hooks del ciclo de vida — eso es todo lo que "destruir" significa
para Angular. Angular no tiene visibilidad sobre la tabla interna de
timers del navegador; no puede saber que un `setInterval()` creado por
un componente que está destruyendo también debería detenerse. Detener el
timer es responsabilidad del código de la aplicación, no del framework.

## Solución

Guarda el id devuelto por `setInterval()` y pásalo a `clearInterval()`
en `ngOnDestroy()`:

```ts
private intervalId: ReturnType<typeof setInterval> | undefined;

protected startTimer(): void {
  this.intervalId = setInterval(() => {
    this.ticks.update((count) => count + 1);
  }, TICK_INTERVAL_MS);
}

ngOnDestroy(): void {
  clearInterval(this.intervalId);
}
```

`clearInterval()` necesita el mismo id que devolvió `setInterval()` para
saber qué timer detener; por eso ese id se guarda en un campo de la
instancia en lugar de descartarse. `ngOnDestroy()` es el hook del ciclo
de vida que Angular llama justo antes de quitar el componente del árbol
de componentes — es el punto natural para detener cualquier timer cuyo
ciclo de vida Angular no gestiona por sí solo. Esto alinea el tiempo de
vida del timer con el tiempo de vida del componente.

## Verificación

1. Repite los pasos de reproducción anteriores tanto en la página con el
   Leak como en la Fixed.
2. En la página Fixed, confirma que el Registro de actividad deja de
   agregar ticks para una instancia poco después de navegar fuera de
   ella.
3. Toma heap snapshots antes y después de varios ciclos de iniciar el
   timer, navegar fuera y volver en cada página, forzando garbage
   collection antes de cada snapshot en la que quieras confiar.
4. Filtra cada snapshot por nombre de clase (`TimerLeakComponent` /
   `TimerFixedComponent`) y compara el número de instancias entre las
   dos páginas.
5. Confirma que las instancias antiguas del componente fixed ya no
   aparecen después de suficientes idas y vueltas y una garbage
   collection forzada, mientras que las instancias antiguas con el leak
   sí lo hacen, y que sus timers ya no siguen generando ticks en el
   Registro de actividad.

## Conclusión clave

Un `setInterval()` no se detiene automáticamente cuando se destruye el
componente que lo creó. A diferencia de `setTimeout()`, que se dispara
una sola vez, `setInterval()` sigue disparándose indefinidamente hasta
que algo llama explícitamente a `clearInterval()` — por eso un timer que
ya no se necesita debe detenerse de forma explícita, y por eso olvidar
hacerlo mantiene una referencia viva para siempre, no solo hasta el
siguiente tick.
