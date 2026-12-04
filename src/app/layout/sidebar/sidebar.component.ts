import { Component, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { APP_NAVIGATION_ITEMS, NavigationItem } from '../../core/constants/app.constants';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.css',
})
export class SidebarComponent {
  readonly isOpen = input<boolean>(false);
  readonly navigate = output<void>();

  readonly navItems: readonly NavigationItem[] = APP_NAVIGATION_ITEMS;
}
