import { Component, inject } from '@angular/core';
import { DesignCategory, DesignComplexity } from '../../core/models';
import { DesignLibraryService } from '../../core/services';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { BadgeTone, StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-design-library',
  standalone: true,
  imports: [PageHeaderComponent, StatusBadgeComponent],
  templateUrl: './design-library.component.html',
  styleUrl: './design-library.component.css',
})
export class DesignLibraryComponent {
  private readonly designLibraryService = inject(DesignLibraryService);

  readonly categories: readonly (DesignCategory | 'All')[] = [
    'All',
    ...this.designLibraryService.categories,
  ];
  readonly selectedCategory = this.designLibraryService.selectedCategory;
  readonly designs = this.designLibraryService.filteredDesigns;

  selectCategory(category: DesignCategory | 'All'): void {
    this.designLibraryService.setCategoryFilter(category);
  }

  complexityTone(complexity: DesignComplexity): BadgeTone {
    switch (complexity) {
      case 'Low':
        return 'success';
      case 'Medium':
        return 'info';
      case 'High':
        return 'warning';
    }
  }
}
