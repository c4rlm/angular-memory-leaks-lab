import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./home/home.component').then((m) => m.HomeComponent),
  },
  {
    path: 'episodes/01-memory-basics',
    loadComponent: () =>
      import('./episodes/01-memory-basics/memory-basics.component').then(
        (m) => m.MemoryBasicsComponent,
      ),
  },
  {
    path: 'episodes/02-rxjs-subscription',
    loadComponent: () =>
      import('./episodes/02-rxjs-subscription/rxjs-subscription-leak.component').then(
        (m) => m.RxjsSubscriptionLeakComponent,
      ),
  },
  {
    path: 'episodes/02-rxjs-subscription/fixed',
    loadComponent: () =>
      import('./episodes/02-rxjs-subscription/rxjs-subscription-fixed.component').then(
        (m) => m.RxjsSubscriptionFixedComponent,
      ),
  },
  {
    path: 'episodes/03-dom-event-listener',
    loadComponent: () =>
      import('./episodes/03-dom-event-listener/dom-event-listener-leak.component').then(
        (m) => m.DomEventListenerLeakComponent,
      ),
  },
  {
    path: 'episodes/03-dom-event-listener/fixed',
    loadComponent: () =>
      import('./episodes/03-dom-event-listener/dom-event-listener-fixed.component').then(
        (m) => m.DomEventListenerFixedComponent,
      ),
  },
  {
    path: 'episodes/04-timer',
    loadComponent: () =>
      import('./episodes/04-timer/timer-leak.component').then((m) => m.TimerLeakComponent),
  },
  {
    path: 'episodes/04-timer/fixed',
    loadComponent: () =>
      import('./episodes/04-timer/timer-fixed.component').then((m) => m.TimerFixedComponent),
  },
  {
    path: 'episodes/05-subject-retention',
    loadComponent: () =>
      import('./episodes/05-subject-retention/subject-retention-leak.component').then(
        (m) => m.SubjectRetentionLeakComponent,
      ),
  },
  {
    path: 'episodes/05-subject-retention/fixed',
    loadComponent: () =>
      import('./episodes/05-subject-retention/subject-retention-fixed.component').then(
        (m) => m.SubjectRetentionFixedComponent,
      ),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
