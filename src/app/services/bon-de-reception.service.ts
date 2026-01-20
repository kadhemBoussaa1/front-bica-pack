import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { environment } from 'src/environments/environment.prod';
import { BonDeReceptionDTO } from '../models/BonDeReception';
import { CacheService } from './cache.service';

@Injectable({
  providedIn: 'root'
})
export class BonDeReceptionService {
  private http = inject(HttpClient);
  private cacheService = inject(CacheService);
  private apiUrl = environment.apiUrl + 'bon-de-reception';

  private readonly CACHE_KEYS = {
    ALL: 'bon-de-reception.all',
    BY_ID: (id: number) => `bon-de-reception.${id}`,
    BY_BON_COMMANDE: (bonDeCommandeId: number) => `bon-de-reception.bc.${bonDeCommandeId}`,
  };

  constructor() { }

  /**
   * Update BonDeReception with reception date and received quantities
   * PUT /api/bon-de-reception/{id}
   * This is the main method for updating a GR when goods are received
   */
  updateBonDeReception(id: number, dto: BonDeReceptionDTO): Observable<BonDeReceptionDTO> {
    return this.http.put<BonDeReceptionDTO>(`${this.apiUrl}/${id}`, dto)
      .pipe(
        catchError(this.handleError),
        tap(() => {
          this.cacheService.invalidate(this.CACHE_KEYS.ALL);
          this.cacheService.invalidate(this.CACHE_KEYS.BY_ID(id));
          if (dto.bonDeCommandeId) {
            this.cacheService.invalidate(this.CACHE_KEYS.BY_BON_COMMANDE(dto.bonDeCommandeId));
          }
        })
      );
  }

  /**
   * Get remaining quantity to receive for a BonDeReception
   * GET /api/bon-de-reception/{id}/remaining
   */
  getRemainingQuantity(id: number): Observable<number> {
    return this.http.get<number>(`${this.apiUrl}/${id}/remaining`)
      .pipe(
        catchError(this.handleError)
      );
  }

  /**
   * Get all BonDeReception
   * GET /api/bon-de-reception
   */
  getAllBonDeReception(): Observable<BonDeReceptionDTO[]> {
    return this.cacheService.get(
      this.CACHE_KEYS.ALL,
      this.http.get<BonDeReceptionDTO[]>(this.apiUrl).pipe(
        catchError(this.handleError)
      )
    );
  }

  /**
   * Get BonDeReception by ID
   * GET /api/bon-de-reception/{id}
   */
  getBonDeReceptionById(id: number): Observable<BonDeReceptionDTO> {
    return this.cacheService.get(
      this.CACHE_KEYS.BY_ID(id),
      this.http.get<BonDeReceptionDTO>(`${this.apiUrl}/${id}`).pipe(
        catchError(this.handleError)
      ),
      this.cacheService.getLongTTL()
    );
  }

  /**
   * Get all BonDeReception for a specific BonDeCommande
   * GET /api/bon-de-reception/bon-de-commande/{bonDeCommandeId}
   */
  getByBonDeCommande(bonDeCommandeId: number): Observable<BonDeReceptionDTO[]> {
    return this.cacheService.get(
      this.CACHE_KEYS.BY_BON_COMMANDE(bonDeCommandeId),
      this.http.get<BonDeReceptionDTO[]>(`${this.apiUrl}/bon-de-commande/${bonDeCommandeId}`).pipe(
        catchError(this.handleError)
      )
    );
  }

  /**
   * Delete BonDeReception
   * DELETE /api/bon-de-reception/{id}
   */
  deleteBonDeReception(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`)
      .pipe(
        catchError(this.handleError),
        tap(() => {
          this.cacheService.invalidateByPrefix('bon-de-reception.');
        })
      );
  }

  /**
   * Download PDF for BonDeReception
   * GET /api/bon-de-reception/{id}/pdf
   */
  downloadPdf(id: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/${id}/pdf`, {
      responseType: 'blob'
    }).pipe(
      catchError(this.handleError)
    );
  }

  /**
   * Validate BonDeReception
   * PUT /api/bon-de-reception/{id}/validate
   * Updates the validation status (NON_VALIDE or VALIDE)
   */
  validateBonDeReception(id: number, validationStatus: 'NON_VALIDE' | 'VALIDE'): Observable<BonDeReceptionDTO> {
    return this.http.put<BonDeReceptionDTO>(`${this.apiUrl}/${id}/validate`, {
      validationStatus: validationStatus
    }).pipe(
      catchError(this.handleError),
      tap(() => {
        this.cacheService.invalidate(this.CACHE_KEYS.BY_ID(id));
        this.cacheService.invalidate(this.CACHE_KEYS.ALL);
      })
    );
  }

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
