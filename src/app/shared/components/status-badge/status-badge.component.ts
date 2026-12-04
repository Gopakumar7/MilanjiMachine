import { Component, input } from '@angular/core';

export type BadgeTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  template: `<span class="badge" [class]="'badge badge--' + tone()">{{ label() }}</span>`,
  styles: [
    `
      .badge {
        display: inline-flex;
        align-items: center;
        padding: 0.2rem 0.6rem;
        border-radius: 999px;
        font-size: 0.75rem;
        font-weight: 600;
        letter-spacing: 0.02em;
        white-space: nowrap;
      }
      .badge--neutral {
        background: #e8edf3;
        color: #334155;
      }
      .badge--info {
        background: #e0f2fe;
        color: #075985;
      }
      .badge--success {
        background: #dcfce7;
        color: #166534;
      }
      .badge--warning {
        background: #fef3c7;
        color: #92400e;
      }
      .badge--danger {
        background: #fee2e2;
        color: #991b1b;
      }
    `,
  ],
})
export class StatusBadgeComponent {
  readonly label = input.required<string>();
  readonly tone = input<BadgeTone>('neutral');
}
