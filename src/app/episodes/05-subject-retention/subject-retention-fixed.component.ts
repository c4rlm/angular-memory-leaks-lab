import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { DevtoolsPanelComponent } from '../../shared/devtools-panel/devtools-panel.component';
import { EpisodeSectionComponent } from '../../shared/episode-section/episode-section.component';
import { EpisodeShellComponent } from '../../shared/episode-shell/episode-shell.component';
import { StepsPanelComponent } from '../../shared/steps-panel/steps-panel.component';
import { ActivityLogComponent } from './activity-log.component';
import { logActivity, nextInstanceId } from './activity-log';
import { devtoolsChecklist, reproductionSteps, verificationSteps } from './content';
import { SubjectRetentionService } from './subject-retention.service';

@Component({
  selector: 'aml-subject-retention-fixed',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    EpisodeShellComponent,
    EpisodeSectionComponent,
    StepsPanelComponent,
    DevtoolsPanelComponent,
    ActivityLogComponent,
  ],
  templateUrl: './subject-retention-fixed.component.html',
  styleUrl: './subject-retention-fixed.component.scss',
})
export class SubjectRetentionFixedComponent implements OnInit {
  private readonly subjectRetention = inject(SubjectRetentionService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly instanceId = nextInstanceId();
  protected readonly valuesReceived = signal(0);
  protected readonly reproductionSteps = reproductionSteps;
  protected readonly verificationSteps = verificationSteps;
  protected readonly devtoolsChecklist = devtoolsChecklist;

  private nextEmitId = 0;

  ngOnInit(): void {
    logActivity(`Instancia fixed #${this.instanceId} creada y suscrita a events$`);

    this.subjectRetention.events$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => {
      this.valuesReceived.update((count) => count + 1);
      logActivity(`Instancia fixed #${this.instanceId} recibió "${value}"`);
    });
  }

  protected emitValue(): void {
    this.nextEmitId += 1;
    this.subjectRetention.emit(`pulso #${this.nextEmitId} desde la instancia #${this.instanceId}`);
  }
}
