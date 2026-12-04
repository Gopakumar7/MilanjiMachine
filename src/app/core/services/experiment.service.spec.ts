import { TestBed } from '@angular/core/testing';
import { ExperimentService } from './experiment.service';

describe('ExperimentService', () => {
  let service: ExperimentService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ExperimentService);
  });

  it('should provide sample experiment records', () => {
    expect(service.getAllExperiments().length).toBeGreaterThan(0);
  });

  it('should filter experiments by status', () => {
    const completed = service.getByStatus('Completed');
    expect(completed.length).toBeGreaterThan(0);
    expect(completed.every((exp) => exp.status === 'Completed')).toBe(true);
  });
});
