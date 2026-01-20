import { Component, OnInit, OnDestroy  } from '@angular/core';
import { TranslationService } from 'src/app/services/translation.service';
import { Subscription } from 'rxjs';


@Component({
  selector: 'app-language-switcher',
  template: `
    <div class="language-switcher">
      <button 
        class="lang-toggle-btn"
        (click)="toggleLanguage()"
        [title]="getTooltip()">
        <span class="flag">{{ currentFlag }}</span>
        <span class="lang-code">{{ currentLang.toUpperCase() }}</span>
      </button>
    </div>
  `,
  styles: [`
    .language-switcher {
      display: inline-flex;
      align-items: center;
    }

    .lang-toggle-btn {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.6rem 1.2rem;
      border: 2px solid #e0e0e0;
      border-radius: 10px;
      background: white;
      cursor: pointer;
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      font-weight: 600;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
    }

    .lang-toggle-btn:hover {
      border-color: #ff6b35;
      background: linear-gradient(135deg, #fff5f2 0%, #ffffff 100%);
      transform: translateY(-2px);
      box-shadow: 0 6px 16px rgba(255, 107, 53, 0.25);
    }

    .lang-toggle-btn:active {
      transform: translateY(0);
      box-shadow: 0 2px 8px rgba(255, 107, 53, 0.2);
    }

    .lang-toggle-btn .flag {
      font-size: 1.5rem;
      line-height: 1;
      filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.1));
    }

    .lang-toggle-btn .lang-code {
      font-size: 0.9rem;
      color: #333;
      font-weight: 700;
      letter-spacing: 0.5px;
    }

    /* Animation de changement de langue */
    @keyframes languageChange {
      0% { transform: scale(1) rotate(0deg); }
      50% { transform: scale(1.1) rotate(5deg); }
      100% { transform: scale(1) rotate(0deg); }
    }

    .lang-toggle-btn:active .flag {
      animation: languageChange 0.4s ease;
    }
  `]
})
export class LanguageSwitcherComponent implements OnInit, OnDestroy  {
  currentLang: string = 'fr';
  currentFlag: string = '🇫🇷';

    private langSubscription?: Subscription;


  constructor(private translationService: TranslationService) {}

  ngOnInit(): void {
    this.updateCurrentLanguageInfo();

    // Écouter les changements de langue
    this.translationService.currentLang$.subscribe(() => {
      this.updateCurrentLanguageInfo();
    });
  }


    ngOnDestroy(): void {
    // Nettoyer la souscription
    if (this.langSubscription) {
      this.langSubscription.unsubscribe();
    }
  }
  
  /**
   * 🔄 Basculer entre français et anglais
   */
  toggleLanguage(): void {
    this.translationService.toggleLanguage();
  }

  /**
   * 💬 Obtenir le tooltip en fonction de la langue actuelle
   */
  getTooltip(): string {
    return this.currentLang === 'fr' 
      ? 'Changer la langue / Change language' 
      : 'Change language / Changer la langue';
  }

  /**
   * 🔄 Mettre à jour les informations de la langue actuelle
   */
  private updateCurrentLanguageInfo(): void {
    this.currentLang = this.translationService.getCurrentLanguage();
    this.currentFlag = this.translationService.getCurrentLanguageFlag();
  }
}