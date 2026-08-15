import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'aml-episode-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './episode-section.component.html',
  styleUrl: './episode-section.component.scss',
})
export class EpisodeSectionComponent {
  readonly heading = input.required<string>();
}
