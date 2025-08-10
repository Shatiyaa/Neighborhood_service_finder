import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, FormsModule], 
  
  templateUrl: './admin.component.html',
  styleUrls: ['./admin.component.css'],
})
export class AdminComponent {
  username: string = '';
  viewProfilePage: boolean = false;
  addServicePage: boolean = false;
  acceptRequestsPage: boolean = false;
  editServicePage: boolean = false;
  editable: boolean = false;

  user: any = {
    username: '',
    email: '',
    address: '',
    phone: '',
    companyName: ''
  };
  originalUser: any = {};
  newService: any = {
    serviceName: '',
    ratePerHour: null,
    serviceImage: null
  };
  selectedService: any = {
    _id: '',
    serviceName: '',
    ratePerHour: null,
    serviceImage: ''
  };
  originalService: any = {};
  bookings: any[] = [];
  services: any[] = [];

  constructor(private router: Router, private http: HttpClient) {}

  ngOnInit() {
    this.username = localStorage.getItem('username') || '';
    this.fetchServices();
  }

  fetchUserDetails() {
    const email = localStorage.getItem('email') || '';
    this.http.get<any>(`http://localhost:3000/api/users/email/${email}`)
      .subscribe(
        (res) => {
          this.user = res;
          this.originalUser = { ...this.user };
          this.editable = true;
        },
        (error) => {
          console.error(error);
          alert('Failed to fetch user details');
        }
      );
  }

  fetchServices() {
    const userId = localStorage.getItem('userId') || '';
    if (!userId) {
      console.error('No userId found in localStorage');
      this.services = [];
      return;
    }
    this.http.get<any[]>(`http://localhost:3000/api/services?createdBy=${userId}`).subscribe(
      (res) => {
        this.services = res;
      },
      (error) => {
        console.error('Error fetching services:', error);
        alert('Failed to fetch services');
        this.services = [];
      }
    );
  }

  getImageUrl(imagePath: string): string {
    return `http://localhost:3000/${imagePath}`;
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
    this.addServicePage = false;
    this.acceptRequestsPage = false;
    this.editServicePage = false;
    this.editable = false;
    this.fetchUserDetails();
  }

  addService() {
    this.addServicePage = true;
    this.viewProfilePage = false;
    this.acceptRequestsPage = false;
    this.editServicePage = false;
  }

  acceptRequests() {
    this.acceptRequestsPage = true;
    this.viewProfilePage = false;
    this.addServicePage = false;
    this.editServicePage = false;
    this.fetchBookings();
  }

  editService(service: any) {
    this.selectedService = { ...service };
    this.originalService = { ...service };
    this.editServicePage = true;
    this.viewProfilePage = false;
    this.addServicePage = false;
    this.acceptRequestsPage = false;
  }

  saveEditedService() {
    if (!this.selectedService.ratePerHour) {
      alert('Please enter a valid rate per hour.');
      return;
    }
    this.http.put(`http://localhost:3000/api/services/${this.selectedService._id}`, {
      ratePerHour: this.selectedService.ratePerHour
      }).subscribe(
      (res: any) => {
        alert(res.message || 'Service updated successfully');
        this.editServicePage = false;
        this.fetchServices();
      },
      (error) => {
        console.error(error);
        alert('Failed to update service');
      }
    );
  }

  resetEditServiceForm() {
    this.selectedService = { ...this.originalService };
  }

  deleteService(serviceId: string) {
    if (confirm('Are you sure you want to delete this service?')) {
      this.http.delete(`http://localhost:3000/api/services/${serviceId}`).subscribe(
        (res: any) => {
          alert(res.message || 'Service deleted successfully');
          this.fetchServices();
        },
        (error) => {
          console.error(error);
          alert('Failed to delete service');
        }
      );
    }
  }

  fetchBookings() {
    const userId = localStorage.getItem('userId') || '';
    this.http.get<any[]>(`http://localhost:3000/api/bookings?userId=${userId}`).subscribe(
      (res) => {
        this.bookings = res;
      },
      (error) => {
        console.error(error);
        alert('Failed to fetch bookings');
      }
    );
  }

  acceptBooking(bookingId: string) {
    const userId = localStorage.getItem('userId') || '';
    this.http
      .put<any>(`http://localhost:3000/api/bookings/${bookingId}/accept?userId=${userId}`, {})
      .subscribe(
        (res) => {
          alert('Booking accepted successfully');
          this.fetchBookings();
        },
        (error) => {
          console.error(error);
          alert(error.error?.message || 'Failed to accept booking');
        }
      );
  }

  saveProfile() {
    if (!this.user.address || !/^[0-9]{10}$/.test(this.user.phone)) {
      alert('Please fill address and 10-digit phone number correctly.');
      return;
    }
    this.http.put(`http://localhost:3000/api/users/${this.user.email}`, {
      address: this.user.address,
      phone: this.user.phone,
      companyName: this.user.companyName
    }).subscribe(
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

  onFileSelected(event: any) {
    const file = event.target.files[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        alert('Please upload a valid image file (e.g., PNG, JPEG).');
        this.newService.serviceImage = null;
        return;
      }
      this.newService.serviceImage = file;
    }
  }

  saveService() {
    // Validation checks with specific error messages
    const errors: string[] = [];

    if (!this.newService.serviceName || this.newService.serviceName.trim() === '') {
      errors.push('Service Name is required.');
    }

    if (!this.newService.ratePerHour || this.newService.ratePerHour <= 0) {
      errors.push('Rate per Hour must be a positive number.');
    }

    if (!this.newService.serviceImage) {
      errors.push('Service Image is required.');
    }

    if (errors.length > 0) {
      alert('Please fix the following errors:\n- ' + errors.join('\n- '));
      return;
    }

    const userId = localStorage.getItem('userId');
    if (!userId) {
      alert('User ID is missing. Please log in again.');
      this.router.navigate(['/login']);
      return;
    }

    const formData = new FormData();
    formData.append('serviceName', this.newService.serviceName);
    formData.append('ratePerHour', this.newService.ratePerHour.toString());
    formData.append('serviceImage', this.newService.serviceImage);
    formData.append('createdBy', userId);

    this.http.post('http://localhost:3000/api/services', formData)
      .subscribe(
        (res: any) => {
          alert(res.message || 'Service added successfully');
          this.resetServiceForm();
          this.addServicePage = false;
          this.fetchServices();
        },
        (error) => {
          console.error('Error adding service:', error);
          alert(error.error?.error || 'Failed to add service');
        }
      );
  }

  resetServiceForm() {
    this.newService = {
      serviceName: '',
      ratePerHour: null,
      serviceImage: null
    };
  }

  backToHome() {
    this.viewProfilePage = false;
    this.addServicePage = false;
    this.acceptRequestsPage = false;
    this.editServicePage = false;
    this.fetchServices();
  }

  isAddServiceFormValid(): boolean {
    return (
      this.newService.serviceName &&
      this.newService.serviceName.trim() !== '' &&
      this.newService.ratePerHour &&
      this.newService.ratePerHour > 0 &&
      this.newService.serviceImage !== null
    );
  }
}