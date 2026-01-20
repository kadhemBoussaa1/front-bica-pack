import { TestBed } from '@angular/core/testing';

import { BonDeReceptionService } from './bon-de-reception.service';

describe('BonDeReceptionService', () => {
  let service: BonDeReceptionService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(BonDeReceptionService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
