import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AvatarModule } from 'primeng/avatar';
import { CommonModule } from '@angular/common';
import { AuthService } from 'src/app/services/auth.service';
import { User } from 'src/app/models/user';
import { trigger, state, style, transition, animate } from '@angular/animations';
import { TranslateModule } from '@ngx-translate/core'; // ✅ AJOUT
import { TranslationService } from 'src/app/services/translation.service'; // ✅ AJOUT


@Component({
  selector: 'app-home',
  standalone: true,
  imports: [AvatarModule,CommonModule,     TranslateModule 
],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss'],
  animations: [  // ← AJOUTEZ CECI
    trigger('slideUp', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(60px)' }),
        animate('800ms cubic-bezier(0.4, 0, 0.2, 1)', 
          style({ opacity: 1, transform: 'translateY(0)' })
        )
      ])
    ])
  ]
})
export class HomeComponent implements OnInit {
    showSplash = true;  // ← AJOUTEZ CETTE LIGNE
  constructor(private router: Router , private authService : AuthService ,     public translationService: TranslationService
) {}
  ngOnInit(): void {
         // Masquer le splash après 3 secondes
  setTimeout(() => {
    this.showSplash = false;
  }, 3000);
  
   this.getUserProfile(); 

    // ✅ Écouter les changements de langue
    this.translationService.currentLang$.subscribe(lang => {
      this.currentLang = lang;
    });

  }


  
  navigateTo(path: string) {
    this.router.navigate([`/${path}`]);
  }


  user: User = new User();
   currentLang: string = 'fr'; // ✅ AJOUT

  getUserProfile() {
    this.authService.getProfile().subscribe(res => {

      this.user = res;
    })
  }


  logout() {
    this.authService.logout();
    window.location.reload();
  }

    // ✅ NOUVELLE MÉTHODE pour changer de langue
  changeLanguage(event: Event) {
    const target = event.target as HTMLSelectElement;
    this.translationService.changeLanguage(target.value);
  }
}
