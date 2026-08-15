import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'aml-episode-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './episode-shell.component.html',
  styleUrl: './episode-shell.component.scss',
})
export class EpisodeShellComponent {
  readonly episodeNumber = input.required<string>();
  readonly title = input.required<string>();
  readonly description = input.required<string>();
}
