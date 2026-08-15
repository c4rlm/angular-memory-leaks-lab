import { ChangeDetectionStrategy, Component } from '@angular/core';
import { activityLog } from './activity-log';

@Component({
  selector: 'aml-subject-activity-log',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './activity-log.component.html',
  styleUrl: './activity-log.component.scss',
})
export class ActivityLogComponent {
  protected readonly entries = activityLog;
}
