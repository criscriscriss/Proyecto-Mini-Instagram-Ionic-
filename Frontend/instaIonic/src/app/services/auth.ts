import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Injectable({
  providedIn: 'root',
})
export class Auth {

  private tokenKey  = 'token';
  private userIdKey = 'userId';
  private apiUrl = 'http://127.0.0.1:8000/api/';

  constructor(private http: HttpClient) {}

  login(email: string, password: string) {
    return this.http.post<{user:any, token:string}>(this.apiUrl + 'login', { email, password });
  }

  register(data: {name:string; email:string; password:string; username:string}) {
    return this.http.post<{user:any, token:string}>(this.apiUrl +  'register', data);
  }

  setToken(token: string)  { localStorage.setItem(this.tokenKey, token); }
  getToken(): string | null { return localStorage.getItem(this.tokenKey); }

  setUserId(id: number)    { localStorage.setItem(this.userIdKey, String(id)); }
  getUserId(): number | null {
    const v = localStorage.getItem(this.userIdKey);
    return v ? Number(v) : null;
  }

  logout() {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.userIdKey);
  }

  logoutRemote() {
    const token = this.getToken();
    if (!token) { this.logout(); return; }
    return this.http.post(
      this.apiUrl + 'logout',
      {},
      { headers: { Authorization: `Bearer ${token}` } }
    );
  }

}
