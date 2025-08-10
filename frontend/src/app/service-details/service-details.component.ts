import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-service-details',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './service-details.component.html',
  styleUrls: ['./service-details.component.css'],
})
export class ServiceDetailsComponent {
  username: string = '';
  service: any = null;

  constructor(private route: ActivatedRoute, private router: Router, private http: HttpClient) {}

  ngOnInit() {
    this.username = localStorage.getItem('username') || '';
    const serviceId = this.route.snapshot.paramMap.get('id');
    if (serviceId) {
      this.fetchServiceDetails(serviceId);
    }
  }

  fetchServiceDetails(serviceId: string) {
    this.http.get<any>(`http://localhost:3000/api/services/${serviceId}`).subscribe(
      (res) => {
        this.service = res;
      },
      (error) => {
        console.error(error);
        alert('Failed to fetch service details');
      }
    );
  }

  getInitial() {
    return this.username ? this.username.charAt(0).toUpperCase() : '';
  }

  logout() {
    localStorage.clear();
    this.router.navigate(['/login']);
  }

  getImageUrl(imagePath: string): string {
    return `http://localhost:3000/${imagePath}`;
  }

  backToHome() {
    this.router.navigate(['/customer']);
  }
}