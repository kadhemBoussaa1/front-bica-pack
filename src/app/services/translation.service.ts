import { Injectable } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class TranslationService {
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 📡 Observable pour notifier les changements de langue
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  private currentLangSubject = new BehaviorSubject<string>('fr');
  public currentLang$: Observable<string> = this.currentLangSubject.asObservable();

  // Langues disponibles avec leurs informations
  public availableLanguages = [
    { 
      code: 'fr', 
      name: 'Français', 
      flag: '🇫🇷',
      nativeName: 'Français'
    },
    { 
      code: 'en', 
      name: 'English', 
      flag: '🇬🇧',
      nativeName: 'English'
    }
  ];

  constructor(private translateService: TranslateService) {
    // Initialiser avec la langue actuelle
    const currentLang = this.translateService.currentLang || 
                       this.translateService.getDefaultLang();
    this.currentLangSubject.next(currentLang);
  }

  /**
   * 🔄 Changer la langue de l'application
   * @param lang Code de la langue (fr, en)
   */
  changeLanguage(lang: string): void {
    if (!['fr', 'en'].includes(lang)) {
      console.error('❌ Langue non supportée:', lang);
      return;
    }

    console.log('🌍 Changement de langue vers:', lang);
    
    this.translateService.use(lang).subscribe({
      next: () => {
        // Sauvegarder dans localStorage
        localStorage.setItem('selectedLanguage', lang);
        
        // Notifier les observateurs
        this.currentLangSubject.next(lang);
        
        console.log('✅ Langue changée avec succès:', lang);
      },
      error: (error) => {
        console.error('❌ Erreur lors du changement de langue:', error);
      }
    });
  }

  /**
   * 📖 Obtenir la langue actuelle
   */
  getCurrentLanguage(): string {
    return this.translateService.currentLang || 'fr';
  }

  /**
   * 🔄 Basculer entre français et anglais
   */
  toggleLanguage(): void {
    const currentLang = this.getCurrentLanguage();
    const newLang = currentLang === 'fr' ? 'en' : 'fr';
    this.changeLanguage(newLang);
  }

  /**
   * 📝 Obtenir une traduction instantanée (synchrone)
   * Utile dans les composants TypeScript
   * @param key Clé de traduction
   * @param params Paramètres optionnels
   */
  instant(key: string, params?: any): string {
    return this.translateService.instant(key, params);
  }

  /**
   * 📝 Obtenir une traduction (asynchrone)
   * @param key Clé de traduction
   * @param params Paramètres optionnels
   */
  get(key: string, params?: any): Observable<string> {
    return this.translateService.get(key, params);
  }

  /**
   * 🌐 Obtenir le nom de la langue actuelle
   */
  getCurrentLanguageName(): string {
    const currentLang = this.getCurrentLanguage();
    const lang = this.availableLanguages.find(l => l.code === currentLang);
    return lang ? lang.name : 'Français';
  }

  /**
   * 🚩 Obtenir le drapeau de la langue actuelle
   */
  getCurrentLanguageFlag(): string {
    const currentLang = this.getCurrentLanguage();
    const lang = this.availableLanguages.find(l => l.code === currentLang);
    return lang ? lang.flag : '🇫🇷';
  }

  /**
   * 📋 Obtenir toutes les langues disponibles
   */
  getAvailableLanguages() {
    return this.availableLanguages;
  }

  /**
   * 🔍 Vérifier si une langue est disponible
   */
  isLanguageAvailable(langCode: string): boolean {
    return this.availableLanguages.some(lang => lang.code === langCode);
  }
}