import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'aml-steps-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './steps-panel.component.html',
  styleUrl: './steps-panel.component.scss',
})
export class StepsPanelComponent {
  readonly heading = input.required<string>();
  readonly steps = input.required<readonly string[]>();
}
