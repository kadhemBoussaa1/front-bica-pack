import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { environment } from 'src/environments/environment.prod';
import { BonDeCommandeGlueDTO, LigneBonDeCommandeGlueDTO } from '../models/bon-de-commande-glue';
import { FournisseurDTO } from './bon-de-commande.service';
import { CacheService } from './cache.service';

@Injectable({
  providedIn: 'root'
})
export class BonDeCommandeGlueService {
  private http = inject(HttpClient);
  private cacheService = inject(CacheService);
  private apiUrl = environment.apiUrl + 'bon-de-commande-glue';
  private fournisseurUrl = environment.apiUrl + 'fournisseurs';

  private readonly CACHE_KEYS = {
    ALL: 'bon-de-commande-glue.all',
    BY_ID: (id: number) => `bon-de-commande-glue.${id}`,
    FOURNISSEURS: 'bon-de-commande-glue.fournisseurs.all',
  };

  constructor() { }

  // ========== BON DE COMMANDE GLUE METHODS ==========

  /**
   * Create a new BonDeCommandeGlue
   */
  createBonDeCommandeGlue(bonDeCommandeGlue: BonDeCommandeGlueDTO): Observable<BonDeCommandeGlueDTO> {
    return this.http.post<BonDeCommandeGlueDTO>(this.apiUrl, bonDeCommandeGlue)
      .pipe(
        catchError(this.handleError),
        tap(() => {
          this.cacheService.invalidate(this.CACHE_KEYS.ALL);
        })
      );
  }

  /**
   * Get all BonDeCommandeGlue
   */
  getAllBonDeCommandeGlue(): Observable<BonDeCommandeGlueDTO[]> {
    return this.cacheService.get(
      this.CACHE_KEYS.ALL,
      this.http.get<BonDeCommandeGlueDTO[]>(this.apiUrl).pipe(
        catchError(this.handleError)
      )
    );
  }

  /**
   * Get BonDeCommandeGlue by ID
   */
  getBonDeCommandeGlueById(id: number): Observable<BonDeCommandeGlueDTO> {
    return this.cacheService.get(
      this.CACHE_KEYS.BY_ID(id),
      this.http.get<BonDeCommandeGlueDTO>(`${this.apiUrl}/${id}`).pipe(
        catchError(this.handleError)
      ),
      this.cacheService.getLongTTL()
    );
  }

  /**
   * Update BonDeCommandeGlue
   */
  updateBonDeCommandeGlue(id: number, bonDeCommandeGlue: BonDeCommandeGlueDTO): Observable<BonDeCommandeGlueDTO> {
    return this.http.put<BonDeCommandeGlueDTO>(`${this.apiUrl}/${id}`, bonDeCommandeGlue)
      .pipe(
        catchError(this.handleError),
        tap(() => {
          this.cacheService.invalidate(this.CACHE_KEYS.ALL);
          this.cacheService.invalidate(this.CACHE_KEYS.BY_ID(id));
        })
      );
  }

  /**
   * Delete BonDeCommandeGlue
   */
  deleteBonDeCommandeGlue(id: number): Observable<void> {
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
   * Download PDF for BonDeCommandeGlue
   */
  downloadPdf(id: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/${id}/pdf`, {
      responseType: 'blob'
    }).pipe(
      catchError(this.handleError)
    );
  }

  /**
   * Upload invoice for BonDeCommandeGlue
   */
  uploadInvoice(id: number, file: File): Observable<BonDeCommandeGlueDTO> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<BonDeCommandeGlueDTO>(`${this.apiUrl}/${id}/upload-invoice`, formData)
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
