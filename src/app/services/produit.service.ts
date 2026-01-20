import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { environment } from '../../environments/environment.prod';
import { CacheService } from './cache.service';

@Injectable({
  providedIn: 'root'
})
export class ProduitService {
  private http = inject(HttpClient);
  private cacheService = inject(CacheService);
  private apiUrl = environment.apiUrl + 'commandes';

  private readonly CACHE_KEYS = {
    BY_COMMANDE: (commandeId: number) => `produit.commande.${commandeId}`,
  };

  constructor() { }

  // Récupérer les produits pour une commande
  getProduitsByCommande(commandeId: number): Observable<any[]> {
    return this.cacheService.get(
      this.CACHE_KEYS.BY_COMMANDE(commandeId),
      this.http.get<any[]>(`${this.apiUrl}/${commandeId}/produits`)
    );
  }

  addProduitToCommande(commandeId: number, produit: { nom: string, prix: number }): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/${commandeId}/produits`, produit).pipe(
      tap(() => {
        this.cacheService.invalidate(this.CACHE_KEYS.BY_COMMANDE(commandeId));
      })
    );
  }

  updateProduit(commandeId: number, produit: { nom: string, prix: number }): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/${commandeId}/produits`, produit).pipe(
      tap(() => {
        this.cacheService.invalidate(this.CACHE_KEYS.BY_COMMANDE(commandeId));
      })
    );
  }

  deleteProduit(commandeId: number, produitId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${commandeId}/produits/${produitId}`).pipe(
      tap(() => {
        this.cacheService.invalidate(this.CACHE_KEYS.BY_COMMANDE(commandeId));
      })
    );
  }

}
