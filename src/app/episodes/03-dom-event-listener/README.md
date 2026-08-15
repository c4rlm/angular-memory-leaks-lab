# Episodio 03 — Memory Leak de event listener en el DOM

## Objetivo

Comprender cómo un event listener registrado manualmente con
`addEventListener()` puede mantener alcanzable a un componente de Angular
ya destruido, y aprender a rastrear esa retención con Chrome DevTools. La
pregunta central de este episodio, como la de todo el curso, es:

> ¿Qué mantiene vivo al componente destruido?

El estudiante debe salir de este episodio entendiendo que un event
listener es un recurso externo con su propio ciclo de vida, distinto del
ciclo de vida del componente que lo registró.

## Concepto

- `addEventListener()` / `removeEventListener()`
- Callback (la función registrada como listener) vs. estado del
  componente que ese callback captura
- Destrucción del componente vs. garbage collection — dos cosas
  distintas
- Referencias del DOM y de objetos globales como `window`

**Distinción importante:** esto es diferente de un binding de eventos de
plantilla de Angular como `(click)="..."`. Angular gestiona
automáticamente el ciclo de vida de esos bindings — los registra y los
limpia junto con el resto de la vista del componente. Cuando se llama
manualmente a `addEventListener()` en código TypeScript, en cambio, se
está registrando un recurso externo cuyo ciclo de vida Angular no conoce
ni gestiona. Esta lección trata específicamente sobre ese segundo caso:
recursos externos gestionados manualmente.

## La demostración

`window` es un event target global que vive durante toda la aplicación
— el mismo tipo de objeto de larga vida que `LiveTicksService` en el
Episodio 02, pero aquí el mecanismo es una API nativa del DOM
(`addEventListener`) en lugar de un `Subject` de RxJS.

Dos rutas alojan dos componentes que registran manualmente un listener
en `window` para un evento personalizado (`aml-global-pulse`):

- **`DomEventListenerLeakComponent`** (`/episodes/03-dom-event-listener`)
  llama a `window.addEventListener(GLOBAL_PULSE_EVENT, this.onPulse)` en
  `ngOnInit()`. Nunca llama a `removeEventListener()`.
- **`DomEventListenerFixedComponent`**
  (`/episodes/03-dom-event-listener/fixed`) registra el mismo listener en
  `ngOnInit()`, pero implementa `OnDestroy` y llama a
  `window.removeEventListener(GLOBAL_PULSE_EVENT, this.onPulse)` con la
  misma referencia de función usada para registrarlo.

En ambas páginas, un botón "Emitir pulso global" dispara
`window.dispatchEvent(new CustomEvent(GLOBAL_PULSE_EVENT))`. Como el
evento se emite en `window`, **cualquier instancia que todavía tenga su
listener registrado lo recibe** — incluidas instancias antiguas que ya
deberían haber sido destruidas. Esto hace que la demostración sea
completamente determinista: no depende de temporizadores ni de tiempos
de ejecución, solo de los clics del estudiante.

Ambas páginas muestran un contador de "pulsos recibidos" en vivo para su
propia instancia y un **Registro de actividad** compartido que registra
la creación, cada pulso recibido y (en la versión con el leak) la
destrucción — a lo largo de las navegaciones. Como el registro se
almacena a nivel de módulo, no en el componente, sobrevive a navegar
fuera y volver, por lo que se puede ver si una instancia antigua y ya
destruida sigue recibiendo pulsos después de que ya se creó una nueva
instancia. **Este registro es solo educativo — un indicio fuerte, no una
prueba.** La prueba está en Chrome DevTools.

## Reproducción

1. Abre `/episodes/03-dom-event-listener` (la implementación con el
   leak) con Chrome DevTools conectado y selecciona el panel **Memory**.
2. Toma una heap snapshot de referencia.
3. Haz clic en "Emitir pulso global" para confirmar que el listener está
   activo.
4. Haz clic en "Navegar fuera (Home)", espera un momento y luego usa la
   barra de navegación superior para volver al Episodio 03.
5. Repite el paso anterior varias veces (5-10 idas y vueltas).
6. Haz clic en "Emitir pulso global" de nuevo y lee el Registro de
   actividad — las entradas registradas para una instancia anterior
   después de haber navegado fuera de ella merecen una mirada más de
   cerca.
7. Usa "Collect garbage" en el panel Memory y luego toma otra heap
   snapshot.
8. Compara las dos snapshots.

## Observación esperada en DevTools

- Al filtrar una snapshot por nombre de clase
  (`DomEventListenerLeakComponent`) después de varios ciclos de navegar
  fuera/volver y una garbage collection forzada, deberías ver más de una
  instancia retenida — incluidas instancias de visitas anteriores que
  deberían haberse recolectado.
- Al seleccionar una de esas instancias retenidas e inspeccionar su
  panel de **Retainers**, deberías ver un camino que lleva de regreso a
  través de la lista interna de event listeners de `window` hasta el
  callback `onPulse` y, desde ahí, hasta la instancia del componente.
- Al repetir los mismos pasos en `/episodes/03-dom-event-listener/fixed`
  deberías ver que las instancias antiguas desaparecen después de
  suficientes idas y vueltas y una garbage collection forzada.

Este documento intencionalmente no indica cantidades exactas de objetos
ni cifras en megabytes, ni afirma que esta ruta de retención aparecerá
de forma idéntica en cada versión de Chrome DevTools. Lee tú mismo la
snapshot real en lugar de asumir cifras o nombres exactos a partir de la
documentación.

## Causa raíz

`window` mantiene una lista interna de todos los listeners registrados
para cada tipo de evento. Registrar un listener con `addEventListener()`
no solo "escucha" — agrega la función de callback a esa lista. Como
`DomEventListenerLeakComponent` nunca llama a `removeEventListener()`,
su callback nunca se quita de esa lista, sin importar lo que le pase al
componente después.

El callback registrado (`this.onPulse`) es un campo de la clase definido
como función flecha. Una función flecha definida como campo de clase
captura `this` en el momento en que se crea la instancia, así que
siempre se refiere a esa instancia del componente. Mientras `window`
mantenga esa función en su lista de listeners, el callback —y todo lo
alcanzable desde él, incluida la instancia del componente— sigue siendo
alcanzable también.

## Referencia de retención

Conceptualmente, la relación es:

```
Event target de larga vida (window)
        ↓
Su lista interna de listeners para GLOBAL_PULSE_EVENT
        ↓
El callback registrado (this.onPulse)
        ↓
this (la instancia ya destruida de DomEventListenerLeakComponent)
```

Esto describe la forma de la relación, no una transcripción literal de
la retaining path de Chrome DevTools. Los nombres exactos que Chrome usa
internamente para representar la lista de listeners de un objeto pueden
variar entre versiones del navegador. Verifica el camino real en el
panel Retainers de tu propia snapshot en lugar de confiar solo en esta
descripción.

## Ciclo de vida

- El componente se crea cuando el router activa su ruta.
- `ngOnInit()` se ejecuta y llama a
  `window.addEventListener(GLOBAL_PULSE_EVENT, this.onPulse)`.
- El estudiante navega fuera; el router desactiva la ruta y Angular llama
  a `ngOnDestroy()` (en la versión con el leak, esto solo registra un
  mensaje — no elimina el listener).
- En este punto el componente **debería** volverse inalcanzable y
  elegible para garbage collection.
- Como el listener sigue registrado en `window`, un objeto de larga
  vida, no ocurre así.

## Por qué Angular no lo corrige automáticamente

El ciclo de vida de los componentes de Angular y el garbage collector de
JavaScript son sistemas distintos. Destruir un componente significa que
Angular lo quita del árbol de componentes, destruye su vista y llama a
sus hooks del ciclo de vida — eso es todo lo que "destruir" significa
para Angular. Angular no tiene visibilidad sobre la lista interna de
event listeners de `window`; no puede saber que un listener registrado
manualmente por un componente que está destruyendo también debería
eliminarse. Terminar el listener es responsabilidad del código de la
aplicación, no del framework — y esto es especialmente cierto porque el
registro se hizo con una API del DOM (`addEventListener`), no con un
mecanismo de Angular.

## Solución

Implementa `OnDestroy` y elimina el listener con la misma referencia de
función que se usó para registrarlo:

```ts
private readonly onPulse = (): void => {
  this.pulsesReceived.update((count) => count + 1);
};

ngOnInit(): void {
  window.addEventListener(GLOBAL_PULSE_EVENT, this.onPulse);
}

ngOnDestroy(): void {
  window.removeEventListener(GLOBAL_PULSE_EVENT, this.onPulse);
}
```

El navegador solo elimina un listener si `removeEventListener()` recibe
exactamente la misma referencia de función que se pasó a
`addEventListener()`. Por eso `onPulse` se define una sola vez como
campo de la clase (una función flecha) en lugar de crear una función
nueva dentro de `ngOnInit()`: si se creara una función nueva cada vez, no
habría forma de referenciarla después para eliminarla.

`ngOnDestroy()` es el hook del ciclo de vida que Angular llama justo
antes de quitar el componente del árbol de componentes — es el punto
natural para terminar cualquier recurso externo cuyo ciclo de vida
Angular no gestiona por sí solo. Esto alinea el tiempo de vida del
listener con el tiempo de vida del componente en lugar de con el de
`window`.

## Verificación

1. Repite los pasos de reproducción anteriores tanto en la página con el
   Leak como en la Fixed.
2. En la página Fixed, confirma que el Registro de actividad deja de
   agregar entradas para una instancia poco después de navegar fuera de
   ella, incluso después de emitir más pulsos globales.
3. Toma heap snapshots antes y después de varios ciclos de navegar
   fuera/volver en cada página, forzando garbage collection antes de
   cada snapshot en la que quieras confiar.
4. Filtra cada snapshot por nombre de clase
   (`DomEventListenerLeakComponent` / `DomEventListenerFixedComponent`)
   y compara el número de instancias entre las dos páginas.
5. Confirma que las instancias antiguas del componente fixed ya no
   aparecen después de suficientes idas y vueltas y una garbage
   collection forzada, mientras que las instancias antiguas con el leak
   sí lo hacen.

## Conclusión clave

Un event listener registrado manualmente con `addEventListener()` no
termina automáticamente cuando se destruye el componente que lo
registró. Si nada lo elimina con `removeEventListener()`, usando la
misma referencia de función, el listener —y todo lo que su callback
referencia— puede permanecer alcanzable durante todo el tiempo que viva
el event target, sin importar lo que Angular haya hecho con el
componente.
