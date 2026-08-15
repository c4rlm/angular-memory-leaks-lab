import { Injectable } from '@angular/core';
import { Observable, Subject } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class SubjectRetentionService {
  private readonly events = new Subject<string>();

  readonly events$: Observable<string> = this.events.asObservable();

  emit(message: string): void {
    this.events.next(message);
  }
}
