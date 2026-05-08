import { Component, OnInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonItem, IonInput,
  IonButton, IonButtons, IonBackButton, IonIcon, IonCol, IonGrid, IonRow,
  ToastController
} from '@ionic/angular/standalone';
import { Api } from '../../services/api';
import { Router } from '@angular/router';
import { addIcons } from 'ionicons';
import { camera, fileTray, cloudUpload, checkmarkCircle, closeCircle } from 'ionicons/icons';

@Component({
  selector: 'app-new-post',
  templateUrl: './new-post.page.html',
  styleUrls: ['./new-post.page.scss'],
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    IonHeader, IonToolbar, IonTitle, IonContent, IonItem, IonInput,
    IonButton, IonButtons, IonBackButton, IonIcon, IonGrid, IonRow, IonCol
  ]
})
export class NewPostPage implements OnInit, OnDestroy {

  @ViewChild('videoEl') videoRef!: ElementRef<HTMLVideoElement>;
  @ViewChild('galleryInput') galleryInputRef!: ElementRef<HTMLInputElement>;

  caption   = '';
  file?     : File;
  preview?  : string;
  uploading = false;
  streaming = false;

  private stream: MediaStream | null = null;

  constructor(
    private api: Api,
    private router: Router,
    private toastCtrl: ToastController
  ) {
    addIcons({ camera, fileTray, cloudUpload, checkmarkCircle, closeCircle });
  }

  ngOnInit() {}

  ngOnDestroy() { this.stopStream(); }

  // ── Cámara via getUserMedia (nativa del navegador) ──────────────────────
  async openCamera() {
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 1280 } },
        audio: false
      });
      this.streaming = true;
      // Esperar un tick para que el <video> esté en el DOM
      setTimeout(() => {
        if (this.videoRef?.nativeElement) {
          this.videoRef.nativeElement.srcObject = this.stream!;
        }
      }, 50);
    } catch {
      const t = await this.toastCtrl.create({
        message: 'No se pudo acceder a la cámara. Permite el permiso en el navegador.',
        duration: 3500, color: 'warning', position: 'top'
      });
      t.present();
    }
  }

  capturePhoto() {
    const video = this.videoRef.nativeElement;
    const canvas = document.createElement('canvas');
    canvas.width  = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d')!.drawImage(video, 0, 0);
    this.preview = canvas.toDataURL('image/jpeg', 0.88);
    this.file    = this.dataUrlToFile(this.preview, 'photo.jpg');
    this.stopStream();
  }

  cancelCamera() { this.stopStream(); }

  private stopStream() {
    this.stream?.getTracks().forEach(t => t.stop());
    this.stream    = null;
    this.streaming = false;
  }

  // ── Galería ─────────────────────────────────────────────────────────────
  onFileSelected(ev: any) {
    const f: File = ev.target.files?.[0];
    if (!f) return;
    this.file    = f;
    this.preview = URL.createObjectURL(f);
  }

  // ── Publicar ─────────────────────────────────────────────────────────────
  async upload() {
    if (!this.file || this.uploading) return;
    this.uploading = true;
    this.api.createPost(this.file, this.caption).subscribe({
      next: () => this.router.navigateByUrl('/feed'),
      error: async () => {
        this.uploading = false;
        const t = await this.toastCtrl.create({
          message: 'Error al publicar. Inténtalo de nuevo.',
          duration: 3000, color: 'danger', position: 'top'
        });
        t.present();
      }
    });
  }

  private dataUrlToFile(dataUrl: string, filename: string): File {
    const arr  = dataUrl.split(',');
    const mime = arr[0].match(/:(.*?);/)![1];
    const bstr = atob(arr[1]);
    let n      = bstr.length;
    const u8   = new Uint8Array(n);
    while (n--) u8[n] = bstr.charCodeAt(n);
    return new File([u8], filename, { type: mime });
  }
}
