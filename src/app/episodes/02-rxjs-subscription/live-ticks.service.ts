import { Injectable, OnDestroy } from '@angular/core';
import { Observable, Subject } from 'rxjs';

const TICK_INTERVAL_MS = 1000;

@Injectable({ providedIn: 'root' })
export class LiveTicksService implements OnDestroy {
  private readonly ticksSubject = new Subject<number>();
  private readonly intervalId: ReturnType<typeof setInterval>;
  private count = 0;

  readonly ticks$: Observable<number> = this.ticksSubject.asObservable();

  constructor() {
    this.intervalId = setInterval(() => {
      this.count += 1;
      this.ticksSubject.next(this.count);
    }, TICK_INTERVAL_MS);
  }

  ngOnDestroy(): void {
    clearInterval(this.intervalId);
    this.ticksSubject.complete();
  }
}
