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
import { LiveTicksService } from './live-ticks.service';

@Component({
  selector: 'aml-rxjs-subscription-leak',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    EpisodeShellComponent,
    EpisodeSectionComponent,
    StepsPanelComponent,
    DevtoolsPanelComponent,
    ActivityLogComponent,
  ],
  templateUrl: './rxjs-subscription-leak.component.html',
  styleUrl: './rxjs-subscription-leak.component.scss',
})
export class RxjsSubscriptionLeakComponent implements OnInit, OnDestroy {
  private readonly liveTicks = inject(LiveTicksService);

  protected readonly instanceId = nextInstanceId();
  protected readonly ticksReceived = signal(0);
  protected readonly reproductionSteps = reproductionSteps;
  protected readonly verificationSteps = verificationSteps;
  protected readonly devtoolsChecklist = devtoolsChecklist;

  ngOnInit(): void {
    logActivity(`Instancia leak #${this.instanceId} creada y suscrita a ticks$`);

    this.liveTicks.ticks$.subscribe((tick) => {
      this.ticksReceived.update((count) => count + 1);
      logActivity(`Instancia leak #${this.instanceId} recibió el tick ${tick}`);
    });
  }

  ngOnDestroy(): void {
    logActivity(
      `Instancia leak #${this.instanceId} destruida por Angular — la subscription NO se limpió`,
    );
  }
}
