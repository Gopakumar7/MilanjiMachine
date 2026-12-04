import { DesignCategory } from '../models';

export interface NavigationItem {
  readonly label: string;
  readonly route: string;
  readonly icon: string;
  readonly description: string;
}

export const APP_NAVIGATION_ITEMS: readonly NavigationItem[] = [
  {
    label: 'Dashboard',
    route: '/dashboard',
    icon: 'grid',
    description: 'Project overview, status, and quick links',
  },
  {
    label: 'Design Library',
    route: '/design-library',
    icon: 'layers',
    description: 'Browse sample Mehendi patterns and categories',
  },
  {
    label: 'Design Editor',
    route: '/design-editor',
    icon: 'edit',
    description: 'Workspace reserved for SVG import and positioning',
  },
  {
    label: 'Machine Simulator',
    route: '/machine-simulator',
    icon: 'cpu',
    description: 'Virtual XY machine bed and G-code inspection',
  },
  {
    label: 'Machine Configuration',
    route: '/machine-configuration',
    icon: 'sliders',
    description: 'Editable machine envelope and speed parameters',
  },
  {
    label: 'Experiments',
    route: '/experiments',
    icon: 'flask',
    description: 'Engineering trials, observations, and test logs',
  },
  {
    label: 'Project Information',
    route: '/project-information',
    icon: 'info',
    description: 'Vision, architecture, roadmap, and safety principles',
  },
];

export const DESIGN_CATEGORIES: readonly DesignCategory[] = [
  'Floral',
  'Traditional',
  'Geometric',
  'Motifs',
];

export const MACHINE_CONFIG_STORAGE_KEY = 'milanji_machine_configuration_v1';
