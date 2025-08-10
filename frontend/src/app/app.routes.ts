import { Routes } from '@angular/router';
import { SignupComponent } from './signup/signup.component';
import { LoginComponent } from './login/login.component';
import { CustomerComponent } from './customer/customer.component';
import { AdminComponent } from './admin/admin.component';
import { ServiceDetailsComponent } from './service-details/service-details.component';
import { BookServiceComponent } from './book-service/book-service.component';
import { PaymentComponent } from './payment/payment.component';
export const appRoutes: Routes = [
  { path: '', component: SignupComponent },
  { path: 'login', component: LoginComponent },
  { path: 'customer', component: CustomerComponent },
  { path: 'service/:id', component: ServiceDetailsComponent },
  { path: '', redirectTo: '/login', pathMatch: 'full' },
  { path: 'admin', component: AdminComponent },
  { path: 'book-service/:id', component: BookServiceComponent},
  {path: 'payment', component: PaymentComponent}
];

