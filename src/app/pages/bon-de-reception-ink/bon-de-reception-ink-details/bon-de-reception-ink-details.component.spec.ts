import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BonDeReceptionInkDetailsComponent } from './bon-de-reception-ink-details.component';

describe('BonDeReceptionInkDetailsComponent', () => {
  let component: BonDeReceptionInkDetailsComponent;
  let fixture: ComponentFixture<BonDeReceptionInkDetailsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BonDeReceptionInkDetailsComponent]
    })
      .compileComponents();

    fixture = TestBed.createComponent(BonDeReceptionInkDetailsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
