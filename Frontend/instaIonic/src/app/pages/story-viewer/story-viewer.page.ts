import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  IonContent, IonIcon, IonButton, IonFooter, IonToolbar,
  IonModal, IonHeader, IonTitle, IonButtons, IonItem,
  IonInput, IonList, IonLabel, IonAvatar
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { chevronBack, chevronForward, arrowBack, heart, heartOutline, chatbubbleOutline, send } from 'ionicons/icons';
import { Api } from '../../services/api';

@Component({
  selector: 'app-story-viewer',
  templateUrl: './story-viewer.page.html',
  styleUrls: ['./story-viewer.page.scss'],
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    IonContent, IonIcon, IonButton, IonFooter, IonToolbar,
    IonModal, IonHeader, IonTitle, IonButtons, IonItem,
    IonInput, IonList, IonLabel, IonAvatar
  ]
})
export class StoryViewerPage implements OnInit {

  stories: any[] = [];       // lista de grupos { user, posts[] }
  groupIndex = 0;            // índice del grupo (usuario) actual
  postIndex = 0;             // índice del post dentro del grupo

  base = 'http://127.0.0.1:8000/storage/';
  commentOpen = false;
  comments: any[] = [];
  newComment = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private api: Api
  ) {
    addIcons({ chevronBack, chevronForward, arrowBack, heart, heartOutline, chatbubbleOutline, send });
  }

  ngOnInit() {
    const nav = this.router.getCurrentNavigation();
    if (nav?.extras?.state?.['stories']) {
      this.stories = nav.extras.state['stories'];
      this.groupIndex = nav.extras.state['groupIndex'] ?? 0;
    } else {
      this.router.navigateByUrl('/feed');
    }
  }

  get currentGroup() { return this.stories[this.groupIndex] ?? null; }
  get currentPost()  { return this.currentGroup?.posts[this.postIndex] ?? null; }
  get totalPosts()   { return this.currentGroup?.posts?.length ?? 0; }

  imgUrl(path: string) { return this.base + path; }

  prev() {
    if (this.postIndex > 0) {
      this.postIndex--;
    } else if (this.groupIndex > 0) {
      this.groupIndex--;
      this.postIndex = this.currentGroup.posts.length - 1;
    }
    this.closeComments();
  }

  next() {
    if (this.postIndex < this.totalPosts - 1) {
      this.postIndex++;
    } else if (this.groupIndex < this.stories.length - 1) {
      this.groupIndex++;
      this.postIndex = 0;
    }
    this.closeComments();
  }

  hasPrev() {
    return this.postIndex > 0 || this.groupIndex > 0;
  }

  hasNext() {
    return this.postIndex < this.totalPosts - 1 || this.groupIndex < this.stories.length - 1;
  }

  like() {
    const post = this.currentPost;
    if (!post) return;
    this.api.likePost(post.id).subscribe(() => {
      post.likes = [...(post.likes ?? []), {}];
    });
  }

  openComments() {
    const post = this.currentPost;
    if (!post) return;
    this.api.getComments(post.id).subscribe(res => {
      this.comments = res;
      this.commentOpen = true;
    });
  }

  closeComments() {
    this.commentOpen = false;
    this.comments = [];
    this.newComment = '';
  }

  sendComment() {
    const post = this.currentPost;
    if (!post || !this.newComment.trim()) return;
    this.api.commentPost(post.id, this.newComment).subscribe(res => {
      this.comments.push(res);
      this.newComment = '';
    });
  }

  goBack() {
    this.router.navigateByUrl('/feed');
  }
}
