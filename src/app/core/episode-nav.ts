export interface EpisodeNavItem {
  readonly number: string;
  readonly title: string;
  readonly path: string;
}

export const EPISODE_NAV: readonly EpisodeNavItem[] = [
  {
    number: '01',
    title: '¿Qué es un memory leak?',
    path: '/episodes/01-memory-basics',
  },
  {
    number: '02',
    title: 'RxJS Subscription Memory Leak',
    path: '/episodes/02-rxjs-subscription',
  },
  {
    number: '03',
    title: 'Memory Leak de event listener en el DOM',
    path: '/episodes/03-dom-event-listener',
  },
  {
    number: '04',
    title: 'Memory Leak de timer',
    path: '/episodes/04-timer',
  },
  {
    number: '05',
    title: 'Retención por Subject y Observer',
    path: '/episodes/05-subject-retention',
  },
];
