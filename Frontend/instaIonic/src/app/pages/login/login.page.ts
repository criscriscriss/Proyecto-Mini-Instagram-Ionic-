import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  IonHeader, IonToolbar, IonTitle, IonContent,
  IonItem, IonInput, IonButton, IonText,
  IonSegment, IonSegmentButton, IonLabel
} from '@ionic/angular/standalone';
import { FormsModule } from '@angular/forms';
import { Auth } from '../../services/auth';
import { Router } from '@angular/router';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: true,
  imports: [IonHeader, IonToolbar, IonTitle, IonContent,
    IonItem, IonInput, IonButton, IonText,
    IonSegment, IonSegmentButton, IonLabel,
    FormsModule, CommonModule]
})
export class LoginPage implements OnInit {

    email = ''; password = ''; name = ''; username = ''; isRegister = false; error = '';

    constructor(private auth: Auth, private router: Router) {}

    ngOnInit(): void {}

    submit() {
      if (this.isRegister) {
        this.auth.register({
          name: this.name,
          email: this.email,
          password: this.password,
          username: this.username
        }).subscribe({
          next: res => {
            this.auth.setToken(res.token);
            this.auth.setUserId(res.user.id);
            this.router.navigateByUrl('/feed');
          },
          error: _ => this.error = 'No se pudo registrar'
        });
      } else {
        this.auth.login(this.email, this.password).subscribe({
          next: res => {
            this.auth.setToken(res.token);
            this.auth.setUserId(res.user.id);
            this.router.navigateByUrl('/feed');
          },
          error: _ => this.error = 'Credenciales inválidas'
        });
      }
    }

}
