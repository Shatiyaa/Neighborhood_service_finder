import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Location } from '@angular/common';

@Component({
  selector: 'app-customer',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './customer.component.html',
  styleUrls: ['./customer.component.css'],
})
export class CustomerComponent {
  username: string = '';
  services: any[] = [];
  filteredServices: any[] = []; // New array for filtered services
  bookings: any[] = [];
  viewProfilePage: boolean = false;
  viewBookingsPage: boolean = false;
  editable: boolean = false;
  searchLocation: string = ''; // New property for search input
  user: any = {
    username: '',
    email: '',
    address: '',
    phone: '',
  };
  originalUser: any = {};

  constructor(private router: Router, private http: HttpClient, private location: Location) {}

  ngOnInit() {
    this.username = localStorage.getItem('username') || '';
    this.fetchServices();
  }

  fetchServices() {
    this.http.get<any[]>('http://localhost:3000/api/services').subscribe(
      (res) => {
        this.services = res;
        this.filteredServices = res; // Initialize filteredServices with all services
      },
      (error) => {
        console.error(error);
        alert('Failed to fetch services');
      }
    );
  }

  // New method to filter services based on searchLocation
  filterServices() {
    if (!this.searchLocation.trim()) {
      this.filteredServices = this.services; // Show all services if search is empty
    } else {
      const searchTerm = this.searchLocation.trim().toLowerCase();
      this.filteredServices = this.services.filter((service) =>
        service.createdBy?.address?.toLowerCase().includes(searchTerm)
      );
    }
  }

  fetchUserDetails() {
    const email = localStorage.getItem('email') || '';
    this.http.get<any>(`http://localhost:3000/api/users/email/${email}`).subscribe(
      (res) => {
        this.user = res;
        this.originalUser = { ...this.user };
      },
      (error) => {
        console.error(error);
        alert('Failed to fetch user details');
      }
    );
  }

  fetchBookings() {
    const email = localStorage.getItem('email') || '';
    this.http.get<any[]>(`http://localhost:3000/api/bookings/customer/${email}`).subscribe(
      (res) => {
        this.bookings = res;
      },
      (error) => {
        console.error(error);
        alert('Failed to fetch bookings');
      }
    );
  }

  getInitial() {
    return this.username ? this.username.charAt(0).toUpperCase() : '';
  }

  logout() {
    localStorage.clear();
    this.router.navigate(['/login'], { replaceUrl: true });
  }

  viewProfile() {
    this.viewProfilePage = true;
    this.viewBookingsPage = false;
    this.fetchUserDetails();
  }

  viewBookings() {
    this.viewBookingsPage = true;
    this.viewProfilePage = false;
    this.fetchBookings();
    const pollingInterval = setInterval(() => {
      if (!this.viewBookingsPage) {
        clearInterval(pollingInterval);
        return;
      }
      this.fetchBookings();
    }, 5000);
  }

  saveProfile() {
    if (!this.user.address || !/^[0-9]{10}$/.test(this.user.phone)) {
      alert('Please fill address and 10-digit phone number correctly.');
      return;
    }

    this.http
      .put(`http://localhost:3000/api/users/${this.user.email}`, {
        address: this.user.address,
        phone: this.user.phone,
      })
      .subscribe(
        (res: any) => {
          alert(res.message || 'Profile updated successfully');
          this.viewProfilePage = false;
          this.editable = false;
        },
        (error) => {
          console.error(error);
          alert('Failed to update profile');
        }
      );
  }

  resetProfile() {
    this.user = { ...this.originalUser };
    this.editable = false;
  }

  backToHome() {
    this.viewProfilePage = false;
    this.viewBookingsPage = false;
  }

  viewService(serviceId: string) {
    this.router.navigate(['/service-details', serviceId]);
  }

  bookService(serviceId: string) {
    this.router.navigate(['/book-service', serviceId]);
  }

  getImageUrl(imagePath: string): string {
    return `http://localhost:3000/${imagePath}`;
  }
}