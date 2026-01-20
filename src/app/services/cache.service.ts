import { Injectable } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';

interface CacheEntry<T> {
  data$: Observable<T>;
  timestamp: number;
}

@Injectable({ providedIn: 'root' })
export class CacheService {
  private cache = new Map<string, CacheEntry<any>>();
  
  // ✅ TTL par défaut : 5 minutes
  private readonly DEFAULT_TTL = 5 * 60 * 1000;
  
  // ✅ TTL pour les données qui changent rarement : 10 minutes
  private readonly LONG_TTL = 10 * 60 * 1000;

  /**
   * Récupère les données depuis le cache ou fait une nouvelle requête
   * @param key Clé unique pour identifier le cache
   * @param request$ Observable de la requête HTTP
   * @param ttl Time to live en millisecondes (optionnel, défaut: 5 minutes)
   * @returns Observable avec les données (depuis cache ou nouvelle requête)
   */
  get<T>(key: string, request$: Observable<T>, ttl: number = this.DEFAULT_TTL): Observable<T> {
    const cached = this.cache.get(key);
    const now = Date.now();

    // ✅ Vérifie si le cache existe et n'est pas expiré
    if (cached && (now - cached.timestamp) < ttl) {
      console.log(`📦 Cache hit: ${key}`);
      return cached.data$;
    }

    // ✅ Cache vide ou expiré → Nouvelle requête
    console.log(`🌐 Cache miss: ${key} - Nouvelle requête HTTP`);
    const data$ = request$.pipe(shareReplay(1));
    this.cache.set(key, { data$, timestamp: now });
    
    return data$;
  }

  /**
   * Invalide un cache spécifique
   * @param key Clé du cache à invalider
   */
  invalidate(key: string): void {
    if (this.cache.has(key)) {
      console.log(`🗑️ Cache invalidé: ${key}`);
      this.cache.delete(key);
    }
  }

  /**
   * Invalide plusieurs caches en utilisant un préfixe
   * Utile pour invalider tous les caches d'un service
   * @param prefix Préfixe des clés à invalider (ex: 'clients', 'employees')
   */
  invalidateByPrefix(prefix: string): void {
    const keysToDelete: string[] = [];
    this.cache.forEach((_, key) => {
      if (key.startsWith(prefix)) {
        keysToDelete.push(key);
      }
    });
    keysToDelete.forEach(key => this.invalidate(key));
    console.log(`🗑️ ${keysToDelete.length} cache(s) invalidé(s) avec le préfixe: ${prefix}`);
  }

  /**
   * Vide tout le cache
   */
  clear(): void {
    console.log('🗑️ Tout le cache a été vidé');
    this.cache.clear();
  }

  /**
   * Retourne le TTL par défaut (5 minutes)
   */
  getDefaultTTL(): number {
    return this.DEFAULT_TTL;
  }

  /**
   * Retourne le TTL long (10 minutes)
   */
  getLongTTL(): number {
    return this.LONG_TTL;
  }
}
