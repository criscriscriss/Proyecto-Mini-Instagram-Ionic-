import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonList,
  IonItem, IonAvatar, IonLabel, IonBadge, IonButtons,
  IonBackButton, IonNote, IonSkeletonText, IonIcon,
  IonModal, IonButton, ToastController
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { addOutline, chatbubbleEllipsesOutline } from 'ionicons/icons';
import { Api } from '../../services/api';

@Component({
  selector: 'app-chat-list',
  templateUrl: './chat-list.page.html',
  styleUrls: ['./chat-list.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    IonHeader, IonToolbar, IonTitle, IonContent, IonList,
    IonItem, IonAvatar, IonLabel, IonBadge, IonButtons,
    IonBackButton, IonNote, IonSkeletonText, IonIcon,
    IonModal, IonButton
  ]
})
export class ChatListPage implements OnInit, OnDestroy {

  conversations: any[] = [];
  friends: any[] = [];
  loading = true;
  showFriendsModal = false;

  private pollInterval: any;
  private prevUnreadMap: { [id: number]: number } = {};
  private isFirstLoad = true;

  constructor(
    private api: Api,
    private router: Router,
    private toastCtrl: ToastController
  ) {
    addIcons({ addOutline, chatbubbleEllipsesOutline });
  }

  ngOnInit() {
    this.load();
    this.pollInterval = setInterval(() => this.load(), 5000);
  }

  ngOnDestroy() {
    clearInterval(this.pollInterval);
  }

  load() {
    this.api.getConversations().subscribe({
      next: res => {
        if (!this.isFirstLoad) {
          this.detectNewMessages(res);
        }
        // Actualizar mapa de no leídos
        for (const conv of res) {
          this.prevUnreadMap[conv.friend?.id] = conv.unread_count ?? 0;
        }
        this.conversations = res;
        this.loading = false;
        this.isFirstLoad = false;
      },
      error: () => { this.loading = false; }
    });
  }

  private detectNewMessages(fresh: any[]) {
    for (const conv of fresh) {
      const friendId = conv.friend?.id;
      const prevCount = this.prevUnreadMap[friendId] ?? 0;
      if ((conv.unread_count ?? 0) > prevCount) {
        this.showNewMessageToast(conv.friend, conv.last_message?.content);
      }
    }
  }

  private async showNewMessageToast(friend: any, content: string) {
    const name = friend?.profile?.username || friend?.name || 'Alguien';
    const preview = content?.length > 40 ? content.slice(0, 40) + '…' : content;
    const toast = await this.toastCtrl.create({
      message: `💬 ${name}: ${preview}`,
      duration: 6000,
      position: 'top',
      color: 'dark',
      buttons: [{
        text: 'Abrir',
        handler: () => {
          this.router.navigateByUrl('/chat', { state: { friend } });
        }
      }]
    });
    toast.present();
  }

  openNewChatModal() {
    this.api.getFriends().subscribe(res => {
      this.friends = res;
      this.showFriendsModal = true;
    });
  }

  startChat(friend: any) {
    this.showFriendsModal = false;
    this.router.navigateByUrl('/chat', { state: { friend } });
  }

  openChat(conv: any) {
    this.router.navigateByUrl('/chat', { state: { friend: conv.friend } });
  }

  formatTime(dateStr: string): string {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1)  return 'ahora';
    if (diffMin < 60) return `${diffMin}m`;
    const diffH = Math.floor(diffMin / 60);
    if (diffH < 24)   return `${diffH}h`;
    return d.toLocaleDateString('es', { day: '2-digit', month: '2-digit' });
  }
}
