import { ChangeDetectionStrategy, Component, OnDestroy, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DevtoolsPanelComponent } from '../../shared/devtools-panel/devtools-panel.component';
import { EpisodeSectionComponent } from '../../shared/episode-section/episode-section.component';
import { EpisodeShellComponent } from '../../shared/episode-shell/episode-shell.component';
import { StepsPanelComponent } from '../../shared/steps-panel/steps-panel.component';
import { ActivityLogComponent } from './activity-log.component';
import { logActivity, nextInstanceId } from './activity-log';
import { devtoolsChecklist, reproductionSteps, verificationSteps } from './content';

const TICK_INTERVAL_MS = 1000;

@Component({
  selector: 'aml-timer-leak',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    EpisodeShellComponent,
    EpisodeSectionComponent,
    StepsPanelComponent,
    DevtoolsPanelComponent,
    ActivityLogComponent,
  ],
  templateUrl: './timer-leak.component.html',
  styleUrl: './timer-leak.component.scss',
})
export class TimerLeakComponent implements OnDestroy {
  protected readonly instanceId = nextInstanceId();
  protected readonly ticks = signal(0);
  protected readonly running = signal(false);
  protected readonly reproductionSteps = reproductionSteps;
  protected readonly verificationSteps = verificationSteps;
  protected readonly devtoolsChecklist = devtoolsChecklist;

  private intervalId: ReturnType<typeof setInterval> | undefined;

  protected startTimer(): void {
    if (this.intervalId !== undefined) {
      return;
    }

    logActivity(`Instancia leak #${this.instanceId} inició su setInterval`);
    this.running.set(true);

    this.intervalId = setInterval(() => {
      this.ticks.update((count) => count + 1);
      logActivity(`Instancia leak #${this.instanceId} tick ${this.ticks()}`);
    }, TICK_INTERVAL_MS);
  }

  ngOnDestroy(): void {
    logActivity(
      `Instancia leak #${this.instanceId} destruida por Angular — el setInterval NO se limpió`,
    );
  }
}
