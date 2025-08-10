import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import html2canvas from 'html2canvas';

@Component({
  selector: 'app-payment',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './payment.component.html',
  styleUrls: ['./payment.component.css'],
})
export class PaymentComponent {
  bookingPayload: any = {};
  address: string = '';
  totalPrice: number = 0;
  bookingId: string | null = null;
  paymentCompleted: boolean = false;
  paymentDate: string = '';

  constructor(private router: Router, private http: HttpClient) {
    this.bookingPayload = history.state.bookingPayload || {};
    this.totalPrice = this.bookingPayload.totalPrice || 0;
    console.log('Booking payload:', this.bookingPayload);
  }

  submitPayment() {
    if (!this.address) {
      alert('Please provide an address');
      return;
    }

    const payload = {
      ...this.bookingPayload,
      address: this.address,
    };

    this.http.post<any>('http://localhost:3000/api/bookings', payload).subscribe(
      (res) => {
        alert('Payment successful and booking confirmed');
        this.bookingId = res.booking._id;
        this.paymentCompleted = true;
        this.paymentDate = new Date().toLocaleString();
      },
      (error) => {
        console.error('Payment error:', error);
        alert(error.error?.message || 'Failed to process payment');
      }
    );
  }

  back() {
    if (confirm('Are you sure you want to cancel the transaction?')) {
      this.router.navigate(['/customer']);
    }
  }

  generateReceipt() {
    if (!this.bookingId) {
      alert('No booking ID available. Please complete payment first.');
      return;
    }

    // Fetch booking details to ensure all data is available
    this.http.get<any>(`http://localhost:3000/api/bookings/${this.bookingId}`).subscribe(
      (booking) => {
        // Update bookingPayload with fetched data, including imageUrl
        this.bookingPayload = {
          ...this.bookingPayload,
          serviceName: booking.service.serviceName,
          companyName: booking.service.companyName,
          bookingDate: new Date(booking.bookingDate),
          bookingTime: booking.bookingTime,
          customerName: booking.customerName,
          email: booking.email,
          phone: booking.phone,
          location: booking.location,
          imageUrl: booking.service.imageUrl || 'https://via.placeholder.com/150', // Fallback image if none provided
        };

        // Wait for images to load before capturing
        const receiptElement = document.getElementById('receipt');
        if (receiptElement) {
          const img = receiptElement.querySelector('img');
          if (img && img.complete) {
            // Image is already loaded
            this.captureReceipt(receiptElement);
          } else if (img) {
            // Wait for image to load
            img.onload = () => this.captureReceipt(receiptElement);
            img.onerror = () => {
              console.error('Image failed to load');
              this.captureReceipt(receiptElement); // Proceed without image
            };
          } else {
            // No image, proceed directly
            this.captureReceipt(receiptElement);
          }
        } else {
          alert('Receipt element not found.');
        }
      },
      (error) => {
        console.error('Error fetching booking details:', error);
        alert('Failed to fetch booking details: ' + (error.error?.message || 'Unknown error'));
      }
    );
  }

  private captureReceipt(receiptElement: HTMLElement) {
    html2canvas(receiptElement).then((canvas) => {
      const imgData = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = imgData;
      link.download = `receipt_${this.bookingId}.png`;
      link.click();
      alert('Receipt image downloaded successfully!');
      this.router.navigate(['/customer']);
    }).catch((error) => {
      console.error('Error generating image:', error);
      alert('Failed to generate receipt image.');
    });
  }
}