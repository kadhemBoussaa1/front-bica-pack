import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { LayoutService } from 'src/app/layout/service/app.layout.service';
import { AuthService } from 'src/app/services/auth.service';
import { trigger, transition, style, animate } from '@angular/animations';

@Component({
    selector: 'app-login',
    templateUrl: './login.component.html',
    styleUrl: './login.component.scss',
    providers: [MessageService],
    styles: [`
        :host ::ng-deep .pi-eye,
        :host ::ng-deep .pi-eye-slash {
            transform: scale(1.6);
            margin-right: 1rem;
            color: var(--primary-color) !important;
        }
    `],
    animations: [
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



export class LoginComponent implements OnInit, OnDestroy {
    // Variables de base
    currentYear = new Date().getFullYear();
    valCheck: string[] = ['remember'];
    
    // Variables de connexion
    username: string = '';
    password: string = '';
    message: string = '';
    loading: boolean = false;
    rememberMe = false;
  showPassword = false;



    togglePasswordVisibility() {
    this.showPassword = !this.showPassword;
  }
    
    // ✅ Variables Splash Screens
    showLoginSplash: boolean = false;
    showLogoutSplash: boolean = false;
    loadingProgress: number = 0;
    private progressInterval: any;

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // 🎯 NOUVEAU - Variables du carrousel d'images
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    currentSlide: number = 0;
    exitingSlide: number | null = null;
    totalSlides: number = 3;
    autoPlayInterval: any = null;
    autoPlayDelay: number = 5000; // 5 secondes entre chaque slide
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

    constructor(
        public layoutService: LayoutService,
        private authService: AuthService,
        private router: Router,
        private messageService: MessageService
    ) {}

    ngOnInit(): void {
        // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
        // 🎯 DÉMARRER LE CARROUSEL AUTOMATIQUE
        // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
        this.startAutoPlay();
        
        // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
        // 🔍 DÉTECTION : Est-ce un login normal ou un logout ?
        // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
        const isLoggingOut = localStorage.getItem('isLoggingOut');
        
        console.log('🔍 LoginComponent.ngOnInit()');
        console.log('  └─ isLoggingOut flag:', isLoggingOut);
        
        if (isLoggingOut === 'true') {
            // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
            // 🚪 MODE LOGOUT : Afficher le splash de déconnexion
            // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
            console.log('🚪 Mode LOGOUT activé');
            this.showLoginSplash = false;
            this.showLogoutSplash = true;
            this.startLogoutSplashAnimation();
        } else {
            // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
            // 🟢 MODE LOGIN : Afficher le splash d'accueil
            // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
            console.log('🟢 Mode LOGIN activé');
            this.showLoginSplash = true;
            this.showLogoutSplash = false;
            this.startLoginSplashAnimation();
        }
    }

    ngOnDestroy(): void {
        // Nettoyer l'intervalle de progression
        if (this.progressInterval) {
            clearInterval(this.progressInterval);
        }
        
        // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
        // 🎯 NETTOYER LE CARROUSEL
        // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
        this.stopAutoPlay();
    }

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // 🎯 FONCTIONS DU CARROUSEL D'IMAGES
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

    /**
     * Démarrer le défilement automatique des images
     */
    startAutoPlay(): void {
        this.autoPlayInterval = setInterval(() => {
            this.nextSlide();
        }, this.autoPlayDelay);
    }

    /**
     * Arrêter le défilement automatique
     */
    stopAutoPlay(): void {
        if (this.autoPlayInterval) {
            clearInterval(this.autoPlayInterval);
            this.autoPlayInterval = null;
        }
    }

    /**
     * Aller à la slide suivante
     */
    nextSlide(): void {
        this.exitingSlide = this.currentSlide;
        this.currentSlide = (this.currentSlide + 1) % this.totalSlides;
        
        // Réinitialiser exitingSlide après l'animation (600ms)
        setTimeout(() => {
            this.exitingSlide = null;
        }, 600);
    }

    /**
     * Aller à la slide précédente
     */
    previousSlide(): void {
        this.exitingSlide = this.currentSlide;
        this.currentSlide = (this.currentSlide - 1 + this.totalSlides) % this.totalSlides;
        
        setTimeout(() => {
            this.exitingSlide = null;
        }, 600);
    }

    /**
     * Aller à une slide spécifique (via les indicateurs)
     */
    goToSlide(index: number): void {
        if (index === this.currentSlide) return;
        
        this.exitingSlide = this.currentSlide;
        this.currentSlide = index;
        
        // Réinitialiser et redémarrer l'auto-play
        this.stopAutoPlay();
        this.startAutoPlay();
        
        setTimeout(() => {
            this.exitingSlide = null;
        }, 600);
    }

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // 🟢 ANIMATION LOGIN - Progression croissante (0% → 100%)
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    private startLoginSplashAnimation(): void {
        console.log('🎬 Démarrage animation LOGIN');
        this.loadingProgress = 0;
        
        this.progressInterval = setInterval(() => {
            if (this.loadingProgress < 20) {
                this.loadingProgress += 1.5;
            } else if (this.loadingProgress < 40) {
                this.loadingProgress += 1;
            } else if (this.loadingProgress < 60) {
                this.loadingProgress += 0.7;
            } else if (this.loadingProgress < 80) {
                this.loadingProgress += 0.5;
            } else if (this.loadingProgress < 95) {
                this.loadingProgress += 0.3;
            } else if (this.loadingProgress < 100) {
                this.loadingProgress += 0.15;
            } else {
                this.loadingProgress = 100;
                console.log('✅ Animation LOGIN terminée à 100%');
                this.hideLoginSplash();
            }
        }, 50);
    }

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // 🚪 ANIMATION LOGOUT - Progression rapide (0% → 100%, affiche 100% → 0%)
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    private startLogoutSplashAnimation(): void {
        console.log('🎬 Démarrage animation LOGOUT');
        this.loadingProgress = 0;
        
        this.progressInterval = setInterval(() => {
            if (this.loadingProgress < 100) {
                this.loadingProgress += 1.2; // Plus rapide que login
            } else {
                this.loadingProgress = 100;
                console.log('✅ Animation LOGOUT terminée à 100%');
                this.hideLogoutSplash();
            }
        }, 40);
    }

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // 🎭 MASQUER SPLASH LOGIN
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    private hideLoginSplash(): void {
        if (this.progressInterval) {
            clearInterval(this.progressInterval);
        }
        
        setTimeout(() => {
            this.showLoginSplash = false;
            console.log('✅ Splash LOGIN masqué');
        }, 300);
    }

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // 🎭 MASQUER SPLASH LOGOUT + Nettoyer le flag
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    private hideLogoutSplash(): void {
        if (this.progressInterval) {
            clearInterval(this.progressInterval);
        }
        
        setTimeout(() => {
            this.showLogoutSplash = false;
            // ⚠️ CRUCIAL : Supprimer le flag APRÈS l'animation
            localStorage.removeItem('isLoggingOut');
            console.log('✅ Splash LOGOUT masqué + flag supprimé');
        }, 300);
    }









    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // 🔐 FONCTION DE CONNEXION
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    
    
    
    login(): void {
        this.loading = true;

        this.authService.login(this.username.toLowerCase(), this.password).subscribe(
            response => {
                this.message = 'Login successful';
                this.loading = false;
                
                // Attendre que le splash LOGIN soit terminé avant de naviguer
                if (this.showLoginSplash) {
                    const checkSplash = setInterval(() => {
                        if (!this.showLoginSplash) {
                            clearInterval(checkSplash);
                            this.router.navigateByUrl('/home');
                        }
                    }, 100);
                } else {
                    // Si le splash est déjà masqué, naviguer immédiatement
                    this.router.navigateByUrl('/home');
                }
            },
            error => {
                this.message = 'Login failed';
                this.loading = false;
                this.messageService.add({ 
                    severity: 'error', 
                    summary: 'Login failed', 
                    detail: 'Username or Password Incorrect', 
                    life: 4000 
                });
                this.authService.removeExpiredToken();
                // Masquer le splash immédiatement en cas d'erreur
                this.hideLoginSplash();
            }
        );
    }

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // 🚪 FONCTION DE DÉCONNEXION (non utilisée dans ce composant)
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    logout(): void {
        this.authService.logout();
        this.message = 'Logged out';
    }
}