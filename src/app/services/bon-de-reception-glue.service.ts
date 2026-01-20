import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { environment } from 'src/environments/environment.prod';
import { BonDeReceptionGlueDTO } from '../models/bon-de-reception-glue';
import { CacheService } from './cache.service';

@Injectable({
  providedIn: 'root'
})
export class BonDeReceptionGlueService {
  private http = inject(HttpClient);
  private cacheService = inject(CacheService);
  private apiUrl = environment.apiUrl + 'bon-de-reception-glue';

  private readonly CACHE_KEYS = {
    ALL: 'bon-de-reception-glue.all',
    BY_ID: (id: number) => `bon-de-reception-glue.${id}`,
    BY_BON_COMMANDE_GLUE: (bonDeCommandeGlueId: number) => `bon-de-reception-glue.bcg.${bonDeCommandeGlueId}`,
  };

  constructor() { }

  /**
   * Update BonDeReceptionGlue with reception date and received quantities
   * PUT /api/bon-de-reception-glue/{id}
   * This is the main method for updating a GR when goods are received
   */
  updateBonDeReceptionGlue(id: number, dto: BonDeReceptionGlueDTO): Observable<BonDeReceptionGlueDTO> {
    return this.http.put<BonDeReceptionGlueDTO>(`${this.apiUrl}/${id}`, dto)
      .pipe(
        catchError(this.handleError),
        tap(() => {
          this.cacheService.invalidate(this.CACHE_KEYS.ALL);
          this.cacheService.invalidate(this.CACHE_KEYS.BY_ID(id));
        })
      );
  }

  /**
   * Get remaining quantity to receive for a BonDeReceptionGlue
   * GET /api/bon-de-reception-glue/{id}/remaining
   */
  getRemainingQuantity(id: number): Observable<number> {
    return this.http.get<number>(`${this.apiUrl}/${id}/remaining`)
      .pipe(
        catchError(this.handleError)
      );
  }

  /**
   * Get all BonDeReceptionGlue
   * GET /api/bon-de-reception-glue
   */
  getAllBonDeReceptionGlue(): Observable<BonDeReceptionGlueDTO[]> {
    return this.cacheService.get(
      this.CACHE_KEYS.ALL,
      this.http.get<BonDeReceptionGlueDTO[]>(this.apiUrl).pipe(
        catchError(this.handleError)
      )
    );
  }

  /**
   * Get BonDeReceptionGlue by ID
   * GET /api/bon-de-reception-glue/{id}
   */
  getBonDeReceptionGlueById(id: number): Observable<BonDeReceptionGlueDTO> {
    return this.cacheService.get(
      this.CACHE_KEYS.BY_ID(id),
      this.http.get<BonDeReceptionGlueDTO>(`${this.apiUrl}/${id}`).pipe(
        catchError(this.handleError)
      ),
      this.cacheService.getLongTTL()
    );
  }

  /**
   * Get all BonDeReceptionGlue for a specific BonDeCommandeGlue
   * GET /api/bon-de-reception-glue/bon-de-commande-glue/{bonDeCommandeGlueId}
   */
  getByBonDeCommandeGlue(bonDeCommandeGlueId: number): Observable<BonDeReceptionGlueDTO[]> {
    return this.cacheService.get(
      this.CACHE_KEYS.BY_BON_COMMANDE_GLUE(bonDeCommandeGlueId),
      this.http.get<BonDeReceptionGlueDTO[]>(`${this.apiUrl}/bon-de-commande-glue/${bonDeCommandeGlueId}`).pipe(
        catchError(this.handleError)
      )
    );
  }

  /**
   * Delete BonDeReceptionGlue
   * DELETE /api/bon-de-reception-glue/{id}
   */
  deleteBonDeReceptionGlue(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`)
      .pipe(
        catchError(this.handleError),
        tap(() => {
          this.cacheService.invalidateByPrefix('bon-de-reception-glue.');
        })
      );
  }

  /**
   * Download PDF for BonDeReceptionGlue
   * GET /api/bon-de-reception-glue/{id}/pdf
   */
  downloadPdf(id: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/${id}/pdf`, {
      responseType: 'blob'
    }).pipe(
      catchError(this.handleError)
    );
  }

  /**
   * Validate BonDeReceptionGlue
   * PUT /api/bon-de-reception-glue/{id}/validate
   * Updates the validation status (NON_VALIDE or VALIDE)
   */
  validateBonDeReceptionGlue(id: number, validationStatus: 'NON_VALIDE' | 'VALIDE'): Observable<BonDeReceptionGlueDTO> {
    return this.http.put<BonDeReceptionGlueDTO>(`${this.apiUrl}/${id}/validate`, {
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