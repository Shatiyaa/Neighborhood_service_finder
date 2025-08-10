import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router'; 
import { SignupComponent } from './signup/signup.component'; 
import { LoginComponent } from './login/login.component'; 

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet], 
  templateUrl: './app.component.html',
})
export class AppComponent {
  title = 'frontend';
}
