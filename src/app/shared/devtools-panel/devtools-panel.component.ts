import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'aml-devtools-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './devtools-panel.component.html',
  styleUrl: './devtools-panel.component.scss',
})
export class DevtoolsPanelComponent {
  readonly heading = input<string>('Investigación con Chrome DevTools');
  readonly items = input.required<readonly string[]>();
}
