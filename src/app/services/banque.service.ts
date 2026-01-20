import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { environment } from 'src/environments/environment.prod';
import { CompteComptable } from './compte-comptable.service';
import { CacheService } from './cache.service';

// 🔹 Ton modèle BanqueDTO (à adapter selon ton backend)
export interface Banque {
  id?: number;
  nom: string;
  numeroRib: string;
  compteComptable ?: CompteComptable;
  logo?: string; // URL ou base64
}

@Injectable({
  providedIn: 'root'
})
export class BanqueService {
  private http = inject(HttpClient);
  private cacheService = inject(CacheService);
  private apiUrl = `${environment.apiUrl}banques`;

  private readonly CACHE_KEYS = {
    ALL: 'banque.all',
    BY_ID: (id: number) => `banque.${id}`,
  };

  constructor() {}

  // ✅ Récupérer toutes les banques
  getAllBanques(): Observable<Banque[]> {
    return this.cacheService.get(
      this.CACHE_KEYS.ALL,
      this.http.get<Banque[]>(this.apiUrl)
    );
  }

  // ✅ Récupérer une banque par ID
  getBanqueById(id: number): Observable<Banque> {
    return this.cacheService.get(
      this.CACHE_KEYS.BY_ID(id),
      this.http.get<Banque>(`${this.apiUrl}/${id}`),
      this.cacheService.getLongTTL()
    );
  }

  // ✅ Créer une nouvelle banque
  createBanque(banque: Banque): Observable<Banque> {
    return this.http.post<Banque>(this.apiUrl, banque).pipe(
      tap(() => {
        this.cacheService.invalidate(this.CACHE_KEYS.ALL);
      })
    );
  }

  // ✅ Mettre à jour une banque
  updateBanque(id: number, banque: Banque): Observable<Banque> {
    return this.http.put<Banque>(`${this.apiUrl}/${id}`, banque).pipe(
      tap(() => {
        this.cacheService.invalidate(this.CACHE_KEYS.ALL);
        this.cacheService.invalidate(this.CACHE_KEYS.BY_ID(id));
      })
    );
  }

  // ✅ Supprimer une banque
  deleteBanque(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`).pipe(
      tap(() => {
        this.cacheService.invalidate(this.CACHE_KEYS.ALL);
        this.cacheService.invalidate(this.CACHE_KEYS.BY_ID(id));
      })
    );
  }
}
