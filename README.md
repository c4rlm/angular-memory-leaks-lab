# Angular Memory Leaks Lab

**Angular Memory Leaks Lab** es un laboratorio educativo, para
aprender a identificar, reproducir, investigar y corregir **memory leaks**
(fugas de memoria) comunes en aplicaciones Angular.

Cada episodio combina una escena reproducible dentro de la propia
aplicación con una investigación real en **Chrome DevTools**. No se limita
a mostrar "la solución": explica por qué ocurre la retención de memoria,
qué referencia la está causando, y cómo verificar que la corrección
realmente funciona en lugar de asumirlo.

Este repositorio **no es una aplicación de producción**. Es un entorno de
práctica pensado para reproducirse, depurarse y grabarse paso a paso.

## Objetivos

Al recorrer los episodios de este laboratorio vas a aprender a:

- entender qué es —y qué no es— un memory leak
- comprender la alcanzabilidad (reachability) de los objetos en JavaScript
- reproducir problemas de retención de memoria de forma determinista
- investigar heap snapshots con Chrome DevTools
- inspeccionar retaining paths
- identificar qué recurso concreto mantiene vivo a un objeto
- aplicar la estrategia de limpieza adecuada en cada caso
- verificar el resultado de una corrección en lugar de asumir que funcionó

## Episodios

El curso completo está planificado por etapas en [`docs/EPISODES.md`](docs/EPISODES.md).
Esta es la lista de los episodios disponibles actualmente:

| #   | Episodio                                | Qué enseña                                                                                                                                                  | Documentación                                                     |
| --- | --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| 01  | ¿Qué es un memory leak?                 | Diferencia entre asignación de memoria, garbage collection, crecimiento temporal de memoria y una retención real de objetos — la base conceptual del curso. | [Documentación](src/app/episodes/01-memory-basics/README.md)      |
| 02  | Memory Leak de subscription en RxJS     | Cómo una subscription a un Observable/Subject de larga vida puede mantener alcanzable a un componente de Angular ya destruido.                              | [Documentación](src/app/episodes/02-rxjs-subscription/README.md)  |
| 03  | Memory Leak de event listener en el DOM | Cómo un event listener registrado manualmente con `addEventListener()` puede retener un componente ya destruido.                                            | [Documentación](src/app/episodes/03-dom-event-listener/README.md) |
| 04  | Memory Leak de timer                    | Cómo un `setInterval()` que un componente no limpia puede sobrevivirlo y retener su estado.                                                                 | [Documentación](src/app/episodes/04-timer/README.md)              |
| 05  | Retención por Subject y Observer        | Por qué un `Subject` de larga vida puede retener observers y las referencias de componente que esos observers capturan.                                     | [Documentación](src/app/episodes/05-subject-retention/README.md)  |

Cada README de episodio incluye objetivo, pasos de reproducción,
investigación en DevTools, causa raíz, solución y verificación.

## Requisitos

- **Node.js** `^20.19.0` / `^22.12.0` / `^24.0.0` — versiones soportadas
  oficialmente por Angular 20 (usadas por este proyecto, ver `package.json`).
- **npm** (se instala junto con Node.js).
- **Google Chrome** (o un navegador basado en Chromium) — necesario tanto
  para las investigaciones con Chrome DevTools de cada episodio como para
  ejecutar los tests, que corren sobre ChromeHeadless.

## Instalación

```bash
git clone <url-del-repositorio>
cd angular-memory-leaks
npm install
npm start
```

La aplicación queda disponible en `http://localhost:4200/`.

## Desarrollo

Scripts disponibles (definidos en `package.json`):

```bash
npm start          # ng serve — servidor de desarrollo con recarga automática
npm run build       # ng build — build de producción en dist/
npm run watch       # ng build --watch --configuration development
npm test            # ng test — tests unitarios con Karma
npm run lint         # ng lint
npm run format       # prettier --write, formatea src/
npm run format:check # prettier --check, verifica el formato sin modificar archivos
```

## Estado del proyecto

Este proyecto está **en desarrollo activo**. Se irán
agregando más episodios progresivamente.

## Contribuciones

Las sugerencias, reportes de issues y comentarios técnicos son
bienvenidos. Por ahora no existe un flujo formal de contribución (como
plantillas de PR o guía de estilo de commits); si algo no queda claro en
un episodio o encontrás un problema, abrí un issue describiéndolo.

## Autor

GitHub: **Carmen** [@c4rlm](https://github.com/c4rlm)

## Copyright

© 2026 Carmen ([@c4rlm](https://github.com/c4rlm)). Todos los derechos reservados.
