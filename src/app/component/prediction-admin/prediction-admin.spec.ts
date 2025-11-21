import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PredictionAdmin } from './prediction-admin';

describe('PredictionAdmin', () => {
  let component: PredictionAdmin;
  let fixture: ComponentFixture<PredictionAdmin>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PredictionAdmin]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PredictionAdmin);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
