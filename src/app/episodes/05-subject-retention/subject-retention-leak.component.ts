import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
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
  selector: 'aml-subject-retention-leak',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    EpisodeShellComponent,
    EpisodeSectionComponent,
    StepsPanelComponent,
    DevtoolsPanelComponent,
    ActivityLogComponent,
  ],
  templateUrl: './subject-retention-leak.component.html',
  styleUrl: './subject-retention-leak.component.scss',
})
export class SubjectRetentionLeakComponent implements OnInit, OnDestroy {
  private readonly subjectRetention = inject(SubjectRetentionService);

  protected readonly instanceId = nextInstanceId();
  protected readonly valuesReceived = signal(0);
  protected readonly reproductionSteps = reproductionSteps;
  protected readonly verificationSteps = verificationSteps;
  protected readonly devtoolsChecklist = devtoolsChecklist;

  private nextEmitId = 0;

  ngOnInit(): void {
    logActivity(`Instancia leak #${this.instanceId} creada y suscrita a events$`);

    this.subjectRetention.events$.subscribe((value) => {
      this.valuesReceived.update((count) => count + 1);
      logActivity(`Instancia leak #${this.instanceId} recibió "${value}"`);
    });
  }

  protected emitValue(): void {
    this.nextEmitId += 1;
    this.subjectRetention.emit(`pulso #${this.nextEmitId} desde la instancia #${this.instanceId}`);
  }

  ngOnDestroy(): void {
    logActivity(
      `Instancia leak #${this.instanceId} destruida por Angular — la subscription NO se limpió`,
    );
  }
}
