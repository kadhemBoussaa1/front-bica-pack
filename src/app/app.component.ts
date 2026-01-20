import { Component, OnInit } from '@angular/core';
import { PrimeNGConfig } from 'primeng/api';


import { TranslateService } from '@ngx-translate/core';


@Component({
    selector: 'app-root',
    templateUrl: './app.component.html'
})
export class AppComponent implements OnInit {

    constructor(
        private primengConfig: PrimeNGConfig,
            private translateService: TranslateService // ✅ NOUVEAU
) {
        // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
        // 🌍 INITIALISATION DE LA TRADUCTION
        // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
        this.initializeTranslation();

        // ✅ Log pour confirmer l'initialisation
        console.log('🌍 Langue active:', this.translateService.currentLang);
    }

    ngOnInit() {
        this.primengConfig.ripple = true;
        // ✅ Log pour confirmer l'initialisation
        console.log('🌍 Langue active:', this.translateService.currentLang);

         // ✅ Traduire les labels de PrimeNG
        this.translatePrimeNG();
    }

     /**
     * 🌍 Initialisation de la traduction au démarrage
     */
    private initializeTranslation(): void {
        // 1. Définir les langues disponibles
        this.translateService.addLangs(['fr', 'en']);
        
        // 2. Définir la langue par défaut (fallback)
        this.translateService.setDefaultLang('fr');
        
        // 3. Récupérer la langue sauvegardée ou détecter celle du navigateur
        const savedLang = localStorage.getItem('selectedLanguage');
        
        if (savedLang && ['fr', 'en'].includes(savedLang)) {
            // Utiliser la langue sauvegardée
            this.translateService.use(savedLang);
            console.log('✅ Langue restaurée:', savedLang);
        } else {
            // Détecter la langue du navigateur
            const browserLang = this.translateService.getBrowserLang();
            const langToUse = browserLang && ['fr', 'en'].includes(browserLang) 
                              ? browserLang 
                              : 'fr';
            
            this.translateService.use(langToUse);
            localStorage.setItem('selectedLanguage', langToUse);
            console.log('✅ Langue détectée:', langToUse);
        }

         // ✅ Écouter les changements de langue pour PrimeNG
        this.translateService.onLangChange.subscribe(() => {
            this.translatePrimeNG();
        });
    }


     /**
     * 🎨 Traduire les composants PrimeNG
     */
    private translatePrimeNG(): void {
        this.translateService.get('PRIMENG').subscribe(translations => {
            this.primengConfig.setTranslation(translations);
        });
    }

}
