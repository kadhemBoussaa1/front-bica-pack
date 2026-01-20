import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, catchError, map, Observable, throwError } from 'rxjs';

import { environment } from 'src/environments/environment.prod';
import { FilterRoleService } from './filter-role.service';
import { User } from '../models/user';
import { Router } from '@angular/router';
import { CacheService } from './cache.service';


@Injectable({
    providedIn: 'root',
})
export class AuthService {
 // private baseUrl = 'https://localhost:8443/api/auth';
 //  private baseUrl = 'http://44.199.105.225:8080/SIPCONFECTION-API-0.0.1/api/auth';
//private baseUrl = 'http://44.223.230.217:8080/SIPCONFECTION-API-0.0.1/api/auth';

private baseUrl = environment.apiUrl+'auth' ; 
private cacheService = inject(CacheService);
private readonly CACHE_KEY_PROFILE = 'auth.profile';

    constructor(private http: HttpClient,private service:FilterRoleService, private router: Router) {}

    login(username: string, password: string): Observable<any> {
        const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
        return this.http
        
            .post<any>(
                `${this.baseUrl}/login`,
                { username, password },
                { headers }
            )
            .pipe(
                map((response) => {
                    // Store the JWT token in local storage to keep the user logged in between page refreshes
                    if (response && response.jwt) {
                        // this.cleanExpiredToken();
                        localStorage.setItem('token', response.jwt);
                        // ✅ Invalide le cache du profil avant de le recharger
                        this.cacheService.invalidate(this.CACHE_KEY_PROFILE);
                        this.getProfile().subscribe(res=>{
                            this.setProfile(res);
                            this.service.userFullname = res.firstname+' '+res.lastname;  
                            this.service.userRole=res.role; 
                        })
                    }
                    return response;
                }),
                catchError((error) => {
            
                    console.error('Login error', error);
                    return throwError(error);
                })
            );
    }
    isTokenExpired(token: string): boolean {
        if (!token) {
            return true; // No token means it's effectively "expired"
        }

        try {
            // Split the token to get the payload
            const payload = JSON.parse(atob(token.split('.')[1]));

            // Get the current time in seconds
            const currentTime = Math.floor(Date.now() / 1000);

            // Check if the token has expired
            return payload.exp && payload.exp < currentTime;
        } catch (error) {
            console.error('Error decoding token:', error);
            return true; // Assume expired if there's an error
        }
    }

    // Dans ton service d'authentification par exemple
getDeviceInfo(): any {
    return {
      userAgent: navigator.userAgent,
      platform: navigator.platform,
      language: navigator.language
    };
  }
  
    // logout(): void {
    //     // Remove user from local storage to log user out
    //     localStorage.removeItem('token');
    // }


    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 🚪 MÉTHODE LOGOUT FINALE 
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // ✅ NOUVELLE MÉTHODE LOGOUT COMPLÈTE
logout(): void {
    console.log('🔴 ========== DÉBUT DU LOGOUT ==========');


    // ⭐ NOUVEAU : Sauvegarder la langue avant le logout
    const currentLanguage = localStorage.getItem('selectedLanguage');

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // 🎬 ÉTAPE 1 : Poser le flag AVANT tout nettoyage
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    localStorage.setItem('isLoggingOut', 'true');
    console.log('🎬 Flag "isLoggingOut" posé dans localStorage');

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // 📊 ÉTAPE 2 : Log de l'état AVANT nettoyage
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    console.log('📊 État AVANT nettoyage:');
    console.log('  ├─ localStorage items:', localStorage.length);
    console.log('  ├─ sessionStorage items:', sessionStorage.length);

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // 🔄 ÉTAPE 3 : Réinitialiser les variables du service
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    this.currentUser = null;
    this.service.userFullname = '';
    this.service.userRole = '';
    console.log('✅ Variables du service réinitialisées');

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // 🗑️ ÉTAPE 4 : Nettoyer localStorage (SAUF isLoggingOut)
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    const itemsToRemove: string[] = [];
    
    // Identifier tous les items à supprimer
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key !== 'isLoggingOut' && key !== 'selectedLanguage') {
            itemsToRemove.push(key);
        }
    }
    
    // Supprimer tous les items sauf le flag
    itemsToRemove.forEach(key => localStorage.removeItem(key));
    console.log(`✅ localStorage nettoyé: ${itemsToRemove.length} items supprimés`);
    console.log('  ├─ Items restants:', localStorage.length);
    console.log('  └─ Flag préservé:', localStorage.getItem('isLoggingOut'));

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // 🗑️ ÉTAPE 5 : Vider sessionStorage
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    sessionStorage.clear();
    console.log('✅ sessionStorage vidé');

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // 🍪 ÉTAPE 6 : Supprimer tous les cookies
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    this.clearAllCookies();
    console.log('✅ Cookies supprimés');

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // 📦 ÉTAPE 7 : Vider le cache navigateur
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    this.clearBrowserCache();
    console.log('✅ Cache navigateur en cours de suppression');

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // 📊 ÉTAPE 8 : Log de l'état APRÈS nettoyage
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    console.log('📊 État APRÈS nettoyage:');
    console.log('  ├─ localStorage items:', localStorage.length, '(devrait être 1)');
    console.log('  ├─ Flag isLoggingOut:', localStorage.getItem('isLoggingOut'));
    console.log('  └─ sessionStorage items:', sessionStorage.length, '(devrait être 0)');

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // 🗑️ ÉTAPE 9 : Invalider le cache du profil
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    this.cacheService.invalidate(this.CACHE_KEY_PROFILE);
    console.log('✅ Cache du profil invalidé');

    console.log('🔴 ========== FIN DU LOGOUT ==========');

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // 🚀 ÉTAPE 10 : Rediriger vers login (navigation Angular uniquement)
    // ⚠️ PAS DE window.location.reload() ICI !!!
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    this.router.navigate(['/auth/login']).then(() => {
        console.log('✅ Navigation vers /auth/login terminée');
        console.log('🎬 Le splash de logout va s\'afficher UNE SEULE FOIS');
    });
    
    // ⚠️ NE PAS DÉCOMMENTER CETTE LIGNE !!!
    // window.location.reload(); // ❌ CETTE LIGNE CAUSE LE DOUBLE AFFICHAGE
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 🍪 MÉTHODE PRIVÉE : Supprimer tous les cookies
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
private clearAllCookies(): void {
    const cookies = document.cookie.split(';');
    
    for (let i = 0; i < cookies.length; i++) {
        const cookie = cookies[i];
        const eqPos = cookie.indexOf('=');
        const name = eqPos > -1 ? cookie.substring(0, eqPos).trim() : cookie.trim();
        
        // Supprimer pour le chemin racine
        document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/`;
        
        // Supprimer pour le domaine actuel
        document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/;domain=${window.location.hostname}`;
        
        // Supprimer pour tous les sous-domaines
        document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/;domain=.${window.location.hostname}`;
        
        console.log(`  🍪 Cookie supprimé: ${name}`);
    }
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 📦 MÉTHODE PRIVÉE : Vider le cache du navigateur
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
private async clearBrowserCache(): Promise<void> {
    if ('caches' in window) {
        try {
            const cacheNames = await caches.keys();
            console.log('📦 Caches trouvés:', cacheNames.length);
            
            if (cacheNames.length === 0) {
                console.log('  ℹ️ Aucun cache à supprimer');
                return;
            }
            
            await Promise.all(
                cacheNames.map((cacheName) => {
                    console.log(`  🗑️ Suppression du cache: ${cacheName}`);
                    return caches.delete(cacheName);
                })
            );
            
            console.log('✅ Tous les caches supprimés avec succès');
        } catch (error) {
            console.error('❌ Erreur lors du vidage du cache:', error);
        }
    } else {
        console.log('ℹ️ Cache API non disponible dans ce navigateur');
    }
}

    getToken(): string | null {
        return localStorage.getItem('token');
    }
    // removeExpiredToken() {
    //     const token = localStorage.getItem('token');
    //     if (this.isTokenExpired(token)) {
    //         console.warn('Token is expired. Logging out the user.');
           
    //         localStorage.removeItem('token');
    //     } else {
    //         console.log('Token is valid.');
    //     }
    // }

    removeExpiredToken(): void {
    const token = localStorage.getItem('token');
    if (this.isTokenExpired(token)) {
        console.warn('⚠️ Token expiré détecté, nettoyage complet...');
        
        // Nettoyer TOUT, pas juste le token
        localStorage.clear();
        sessionStorage.clear();
        this.currentUser = null;
        this.service.userFullname = '';
        this.service.userRole = '';
        
        console.log('✅ Token expiré supprimé + nettoyage complet effectué');
    } else {
        console.log('✅ Token valide, aucune action nécessaire');
    }
}


    // cleanExpiredToken(): void {
    //   const token = localStorage.getItem('token');
    //   if (token) {
    //     try {
    //       const decodedToken: any = jwtDecode(token);
    //       const currentTime = Math.floor(Date.now() / 1000); // Current time in seconds
    //       if (decodedToken.exp && decodedToken.exp < currentTime) {
    //         console.warn('Token expired, removing it from storage.');
    //         localStorage.removeItem('token');
    //       }
    //     } catch (error) {
    //       console.error('Error decoding token:', error);
    //       // Optionally remove the token if decoding fails
    //       localStorage.removeItem('token');
    //     }
    //   }
    // }
    isLoggedIn(): boolean {
        return this.getToken() !== null;
    }
    getProfile(): Observable<any> {
        const token = this.getToken();
        if (!token) {
            return throwError('User is not logged in');
        }

        const headers = new HttpHeaders({
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
        });

        return this.cacheService.get(
            this.CACHE_KEY_PROFILE,
            this.http.get<any>(`${this.baseUrl}/profile`, { headers }).pipe(
                map((response) => {
                    return response; // return the user's profile details
                }),
                catchError((error) => {
                    console.error('Profile retrieval error', error);
                    return throwError(error);
                })
            ),
            this.cacheService.getLongTTL() // TTL long car le profil change rarement
        );
    }

    getRole(): Observable<string> {
        return this.getProfile().pipe(
            map((profile) => profile.role), // Extract the role from the profile
            catchError((error) => {
                console.error('Error retrieving role', error);
                return throwError(error);
            })
        );
    }


    // AuthService.ts
    private currentUser: User | null = null;

    setProfile(user: User) {
      this.currentUser = user;
      localStorage.setItem('user', JSON.stringify(user));
    }
  
    getCurrentUser(): User | null {
      if (this.currentUser) {
        return this.currentUser;
      }
  
      const userData = localStorage.getItem('user');
      if (userData) {
        this.currentUser = JSON.parse(userData);
        return this.currentUser;
      }
  
      return null;
    }

}
