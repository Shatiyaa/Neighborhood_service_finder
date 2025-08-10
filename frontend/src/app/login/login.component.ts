import { Component } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, CommonModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css'],
})
export class LoginComponent {
  credentials = { email: '', password: '' };
  message: string | null = null;
  error: string | null = null;

  constructor(private http: HttpClient, private router: Router) {}

  onLogin() {
    this.http.post('http://localhost:3000/api/login', this.credentials).subscribe({
      next: (response: any) => {
        this.message = response.message;
        this.error = null;

        // Store user data in localStorage
        localStorage.setItem('userType', response.userType);
        localStorage.setItem('username', response.username);
        localStorage.setItem('email', this.credentials.email);
        localStorage.setItem('userId', response.userId); // 🛠️ Add userId here

        // Navigate based on user type
        if (response.userType === 'consumer') {
          this.router.navigate(['/customer']);
        } else if (response.userType === 'serviceProvider') {
          this.router.navigate(['/admin']);
        }
      },
      error: (err) => {
        this.error = err.error.error || 'Login failed';
        this.message = null;
      },
    });
  }
}