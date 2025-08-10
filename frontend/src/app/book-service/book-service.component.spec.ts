import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BookServiceComponent } from './book-service.component';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';

describe('BookServiceComponent', () => {
  let component: BookServiceComponent;
  let fixture: ComponentFixture<BookServiceComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BookServiceComponent],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: {
                get: (key: string) => (key === 'serviceId' ? '123' : key === 'totalPrice' ? '100' : null)
              }
            }
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(BookServiceComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should validate form correctly', () => {
    // Invalid form (initial state)
    expect(component.isFormValid()).toBeFalse();

    // Partially valid form
    component.bookingData = {
      customerName: 'John Doe',
      email: 'john@example.com',
      phone: '1234567890',
      location: 'City',
      address: '123 Street',
      bookingDate: '',
      bookingTime: '',
      serviceId: '123',
      totalPrice: 100
    };
    expect(component.isFormValid()).toBeFalse();

    // Valid form
    component.bookingData.bookingDate = new Date().toISOString().split('T')[0]; // Current date
    component.bookingData.bookingTime = '14:00';
    expect(component.isFormValid()).toBeTrue();

    // Invalid date (past month)
    const pastDate = new Date();
    pastDate.setMonth(pastDate.getMonth() - 1);
    component.bookingData.bookingDate = pastDate.toISOString().split('T')[0];
    expect(component.isFormValid()).toBeFalse();
  });
});