import { Component, OnInit, OnDestroy, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonFooter,
  IonItem, IonInput, IonButton, IonIcon, IonButtons,
  IonBackButton, IonAvatar
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { send } from 'ionicons/icons';
import { Api } from '../../services/api';
import { Auth } from '../../services/auth';

@Component({
  selector: 'app-chat',
  templateUrl: './chat.page.html',
  styleUrls: ['./chat.page.scss'],
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    IonHeader, IonToolbar, IonTitle, IonContent, IonFooter,
    IonItem, IonInput, IonButton, IonIcon, IonButtons,
    IonBackButton, IonAvatar
  ]
})
export class ChatPage implements OnInit, OnDestroy {

  @ViewChild(IonContent) ionContent!: IonContent;

  friend: any = null;
  messages: any[] = [];
  newMessage = '';
  currentUserId: number | null = null;
  private pollInterval: any;

  constructor(
    private router: Router,
    private api: Api,
    private auth: Auth
  ) {
    addIcons({ send });
  }

  ngOnInit() {
    const nav = this.router.getCurrentNavigation();
    if (nav?.extras?.state?.['friend']) {
      this.friend = nav.extras.state['friend'];
    } else {
      this.router.navigateByUrl('/chat-list');
      return;
    }

    // ID disponible inmediatamente desde localStorage — sin llamada HTTP
    this.currentUserId = this.auth.getUserId();

    this.loadMessages();
    this.pollInterval = setInterval(() => this.loadMessages(), 5000);
  }

  ngOnDestroy() {
    clearInterval(this.pollInterval);
  }

  loadMessages() {
    if (!this.friend) return;
    this.api.getMessageHistory(this.friend.id).subscribe(msgs => {
      this.messages = msgs;
      setTimeout(() => this.ionContent?.scrollToBottom(200), 50);
    });
  }

  send() {
    if (!this.newMessage.trim() || !this.friend) return;
    const content = this.newMessage;
    this.newMessage = '';
    this.api.sendMessage(this.friend.id, content).subscribe(msg => {
      this.messages.push(msg);
      setTimeout(() => this.ionContent?.scrollToBottom(200), 50);
    });
  }

  isMine(msg: any): boolean {
    return msg.sender_id === this.currentUserId;
  }

  formatTime(dateStr: string): string {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });
  }
}
