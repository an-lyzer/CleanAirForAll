import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ControlAdmin } from './control-admin';

describe('ControlAdmin', () => {
  let component: ControlAdmin;
  let fixture: ComponentFixture<ControlAdmin>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ControlAdmin]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ControlAdmin);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
