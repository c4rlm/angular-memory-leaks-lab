# Episodio 05 — Retención por Subject y Observer

## Objetivo

Comprender por qué un `Subject` de RxJS de larga vida puede retener
observers —y por lo tanto las referencias de un componente de Angular
que esos observers capturan— cuando el ciclo de vida de la subscription
no se gestiona correctamente. La pregunta central de este episodio es:

> ¿Por qué un Subject que sobrevive al componente puede mantenerlo
> alcanzable?

El estudiante debe salir de este episodio entendiendo la diferencia
entre `Observable`, `Subject`, tiempo de vida del producer y tiempo de
vida del consumer (el componente) — no solo memorizando
`takeUntilDestroyed()`.

## Concepto

- `Observable` vs. `Subject`
- Tiempo de vida del producer vs. tiempo de vida del consumer
- Observer / Subscription
- Closures de callbacks y qué capturan

**Observable vs. Subject:** un `Observable` "frío" (cold) crea una
ejecución independiente por cada `subscribe()` — cada subscriber
dispara su propia fuente de valores. Un `Subject` es distinto: es
"caliente" (hot) y multicast. Mantiene internamente una lista de todos
sus observers activos, y cuando algo llama a `next()` sobre el
`Subject`, ese valor se reenvía a todos los observers de esa lista al
mismo tiempo.

Esto significa que un `Subject` cumple **dos roles a la vez**:

- Es un **Observer**, porque expone `next()` / `error()` / `complete()`
  y puede recibir valores como cualquier otro observer.
- Es un **Observable**, porque expone `subscribe()`, y cualquier
  componente puede suscribirse para recibir esos valores.

Este episodio hace ese doble rol explícito: `SubjectRetentionService`
expone un método público `emit(message)` que simplemente llama a
`this.events.next(message)` sobre su `Subject` interno — el `Subject`
actuando como Observer— y expone `events$` para que los componentes se
suscriban — el `Subject` actuando como Observable.

**No todo `Subject` causa automáticamente un memory leak.** El problema
no es que exista un `Subject` de larga vida — eso es normal para un
event bus. El problema es el desajuste entre el tiempo de vida del
`Subject` (un singleton root, toda la aplicación) y el tiempo de vida de
la subscription de un componente (que debería durar solo mientras el
componente existe).

## La demostración

`SubjectRetentionService` (`providedIn: 'root'`) actúa como un pequeño
event bus de la aplicación: mantiene un `Subject<string>` privado,
expone `events$` (la versión de solo lectura, como `Observable`) y un
método `emit(message)` que cualquier parte de la aplicación puede llamar
para enviar un valor. A diferencia del `LiveTicksService` del Episodio
02, este servicio no tiene ningún timer interno — los valores solo se
emiten cuando algo llama explícitamente a `emit()`.

Dos rutas alojan dos componentes que se suscriben a
`SubjectRetentionService.events$`:

- **`SubjectRetentionLeakComponent`** (`/episodes/05-subject-retention`)
  se suscribe en `ngOnInit()` con una simple llamada a `.subscribe()`.
  La `Subscription` devuelta nunca se guarda ni se desuscribe.
- **`SubjectRetentionFixedComponent`**
  (`/episodes/05-subject-retention/fixed`) se suscribe de la misma
  forma, pero pasa el source a través de
  `takeUntilDestroyed(this.destroyRef)` primero.

En ambas páginas, un botón "Emitir valor" llama a
`subjectRetention.emit(...)`, que internamente llama a `next()` sobre el
`Subject`. Como el `Subject` es multicast, **cualquier instancia que
todavía tenga su subscription activa recibe ese valor** — incluidas
instancias antiguas que ya deberían haber sido destruidas. Esto hace que
la demostración sea completamente determinista: no depende de
temporizadores, solo de los clics del estudiante.

Ambas páginas muestran un contador de "valores recibidos" en vivo para
su propia instancia y un **Registro de actividad** compartido que
registra la creación, cada valor recibido y (en la versión con el leak)
la destrucción — a lo largo de las navegaciones. Como el registro se
almacena a nivel de módulo, no en el componente, sobrevive a navegar
fuera y volver. **Este registro es solo educativo — un indicio fuerte,
no una prueba.** Un contador que sigue subiendo demuestra que la
subscription sigue activa, no que exista un memory leak — para eso hace
falta inspeccionar la heap snapshot real. La prueba está en Chrome
DevTools.

## Reproducción

1. Abre `/episodes/05-subject-retention` (la implementación con el leak)
   con Chrome DevTools conectado y selecciona el panel **Memory**.
2. Toma una heap snapshot de referencia.
3. Confirma que esta instancia está suscrita a `events$` (la
   subscription ocurre automáticamente al entrar).
4. Haz clic varias veces en "Emitir valor" y observa cómo esta instancia
   recibe cada valor.
5. Haz clic en "Navegar fuera (Home)", espera un momento y luego usa la
   barra de navegación superior para volver al Episodio 05.
6. Repite los pasos anteriores varias veces: crea una nueva instancia,
   emite algunos valores y navega fuera de nuevo.
7. Desde la instancia más reciente, haz clic en "Emitir valor" una vez
   más y lee el Registro de actividad — si instancias anteriores también
   reciben ese valor después de haber navegado fuera de ellas, eso
   merece una mirada más de cerca.
8. Usa "Collect garbage" en el panel Memory y luego toma otra heap
   snapshot.
9. Compara las dos snapshots.

## Observación esperada en DevTools

- Al filtrar una snapshot por nombre de clase
  (`SubjectRetentionLeakComponent`) después de varios ciclos de
  suscribirse/navegar fuera/volver y una garbage collection forzada,
  deberías ver más de una instancia retenida — incluidas instancias de
  visitas anteriores que deberían haberse recolectado.
- Al seleccionar una de esas instancias retenidas e inspeccionar su
  panel de **Retainers**, deberías ver un camino que lleva de regreso a
  través de un objeto subscriber/observer de RxJS hasta el `Subject`
  interno de `SubjectRetentionService`.
- Al repetir los mismos pasos en `/episodes/05-subject-retention/fixed`
  deberías ver que las instancias antiguas desaparecen después de
  suficientes idas y vueltas y una garbage collection forzada.

Este documento intencionalmente no indica cantidades exactas de objetos,
tamaños en bytes ni afirma un incremento de memoria específico, ni que
esta ruta de retención aparecerá de forma idéntica en cada versión de
RxJS o de Chrome DevTools. Lee tú mismo la snapshot real en lugar de
asumir cifras o nombres exactos a partir de la documentación.

## Causa raíz

El `Subject` interno de `SubjectRetentionService` mantiene una lista de
todos sus observers activos. Suscribirse registra el callback de este
componente en esa lista. Como `SubjectRetentionLeakComponent` nunca
llama a `unsubscribe()`, su entrada nunca se elimina de esa lista,
independientemente de lo que le pase al componente después.

El callback pasado a `.subscribe()` es un closure sobre `this` (la
instancia del componente). Mientras el `Subject` mantenga una referencia
a ese callback en su lista de observers, el callback —y todo lo
alcanzable desde él, incluida la instancia del componente— sigue siendo
alcanzable también.

## Referencia de retención

Conceptualmente, la cadena es:

```
Subject de larga vida (el Subject interno de SubjectRetentionService)
        ↓
Su lista interna de observers
        ↓
El Subscriber creado para la llamada .subscribe() de este componente
        ↓
El closure del callback pasado a .subscribe()
        ↓
this (la instancia ya destruida de SubjectRetentionLeakComponent)
```

Esto describe la forma de la relación, no una transcripción literal de
la retaining path de Chrome DevTools — los nombres exactos de los
objetos que RxJS muestra en una heap snapshot dependen de la versión y
el build de RxJS. Verifica el camino real en el panel Retainers de tu
propia snapshot en lugar de confiar solo en esta descripción.

El componente se destruye, pero el `Subject` sigue existiendo. Como la
subscription permanece registrada, la referencia relacionada con el
componente puede seguir siendo alcanzable — no porque el `Subject` sea
de larga vida (eso es normal), sino porque nada terminó esa subscription
en particular.

## Diferencia con el Episodio 02

El Episodio 02 introduce el problema base: una subscription a un
`Observable` de larga vida (`LiveTicksService.ticks$`) no termina
automáticamente cuando se destruye el componente que la creó. Ese
episodio ya usa un `Subject` internamente, pero el aprendizaje se centra
en el tiempo de vida de la subscription en sí, alimentada por un timer
automático.

Este episodio construye sobre esa base y pone el foco en el propio
`Subject` como producer: qué lo distingue de un `Observable` común (frío
vs. caliente, unicast vs. multicast), y por qué su lista interna de
observers es la pieza estructural que retiene las subscriptions
olvidadas. También expone el rol dual del `Subject` —Observer y
Observable a la vez— haciendo que sea el propio componente quien dispare
`next()` a través de `SubjectRetentionService.emit()`, en lugar de un
timer interno automático como en el Episodio 02.

La causa raíz y la solución (`takeUntilDestroyed()`) son
estructuralmente parecidas a las del Episodio 02 porque el problema
subyacente —una subscription cuyo tiempo de vida no coincide con el del
componente— es el mismo. Lo nuevo aquí es entender **por qué** un
`Subject` en particular hace posible esa retención, y que el `Subject`
en sí mismo nunca es el problema.

## Por qué Angular no lo corrige automáticamente

El ciclo de vida de los componentes de Angular y el garbage collector de
JavaScript son sistemas distintos. Destruir un componente significa que
Angular lo quita del árbol de componentes, destruye su vista y llama a
sus hooks del ciclo de vida — eso es todo lo que "destruir" significa
para Angular. Angular no tiene visibilidad sobre el `Subject` interno de
`SubjectRetentionService` ni sobre su lista de observers; no puede saber
que una subscription creada por un componente que está destruyendo
también debería limpiarse. Terminar la subscription es responsabilidad
del código de la aplicación, no del framework.

## Solución

Usa `takeUntilDestroyed()` para terminar la subscription en el mismo
momento en que Angular destruye el componente:

```ts
private readonly destroyRef = inject(DestroyRef);

ngOnInit(): void {
  this.subjectRetention.events$
    .pipe(takeUntilDestroyed(this.destroyRef))
    .subscribe((value) => { /* ... */ });
}
```

`takeUntilDestroyed()` no es una solución mágica para "Subjects con
fugas" — el `Subject` nunca fue el problema, y sigue viviendo durante
toda la aplicación exactamente igual después del fix. Lo que cambia es
que la **subscription** de este componente ahora tiene su propio tiempo
de vida, alineado con el del componente: internamente,
`takeUntilDestroyed()` se suscribe a un notifier ligado a `DestroyRef` y
llama a `unsubscribe()` sobre nuestra subscription en el momento en que
ese notifier se dispara.

`takeUntilDestroyed()` necesita un contexto de inyección. Como esta
subscription se crea dentro de `ngOnInit()` en lugar de un field
initializer, `DestroyRef` se inyecta explícitamente en el contexto del
constructor y se pasa como argumento.

## Verificación

1. Repite los pasos de reproducción anteriores tanto en la página con el
   Leak como en la Fixed.
2. En la página Fixed, confirma que el Registro de actividad deja de
   agregar entradas para una instancia poco después de navegar fuera de
   ella, incluso después de emitir más valores desde una instancia
   nueva.
3. Toma heap snapshots antes y después de varios ciclos de
   suscribirse/navegar fuera/volver en cada página, forzando garbage
   collection antes de cada snapshot en la que quieras confiar.
4. Filtra cada snapshot por nombre de clase
   (`SubjectRetentionLeakComponent` / `SubjectRetentionFixedComponent`)
   y compara el número de instancias entre las dos páginas.
5. Confirma que las instancias antiguas del componente fixed ya no
   aparecen después de suficientes idas y vueltas y una garbage
   collection forzada, mientras que las instancias antiguas con el leak
   sí lo hacen, y que la repetición de la navegación ya no produce el
   mismo comportamiento de retención.

## Conclusión clave

Un `Subject` retiene una entrada por cada subscription que nunca se
cierra, sin importar cuánto tiempo lleve destruido el componente que la
creó. El problema nunca es que el `Subject` sea de larga vida — eso es
exactamente lo que se espera de un event bus. El problema es el
desajuste entre el tiempo de vida del `Subject` y el tiempo de vida de
la subscription de un componente concreto, y `takeUntilDestroyed()`
corrige ese desajuste alineando ambos tiempos de vida.
