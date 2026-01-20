import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BonDeCommandeInkDetailsComponent } from './bon-de-commande-ink-details.component';

describe('BonDeCommandeInkDetailsComponent', () => {
  let component: BonDeCommandeInkDetailsComponent;
  let fixture: ComponentFixture<BonDeCommandeInkDetailsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BonDeCommandeInkDetailsComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(BonDeCommandeInkDetailsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
