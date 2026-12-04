import { Component, input } from '@angular/core';
import { BadgeTone, StatusBadgeComponent } from '../status-badge/status-badge.component';

@Component({
  selector: 'app-page-header',
  standalone: true,
  imports: [StatusBadgeComponent],
  template: `
    <header class="page-header">
      <div class="page-header__text">
        <div class="page-header__title-row">
          <h1 class="page-header__title">{{ title() }}</h1>
          @if (badgeLabel()) {
            <app-status-badge [label]="badgeLabel()!" [tone]="badgeTone()" />
          }
        </div>
        @if (subtitle()) {
          <p class="page-header__subtitle">{{ subtitle() }}</p>
        }
      </div>
      <div class="page-header__actions">
        <ng-content />
      </div>
    </header>
  `,
  styles: [
    `
      .page-header {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-start;
        justify-content: space-between;
        gap: 1rem;
        margin-bottom: 1.5rem;
        padding-bottom: 1rem;
        border-bottom: 1px solid var(--border-color);
      }
      .page-header__title-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.75rem;
      }
      .page-header__title {
        margin: 0;
        font-size: 1.5rem;
        font-weight: 600;
        color: var(--text-primary);
        letter-spacing: -0.01em;
      }
      .page-header__subtitle {
        margin: 0.35rem 0 0;
        font-size: 0.925rem;
        color: var(--text-secondary);
        max-width: 68ch;
      }
      .page-header__actions {
        display: flex;
        align-items: center;
        gap: 0.5rem;
      }
    `,
  ],
})
export class PageHeaderComponent {
  readonly title = input.required<string>();
  readonly subtitle = input<string>('');
  readonly badgeLabel = input<string | null>(null);
  readonly badgeTone = input<BadgeTone>('info');
}
