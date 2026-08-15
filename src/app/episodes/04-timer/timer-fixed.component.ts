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
  selector: 'aml-timer-fixed',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    EpisodeShellComponent,
    EpisodeSectionComponent,
    StepsPanelComponent,
    DevtoolsPanelComponent,
    ActivityLogComponent,
  ],
  templateUrl: './timer-fixed.component.html',
  styleUrl: './timer-fixed.component.scss',
})
export class TimerFixedComponent implements OnDestroy {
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

    logActivity(`Instancia fixed #${this.instanceId} inició su setInterval`);
    this.running.set(true);

    this.intervalId = setInterval(() => {
      this.ticks.update((count) => count + 1);
      logActivity(`Instancia fixed #${this.instanceId} tick ${this.ticks()}`);
    }, TICK_INTERVAL_MS);
  }

  ngOnDestroy(): void {
    clearInterval(this.intervalId);
    logActivity(
      `Instancia fixed #${this.instanceId} destruida por Angular — el setInterval se limpió correctamente`,
    );
  }
}
