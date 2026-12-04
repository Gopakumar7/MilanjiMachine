import { Component, output } from '@angular/core';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-header',
  standalone: true,
  templateUrl: './header.component.html',
  styleUrl: './header.component.css',
})
export class HeaderComponent {
  readonly appName = environment.appName;
  readonly appSubtitle = environment.appSubtitle;
  readonly appVersion = environment.appVersion;
  readonly milestone = environment.currentMilestone;

  readonly toggleSidebar = output<void>();
}
