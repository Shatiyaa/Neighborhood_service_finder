import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-book-service',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './book-service.component.html',
  styleUrls: ['./book-service.component.css'],
})
export class BookServiceComponent {
  bookingData = {
    customerName: '',
    email: '',
    phone: '',
    location: '',
    bookingDate: '',
    bookingTime: '',
  };

  serviceId: string = '';
  serviceDetails: any = null;
  totalPrice: number = 0;

  constructor(private route: ActivatedRoute, private router: Router, private http: HttpClient) {}
  minDate: string = '';

  ngOnInit() {
    this.serviceId = this.route.snapshot.paramMap.get('id') || '';
    const today = new Date();
    this.minDate = today.toISOString().split('T')[0];
  
    // Fetch user data from backend using userId
    const userId = localStorage.getItem('userId');
    if (userId) {
      this.fetchUserDetails(userId);
    }else{
      alert("Failed to fetch the details");
    }
  
    if (this.serviceId) {
      this.fetchServiceDetails();
    }
  }
  

  fetchServiceDetails() {
    this.http.get<any>(`http://localhost:3000/api/services/${this.serviceId}`).subscribe(
      (res) => {
        this.serviceDetails = res;
        // Calculate total price: Rate per hour * 8 hours + 18% GST
        const hours = 2;
        const gst = 0.18;
        this.totalPrice = res.ratePerHour * hours * (1 + gst);
      },
      (error) => {
        console.error(error);
        alert('Failed to fetch service details');
      }
    );
  }

  submitBooking() {
    const { customerName, email, phone, location, bookingDate, bookingTime } = this.bookingData;
  
    if (!customerName || !email || !phone || !location || !bookingDate || !bookingTime) {
      alert('Please fill all fields');
      return;
    }
  
    // Validate booking month
    const selectedDate = new Date(bookingDate);
    const currentDate = new Date();
  
    const selectedMonth = selectedDate.getMonth(); // 0-based
    const selectedYear = selectedDate.getFullYear();
    const currentMonth = currentDate.getMonth();
    const currentYear = currentDate.getFullYear();
  
    if (selectedYear < currentYear || (selectedYear === currentYear && selectedMonth < currentMonth)) {
      alert('Invalid booking date. The selected month has already ended.');
      return;
    }
  
    const bookingPayload = {
      serviceId: this.serviceId,
      customerName,
      email,
      phone,
      location,
      bookingDate,
      bookingTime,
      totalPrice: this.totalPrice,
    };
  
    console.log('Booking Payload:', bookingPayload);
    this.router.navigate(['/payment'], { state: { bookingPayload } });
  }

  goBack() {
    this.router.navigate(['/customer']); // or replace '/services' with your actual back route
  }
  
  fetchUserDetails(userId: string) {
    this.http.get<any>(`http://localhost:3000/api/users/id/${userId}`).subscribe(
      (res) => {
        this.bookingData.customerName = res.username || '';
        this.bookingData.email = res.email || '';
        this.bookingData.phone = res.phone || '';
        this.bookingData.location = res.address || ''; // Use 'address' instead of 'location'
      },
      (error) => {
        console.error('Failed to fetch user details:', error);
        alert('Failed to fetch user details. Please try again.');
      }
    );
  }
  
}