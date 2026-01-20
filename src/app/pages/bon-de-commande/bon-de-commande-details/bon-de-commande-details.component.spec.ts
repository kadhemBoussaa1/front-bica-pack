import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BonDeCommandeDetailsComponent } from './bon-de-commande-details.component';

describe('BonDeCommandeDetailsComponent', () => {
  let component: BonDeCommandeDetailsComponent;
  let fixture: ComponentFixture<BonDeCommandeDetailsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BonDeCommandeDetailsComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(BonDeCommandeDetailsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
