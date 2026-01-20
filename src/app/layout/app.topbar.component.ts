import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { MenuItem } from 'primeng/api';
import { LayoutService } from "./service/app.layout.service";
import { AuthService } from '../services/auth.service';
import { User } from '../models/user';
import { TranslationService } from '../services/translation.service'; // ⭐ AJOUT


@Component({
  selector: 'app-topbar',
  templateUrl: './app.topbar.component.html',
  styleUrls: ['./app.topbar.component.scss']
})
export class AppTopBarComponent implements OnInit {

  items!: MenuItem[];

  // ⭐ NOUVELLES PROPRIÉTÉS POUR LA LANGUE
  // currentLang: string = 'fr';
  // currentFlag: string = '🇫🇷';


  @ViewChild('menubutton') menuButton!: ElementRef;

  @ViewChild('topbarmenubutton') topbarMenuButton!: ElementRef;

  @ViewChild('topbarmenu') menu!: ElementRef;

  constructor(public layoutService: LayoutService, 
              private authService: AuthService,
              public translationService: TranslationService // ⭐ AJOUT
) { }
  ngOnInit(): void {
    this.getUserProfile();
    // this.initializeLanguage(); 
  }


  // ⭐ NOUVELLE MÉTHODE
    // initializeLanguage(): void {
    //     this.updateCurrentLanguageInfo();
        
    //     // Écouter les changements de langue
    //     this.translationService.currentLang$.subscribe(() => {
    //         this.updateCurrentLanguageInfo();
    //     });
    // }

      // ⭐ NOUVELLE MÉTHODE
    // updateCurrentLanguageInfo(): void {
    //     this.currentLang = this.translationService.getCurrentLanguage();
    //     this.currentFlag = this.translationService.getCurrentLanguageFlag();
    // }

    // ⭐ NOUVELLE MÉTHODE
    // changeLanguage(lang: string): void {
    //     this.translationService.changeLanguage(lang);
    // }

    

  toggleSidebar() {
    this.layoutService.toggleSidebar();
  }
  user: User = new User();

  getUserProfile() {
    this.authService.getProfile().subscribe(res => {

      this.user = res;
    })
  }
  logout() {
    this.authService.logout();
    window.location.reload();
  }
}
