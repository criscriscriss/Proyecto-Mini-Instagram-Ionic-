import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonHeader, IonToolbar, IonTitle, IonContent,
  IonList, IonItem, IonAvatar, IonLabel, IonButton,
  IonButtons, IonInput, IonIcon, IonBadge, IonModal,
  ToastController
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  cameraOutline, exitOutline, chatbubblesOutline,
  heartOutline, heart, chatbubbleOutline, closeOutline,
  send, personAddOutline, peopleOutline
} from 'ionicons/icons';
import { Router } from '@angular/router';
import { Api } from '../../services/api';
import { Auth } from '../../services/auth';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

@Component({
  selector: 'app-feed',
  templateUrl: './feed.page.html',
  styleUrls: ['./feed.page.scss'],
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    IonHeader, IonToolbar, IonTitle, IonContent,
    IonList, IonItem, IonAvatar, IonLabel, IonButton,
    IonButtons, IonInput, IonIcon, IonBadge, IonModal
  ]
})
export class FeedPage implements OnInit, OnDestroy {

  posts: any[] = [];
  stories: any[] = [];
  base = 'http://127.0.0.1:8000/storage/';

  // Comentarios
  selectedPost: any = null;
  newComment = '';
  comments: any[] = [];
  showComments = false;

  // Búsqueda por nombre
  searchQuery = '';
  searchResults: any[] = [];
  showSearchDropdown = false;
  private searchSubject = new Subject<string>();

  // Badge mensajes no leídos
  unreadMessages = 0;
  private prevUnread = -1;
  private pollInterval: any;

  constructor(
    private api: Api,
    private router: Router,
    private auth: Auth,
    private toastCtrl: ToastController,
  ) {
    addIcons({
      cameraOutline, exitOutline, chatbubblesOutline,
      heartOutline, heart, chatbubbleOutline, closeOutline,
      send, personAddOutline, peopleOutline
    });
  }

  ngOnInit() {
    this.load();
    this.pollUnread();
    this.pollInterval = setInterval(() => this.pollUnread(), 10000);

    this.searchSubject.pipe(
      debounceTime(400),
      distinctUntilChanged()
    ).subscribe(q => this.runSearch(q));
  }

  ngOnDestroy() {
    clearInterval(this.pollInterval);
    this.searchSubject.complete();
  }

  load() {
    this.api.getFeed().subscribe(res => this.posts = res.data ?? res);
    this.api.getFriendsPosts().subscribe(res => this.stories = res);
  }

  pollUnread() {
    this.api.getUnreadCount().subscribe(async res => {
      if (this.prevUnread >= 0 && res.unread > this.prevUnread) {
        const diff = res.unread - this.prevUnread;
        const toast = await this.toastCtrl.create({
          message: `💬 Tienes ${diff} mensaje${diff > 1 ? 's' : ''} nuevo${diff > 1 ? 's' : ''}`,
          duration: 5000,
          position: 'top',
          color: 'dark',
          buttons: [{ text: 'Ver', handler: () => this.router.navigateByUrl('/chat-list') }]
        });
        toast.present();
      }
      this.prevUnread = res.unread;
      this.unreadMessages = res.unread;
    });
  }

  like(p: any) {
    this.api.likePost(p.id).subscribe(() => {
      p.likes = [...(p.likes ?? []), {}];
    });
  }

  goNewPost()  { this.router.navigateByUrl('/new-post'); }
  goFriends()  { this.router.navigateByUrl('/friends'); }
  goMessages() { this.router.navigateByUrl('/chat-list'); }

  imgUrl(path: string) { return this.base + path; }

  openComments(p: any) {
    this.selectedPost = p;
    this.showComments = true;
    this.api.getComments(p.id).subscribe(res => this.comments = res);
  }

  sendComment() {
    if (!this.selectedPost || !this.newComment.trim()) return;
    this.api.commentPost(this.selectedPost.id, this.newComment).subscribe(res => {
      this.comments.unshift(res);
      this.newComment = '';
    });
  }

  closeComments() {
    this.showComments = false;
    this.selectedPost = null;
    this.comments = [];
    this.newComment = '';
  }

  // ---- Stories ----
  openStory(groupIndex: number) {
    this.router.navigateByUrl('/story-viewer', {
      state: { stories: this.stories, groupIndex }
    });
  }

  // ---- Búsqueda ----
  onSearchInput(event: any) {
    const q = (event.detail?.value ?? '') as string;
    this.searchQuery = q;
    if (q.length < 2) {
      this.searchResults = [];
      this.showSearchDropdown = false;
      return;
    }
    this.searchSubject.next(q);
  }

  runSearch(q: string) {
    this.api.searchUsers(q).subscribe(res => {
      this.searchResults = res;
      this.showSearchDropdown = res.length > 0;
    });
  }

  selectUser(user: any) {
    this.showSearchDropdown = false;
    this.searchQuery = '';
    this.api.sendFriendRequest(user.id).subscribe();
  }

  closeDropdown() {
    this.showSearchDropdown = false;
    this.searchQuery = '';
  }

  logout() {
    this.auth.logoutRemote()?.subscribe({
      next:  () => { this.auth.logout(); this.router.navigateByUrl('/login', { replaceUrl: true }); },
      error: () => { this.auth.logout(); this.router.navigateByUrl('/login', { replaceUrl: true }); }
    });
  }
}
