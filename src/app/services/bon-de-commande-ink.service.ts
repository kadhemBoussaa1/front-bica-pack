import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { environment } from 'src/environments/environment.prod';
import { CacheService } from './cache.service';
import { BonDeCommandeInkDTO, LigneBonDeCommandeInkDTO } from '../models/BonDeCommandeInk';

// Re-export DTOs for convenience
export { BonDeCommandeInkDTO, LigneBonDeCommandeInkDTO };

export interface FournisseurDTO {
  id?: number;
  nom?: string;
  matFiscale?: string;
  typeFournisseur?: string;
  adresse?: string;
  email?: string;
  phone1?: string;
  phone2?: string;
  tva?: string;
  siteWeb?: string;
  fax?: string;
  famille?: string;
  compteDebit?: any;
  compteCredit?: any;
}

@Injectable({
  providedIn: 'root'
})
export class BonDeCommandeInkService {
  private http = inject(HttpClient);
  private cacheService = inject(CacheService);
  private apiUrl = environment.apiUrl+'bon-de-commande-ink';
  private fournisseurUrl = environment.apiUrl+'fournisseurs';

  private readonly CACHE_KEYS = {
    ALL: 'bon-de-commande-ink.all',
    BY_ID: (id: number) => `bon-de-commande-ink.${id}`,
    FOURNISSEURS: 'bon-de-commande-ink.fournisseurs.all',
    FOURNISSEUR_BY_ID: (id: number) => `bon-de-commande-ink.fournisseur.${id}`,
  };

  constructor() { }

  // ========== BON DE COMMANDE INK METHODS ==========

  /**
   * Create a new BonDeCommandeInk
   */
  createBonDeCommandeInk(bonDeCommandeInk: BonDeCommandeInkDTO): Observable<BonDeCommandeInkDTO> {
    return this.http.post<BonDeCommandeInkDTO>(this.apiUrl, bonDeCommandeInk)
      .pipe(
        catchError(this.handleError),
        tap(() => {
          this.cacheService.invalidate(this.CACHE_KEYS.ALL);
        })
      );
  }

  /**
   * Get all BonDeCommandeInk
   */
  getAllBonDeCommandeInk(): Observable<BonDeCommandeInkDTO[]> {
    return this.cacheService.get(
      this.CACHE_KEYS.ALL,
      this.http.get<BonDeCommandeInkDTO[]>(this.apiUrl).pipe(
        catchError(this.handleError)
      )
    );
  }

  /**
   * Get BonDeCommandeInk by ID
   */
  getBonDeCommandeInkById(id: number): Observable<BonDeCommandeInkDTO> {
    return this.cacheService.get(
      this.CACHE_KEYS.BY_ID(id),
      this.http.get<BonDeCommandeInkDTO>(`${this.apiUrl}/${id}`).pipe(
        catchError(this.handleError)
      ),
      this.cacheService.getLongTTL()
    );
  }

  /**
   * Update BonDeCommandeInk
   */
  updateBonDeCommandeInk(id: number, bonDeCommandeInk: BonDeCommandeInkDTO): Observable<BonDeCommandeInkDTO> {
    return this.http.put<BonDeCommandeInkDTO>(`${this.apiUrl}/${id}`, bonDeCommandeInk)
      .pipe(
        catchError(this.handleError),
        tap(() => {
          this.cacheService.invalidate(this.CACHE_KEYS.ALL);
          this.cacheService.invalidate(this.CACHE_KEYS.BY_ID(id));
        })
      );
  }

  /**
   * Delete BonDeCommandeInk
   */
  deleteBonDeCommandeInk(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`)
      .pipe(
        catchError(this.handleError),
        tap(() => {
          this.cacheService.invalidate(this.CACHE_KEYS.ALL);
          this.cacheService.invalidate(this.CACHE_KEYS.BY_ID(id));
        })
      );
  }

  /**
   * Download PDF for BonDeCommandeInk
   */
  downloadPdf(id: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/${id}/pdf`, {
      responseType: 'blob'
    }).pipe(
      catchError(this.handleError)
    );
  }

  /**
   * Upload invoice for BonDeCommandeInk
   */
  uploadInvoice(id: number, file: File): Observable<BonDeCommandeInkDTO> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<BonDeCommandeInkDTO>(`${this.apiUrl}/${id}/upload-invoice`, formData)
      .pipe(
        catchError(this.handleError),
        tap(() => {
          this.cacheService.invalidate(this.CACHE_KEYS.BY_ID(id));
        })
      );
  }

  // ========== FOURNISSEUR METHODS ==========

  /**
   * Get all Fournisseurs
   */
  getAllFournisseurs(): Observable<FournisseurDTO[]> {
    return this.cacheService.get(
      this.CACHE_KEYS.FOURNISSEURS,
      this.http.get<FournisseurDTO[]>(this.fournisseurUrl).pipe(
        catchError(this.handleError)
      )
    );
  }

  /**
   * Create a new Fournisseur
   */
  createFournisseur(fournisseur: FournisseurDTO): Observable<FournisseurDTO> {
    return this.http.post<FournisseurDTO>(this.fournisseurUrl, fournisseur)
      .pipe(
        catchError(this.handleError),
        tap(() => {
          this.cacheService.invalidate(this.CACHE_KEYS.FOURNISSEURS);
          this.cacheService.invalidate('api.fournisseurs.all');
        })
      );
  }

  /**
   * Get Fournisseur by ID
   */
  getFournisseurById(id: number): Observable<FournisseurDTO> {
    return this.cacheService.get(
      this.CACHE_KEYS.FOURNISSEUR_BY_ID(id),
      this.http.get<FournisseurDTO>(`${this.fournisseurUrl}/${id}`).pipe(
        catchError(this.handleError)
      ),
      this.cacheService.getLongTTL()
    );
  }

  /**
   * Update Fournisseur
   */
  updateFournisseur(id: number, fournisseur: FournisseurDTO): Observable<FournisseurDTO> {
    return this.http.put<FournisseurDTO>(`${this.fournisseurUrl}/${id}`, fournisseur)
      .pipe(
        catchError(this.handleError),
        tap(() => {
          this.cacheService.invalidate(this.CACHE_KEYS.FOURNISSEURS);
          this.cacheService.invalidate(this.CACHE_KEYS.FOURNISSEUR_BY_ID(id));
          this.cacheService.invalidate('api.fournisseurs.all');
          this.cacheService.invalidate(`api.fournisseurs.${id}`);
        })
      );
  }

  /**
   * Delete Fournisseur
   */
  deleteFournisseur(id: number): Observable<void> {
    return this.http.delete<void>(`${this.fournisseurUrl}/${id}`)
      .pipe(
        catchError(this.handleError),
        tap(() => {
          this.cacheService.invalidate(this.CACHE_KEYS.FOURNISSEURS);
          this.cacheService.invalidate(this.CACHE_KEYS.FOURNISSEUR_BY_ID(id));
          this.cacheService.invalidate('api.fournisseurs.all');
          this.cacheService.invalidate(`api.fournisseurs.${id}`);
        })
      );
  }

  // ========== ERROR HANDLER ==========

  /**
   * Error handler
   */
  private handleError(error: HttpErrorResponse) {
    let errorMessage = 'An error occurred';
    
    if (error.error instanceof ErrorEvent) {
      errorMessage = `Error: ${error.error.message}`;
    } else {
      errorMessage = `Error Code: ${error.status}\nMessage: ${error.message}`;
    }
    
    console.error(errorMessage);
    return throwError(() => new Error(errorMessage));
  }
}
