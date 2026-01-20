import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { environment } from 'src/environments/environment.prod';
import { BonDeReceptionInkDTO } from '../models/BonDeReceptionInk';
import { CacheService } from './cache.service';

@Injectable({
  providedIn: 'root'
})
export class BonDeReceptionInkService {
  private http = inject(HttpClient);
  private cacheService = inject(CacheService);
  private apiUrl = environment.apiUrl + 'bon-de-reception-ink';

  private readonly CACHE_KEYS = {
    ALL: 'bon-de-reception-ink.all',
    BY_ID: (id: number) => `bon-de-reception-ink.${id}`,
    BY_BON_COMMANDE: (bonDeCommandeInkId: number) => `bon-de-reception-ink.bc.${bonDeCommandeInkId}`,
  };

  constructor() { }

  /**
   * Update BonDeReceptionInk with reception date and received quantities
   * PUT /api/bon-de-reception-ink/{id}
   * This is the main method for updating a GR when goods are received
   */
  updateBonDeReceptionInk(id: number, dto: BonDeReceptionInkDTO): Observable<BonDeReceptionInkDTO> {
    return this.http.put<BonDeReceptionInkDTO>(`${this.apiUrl}/${id}`, dto)
      .pipe(
        catchError(this.handleError),
        tap(() => {
          this.cacheService.invalidate(this.CACHE_KEYS.ALL);
          this.cacheService.invalidate(this.CACHE_KEYS.BY_ID(id));
          if (dto.bonDeCommandeInkId) {
            this.cacheService.invalidate(this.CACHE_KEYS.BY_BON_COMMANDE(dto.bonDeCommandeInkId));
          }
        })
      );
  }

  /**
   * Get remaining quantity to receive for a BonDeReceptionInk
   * GET /api/bon-de-reception-ink/{id}/remaining
   */
  getRemainingQuantity(id: number): Observable<number> {
    return this.http.get<number>(`${this.apiUrl}/${id}/remaining`)
      .pipe(
        catchError(this.handleError)
      );
  }

  /**
   * Get all BonDeReceptionInk
   * GET /api/bon-de-reception-ink
   */
  getAllBonDeReceptionInk(): Observable<BonDeReceptionInkDTO[]> {
    return this.cacheService.get(
      this.CACHE_KEYS.ALL,
      this.http.get<BonDeReceptionInkDTO[]>(this.apiUrl).pipe(
        catchError(this.handleError)
      )
    );
  }

  /**
   * Get BonDeReceptionInk by ID
   * GET /api/bon-de-reception-ink/{id}
   */
  getBonDeReceptionInkById(id: number): Observable<BonDeReceptionInkDTO> {
    return this.cacheService.get(
      this.CACHE_KEYS.BY_ID(id),
      this.http.get<BonDeReceptionInkDTO>(`${this.apiUrl}/${id}`).pipe(
        catchError(this.handleError)
      ),
      this.cacheService.getLongTTL()
    );
  }

  /**
   * Get all BonDeReceptionInk for a specific BonDeCommandeInk
   * GET /api/bon-de-reception-ink/bon-de-commande-ink/{bonDeCommandeInkId}
   */
  getByBonDeCommandeInk(bonDeCommandeInkId: number): Observable<BonDeReceptionInkDTO[]> {
    return this.cacheService.get(
      this.CACHE_KEYS.BY_BON_COMMANDE(bonDeCommandeInkId),
      this.http.get<BonDeReceptionInkDTO[]>(`${this.apiUrl}/bon-de-commande-ink/${bonDeCommandeInkId}`).pipe(
        catchError(this.handleError)
      )
    );
  }

  /**
   * Delete BonDeReceptionInk
   * DELETE /api/bon-de-reception-ink/{id}
   */
  deleteBonDeReceptionInk(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`)
      .pipe(
        catchError(this.handleError),
        tap(() => {
          this.cacheService.invalidateByPrefix('bon-de-reception-ink.');
        })
      );
  }

  /**
   * Download PDF for BonDeReceptionInk
   * GET /api/bon-de-reception-ink/{id}/pdf
   */
  downloadPdf(id: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/${id}/pdf`, {
      responseType: 'blob'
    }).pipe(
      catchError(this.handleError)
    );
  }

  /**
   * Validate BonDeReceptionInk
   * PUT /api/bon-de-reception-ink/{id}/validate
   * Updates the validation status (NON_VALIDE or VALIDE)
   */
  validateBonDeReceptionInk(id: number, validationStatus: 'NON_VALIDE' | 'VALIDE'): Observable<BonDeReceptionInkDTO> {
    return this.http.put<BonDeReceptionInkDTO>(`${this.apiUrl}/${id}/validate`, {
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
