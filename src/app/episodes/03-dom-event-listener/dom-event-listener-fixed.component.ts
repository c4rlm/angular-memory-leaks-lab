import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DevtoolsPanelComponent } from '../../shared/devtools-panel/devtools-panel.component';
import { EpisodeSectionComponent } from '../../shared/episode-section/episode-section.component';
import { EpisodeShellComponent } from '../../shared/episode-shell/episode-shell.component';
import { StepsPanelComponent } from '../../shared/steps-panel/steps-panel.component';
import { ActivityLogComponent } from './activity-log.component';
import { logActivity, nextInstanceId } from './activity-log';
import {
  GLOBAL_PULSE_EVENT,
  devtoolsChecklist,
  reproductionSteps,
  verificationSteps,
} from './content';

@Component({
  selector: 'aml-dom-event-listener-fixed',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    EpisodeShellComponent,
    EpisodeSectionComponent,
    StepsPanelComponent,
    DevtoolsPanelComponent,
    ActivityLogComponent,
  ],
  templateUrl: './dom-event-listener-fixed.component.html',
  styleUrl: './dom-event-listener-fixed.component.scss',
})
export class DomEventListenerFixedComponent implements OnInit, OnDestroy {
  protected readonly instanceId = nextInstanceId();
  protected readonly pulsesReceived = signal(0);
  protected readonly reproductionSteps = reproductionSteps;
  protected readonly verificationSteps = verificationSteps;
  protected readonly devtoolsChecklist = devtoolsChecklist;

  private readonly onPulse = (): void => {
    this.pulsesReceived.update((count) => count + 1);
    logActivity(`Instancia fixed #${this.instanceId} recibió un pulso global`);
  };

  ngOnInit(): void {
    logActivity(`Instancia fixed #${this.instanceId} creada y registrada en window`);
    window.addEventListener(GLOBAL_PULSE_EVENT, this.onPulse);
  }

  protected emitGlobalPulse(): void {
    window.dispatchEvent(new CustomEvent(GLOBAL_PULSE_EVENT));
  }

  ngOnDestroy(): void {
    window.removeEventListener(GLOBAL_PULSE_EVENT, this.onPulse);
    logActivity(
      `Instancia fixed #${this.instanceId} destruida por Angular — el listener se eliminó correctamente`,
    );
  }
}
