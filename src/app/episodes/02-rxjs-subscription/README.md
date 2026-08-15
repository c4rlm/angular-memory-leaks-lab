# Episodio 02 — Memory Leak de subscription en RxJS

## Objetivo

Comprender cómo una subscription a un Observable o Subject de larga vida
puede mantener alcanzable a un componente de Angular ya destruido, y
aprender a rastrear esa retención con Chrome DevTools. La pregunta
central de este episodio, como la de todo el curso, es:

> ¿Qué mantiene vivo al componente destruido?

El estudiante debe salir de este episodio comprendiendo la cadena de
retención — no simplemente memorizando "usa `takeUntilDestroyed()`".

## Concepto

- Observable vs. Subscription vs. Subject
- Tiempo de vida del producer vs. tiempo de vida del consumer (el componente)
- Closures de callbacks y qué capturan
- Destrucción del componente vs. garbage collection — dos cosas distintas

**Distinción importante:** destruir un componente (Angular quitándolo de
la vista y llamando a sus hooks del ciclo de vida) no es lo mismo que
recolectarlo con el garbage collector. Angular puede destruir un
componente de forma completa y correcta, y el componente puede seguir
siendo alcanzable en memoria después — si algo más, como una subscription
activa, todavía lo referencia. El trabajo de Angular termina en la
destrucción; la alcanzabilidad (reachability) es una cuestión a nivel de
JavaScript que continúa.

**`subscribe()` no causa automáticamente un memory leak.** Llamar a
`subscribe()` es exactamente cómo se debe usar RxJS. El problema que
demuestra este episodio es un **desajuste de tiempo de vida**: el tiempo
de vida natural del componente (creado y destruido por el router) es más
corto que el del producer (un servicio singleton que vive durante toda la
aplicación). Si nada termina la subscription cuando el lado de vida más
corta desaparece, ese desajuste se convierte en retención no deseada.

## La demostración

`LiveTicksService` (`providedIn: 'root'`) es un singleton que arranca un
`setInterval` la primera vez que se crea y empuja un tick incremental a
un `Subject` interno aproximadamente una vez por segundo, durante todo el
tiempo que la aplicación se ejecuta. Es un sustituto de una fuente real
de larga vida — una conexión WebSocket, un servicio de polling, un bus de
eventos global. **Que el servicio viva durante toda la aplicación es
intencional, no el bug.**

Dos rutas alojan dos componentes que se suscriben a
`LiveTicksService.ticks$`:

- **`RxjsSubscriptionLeakComponent`** (`/episodes/02-rxjs-subscription`)
  se suscribe en `ngOnInit()` con una simple llamada a `.subscribe()`. La
  `Subscription` devuelta nunca se guarda ni se desuscribe.
- **`RxjsSubscriptionFixedComponent`**
  (`/episodes/02-rxjs-subscription/fixed`) se suscribe de la misma forma,
  pero pasa el source a través de `takeUntilDestroyed(this.destroyRef)`
  primero.

Ambas páginas muestran un contador de "ticks recibidos" en vivo para su
propia instancia y un **Registro de actividad** compartido que registra
la creación, cada tick recibido y (en la versión con el leak) la
destrucción — a lo largo de las navegaciones. Como el registro se
almacena a nivel de módulo, no en el componente, sobrevive a navegar
fuera y volver, por lo que se puede ver si una instancia antigua y ya
destruida sigue registrando ticks recibidos después de que ya se creó
una nueva instancia. **Este registro es solo educativo — un indicio
fuerte, no una prueba.** La prueba está en Chrome DevTools.

## Reproducción

1. Abre `/episodes/02-rxjs-subscription` (la implementación con el leak)
   con Chrome DevTools conectado y selecciona el panel **Memory**.
2. Toma una heap snapshot de referencia.
3. Observa el contador de "ticks recibidos" durante unos segundos para
   confirmar que la subscription está activa.
4. Haz clic en "Navegar fuera (Home)", espera un momento y luego usa la
   barra de navegación superior para volver al Episodio 02.
5. Repite el paso anterior varias veces (5-10 idas y vueltas).
6. Lee el Registro de actividad — las entradas registradas para una
   instancia anterior después de haber navegado fuera de ella merecen
   una mirada más de cerca.
7. Usa "Collect garbage" en el panel Memory y luego toma otra heap
   snapshot.
8. Compara las dos snapshots.

## Observación esperada en DevTools

- Al filtrar una snapshot por nombre de clase
  (`RxjsSubscriptionLeakComponent`) después de varios ciclos de navegar
  fuera/volver y una garbage collection forzada, deberías ver más de una
  instancia retenida — incluidas instancias de visitas anteriores que
  deberían haberse recolectado.
- Al seleccionar una de esas instancias retenidas e inspeccionar su panel
  de **Retainers**, deberías ver un camino que lleva de regreso a través
  de un objeto subscriber/observer de RxJS hasta el `Subject` de
  `LiveTicksService`.
- Al repetir los mismos pasos en `/episodes/02-rxjs-subscription/fixed`
  deberías ver que las instancias antiguas desaparecen después de
  suficientes idas y vueltas y una garbage collection forzada.

Este documento intencionalmente no indica cantidades exactas de objetos,
tamaños en bytes ni los nombres de clase internos y literales que RxJS
usa para los subscribers en tu versión instalada — lee tú mismo la
snapshot real en lugar de asumir cifras a partir de la documentación.

## Causa raíz

El `Subject` de `LiveTicksService` mantiene una lista interna de cada
observer activo. Suscribirse registra el callback de este componente en
esa lista. Como `RxjsSubscriptionLeakComponent` nunca llama a
`unsubscribe()`, su entrada nunca se elimina de esa lista —
independientemente de lo que le pase al componente después.

El callback pasado a `.subscribe()` es un closure sobre `this` (la
instancia del componente). Mientras el `Subject` mantenga una referencia
a ese callback, el callback —y todo lo alcanzable desde él, incluida la
instancia del componente— sigue siendo alcanzable también.

## Referencia de retención

Conceptualmente, la cadena es:

```
Producer de larga vida (el Subject interno de LiveTicksService)
        ↓
Su lista interna de observers
        ↓
El Subscriber creado para la llamada .subscribe() de este componente
        ↓
El closure del callback pasado a .subscribe()
        ↓
this (la instancia ya destruida de RxjsSubscriptionLeakComponent)
```

Esto describe la forma de la relación, no una transcripción literal de
la retaining path de Chrome DevTools — los nombres exactos de los
objetos que RxJS muestra en una heap snapshot (`Subject`, `Subscriber`,
`SafeSubscriber`, scopes de closures internos, etc.) dependen de la
versión y el build de RxJS. Verifica el camino real en el panel
Retainers de tu propia snapshot en lugar de confiar solo en esta
descripción.

## Ciclo de vida

- El componente se crea cuando el router activa su ruta.
- `ngOnInit()` se ejecuta y llama a `.subscribe()`.
- El estudiante navega fuera; el router desactiva la ruta y Angular llama
  a `ngOnDestroy()` (en la versión con el leak, esto solo registra un
  mensaje — no se desuscribe).
- En este punto el componente **debería** volverse inalcanzable y
  elegible para garbage collection.
- Como la subscription sigue registrada en el `Subject` de larga vida, no
  ocurre así.

## Por qué Angular no lo corrige automáticamente

El ciclo de vida de los componentes de Angular y el garbage collector de
JavaScript son sistemas distintos. Destruir un componente significa que
Angular lo quita del árbol de componentes, destruye su vista y llama a
sus hooks del ciclo de vida — eso es todo lo que "destruir" significa
para Angular. Angular no tiene visibilidad sobre el `Subject` interno de
`LiveTicksService` ni sobre su lista de observers; no puede saber que una
subscription creada por un componente que está destruyendo también
debería limpiarse. Terminar la subscription es responsabilidad del
código de la aplicación, no del framework.

## Solución

Usa `takeUntilDestroyed()` para terminar la subscription en el mismo
momento en que Angular destruye el componente:

```ts
private readonly destroyRef = inject(DestroyRef);

ngOnInit(): void {
  this.liveTicks.ticks$
    .pipe(takeUntilDestroyed(this.destroyRef))
    .subscribe((tick) => { /* ... */ });
}
```

`takeUntilDestroyed()` no es una solución mágica para memory leaks — es
el mecanismo que usamos para alinear el tiempo de vida de la subscription
con el del componente de Angular. Internamente, se suscribe a un
notifier ligado a `DestroyRef` y llama a `unsubscribe()` sobre nuestra
subscription cuando ese notifier se dispara. Eso es exactamente el paso
de limpieza que le faltaba a la versión con el leak, expresado como un
solo operador en lugar de un `ngOnDestroy()` manual con un campo
`Subscription`.

`takeUntilDestroyed()` necesita un contexto de inyección. Como esta
subscription se crea dentro de `ngOnInit()` en lugar de un field
initializer, `DestroyRef` se inyecta explícitamente en el contexto del
constructor y se pasa como argumento.

## Verificación

1. Repite los pasos de reproducción anteriores tanto en la página con el
   Leak como en la Fixed.
2. En la página Fixed, confirma que el Registro de actividad deja de
   agregar entradas para una instancia poco después de navegar fuera de
   ella.
3. Toma heap snapshots antes y después de varios ciclos de navegar
   fuera/volver en cada página, forzando garbage collection antes de
   cada snapshot en la que quieras confiar.
4. Filtra cada snapshot por nombre de clase
   (`RxjsSubscriptionLeakComponent` / `RxjsSubscriptionFixedComponent`)
   y compara el número de instancias entre las dos páginas.
5. Confirma que las instancias antiguas del componente fixed ya no
   aparecen después de suficientes idas y vueltas y una garbage
   collection forzada, mientras que las instancias antiguas con el leak
   sí lo hacen.

## Conclusión clave

Una subscription a un Observable de larga vida no termina automáticamente
cuando se destruye el componente que la creó. El problema nunca es
`subscribe()` en sí mismo — es un desajuste de tiempo de vida entre un
componente de vida corta y un producer de vida larga.
`takeUntilDestroyed()` corrige ese desajuste terminando la subscription
en el momento exacto en que el componente se destruye, no haciendo que
las subscriptions sean de alguna forma seguras por defecto.
