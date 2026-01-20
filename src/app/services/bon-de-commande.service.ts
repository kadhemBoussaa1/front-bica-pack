import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { environment } from 'src/environments/environment.prod';
import { CacheService } from './cache.service';

export interface LigneBonDeCommandeDTO {
  id?: number;
  designation?: string;
  prixUnit?: number;
  quantite?: number;
  totalHt?: number;
  grammage?: number;
  laize?: number;
  bonDeCommandeId?: number;
}

export interface BonDeCommandeDTO {
  id?: number;
  totalHt?: number;
  totalQuantityOrdered?: number;
  estimatedReceivingDate?: string | Date; // Date estimée de réception
  addresse?: string;
  numeroBon?: string;
  date?: string | Date; 
  bonDeReceptionId?: number; // Référence au BR auto-généré
  fournisseurId?: number;  
  fournisseurNom?: string;
  fournisseurMatFisc?: string;
  fournisseurAdresse?: string;
  fournisseurEmail?: string;
  fournisseurPhone1?: string;
  invoiceUrl?: string;
  createdBy?: string;
  observation?: string;
  lignes?: LigneBonDeCommandeDTO[];
}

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
export class BonDeCommandeService {
  private http = inject(HttpClient);
  private cacheService = inject(CacheService);
  private apiUrl = environment.apiUrl+'bon-de-commande';
  private fournisseurUrl = environment.apiUrl+'fournisseurs';

  private readonly CACHE_KEYS = {
    ALL: 'bon-de-commande.all',
    BY_ID: (id: number) => `bon-de-commande.${id}`,
    FOURNISSEURS: 'bon-de-commande.fournisseurs.all',
    FOURNISSEUR_BY_ID: (id: number) => `bon-de-commande.fournisseur.${id}`,
  };

  constructor() { }

  // ========== BON DE COMMANDE METHODS ==========

  /**
   * Create a new BonDeCommande
   */
  createBonDeCommande(bonDeCommande: BonDeCommandeDTO): Observable<BonDeCommandeDTO> {
    return this.http.post<BonDeCommandeDTO>(this.apiUrl, bonDeCommande)
      .pipe(
        catchError(this.handleError),
        tap(() => {
          this.cacheService.invalidate(this.CACHE_KEYS.ALL);
        })
      );
  }

  /**
   * Get all BonDeCommande
   */
  getAllBonDeCommande(): Observable<BonDeCommandeDTO[]> {
    return this.cacheService.get(
      this.CACHE_KEYS.ALL,
      this.http.get<BonDeCommandeDTO[]>(this.apiUrl).pipe(
        catchError(this.handleError)
      )
    );
  }

  /**
   * Get BonDeCommande by ID
   */
  getBonDeCommandeById(id: number): Observable<BonDeCommandeDTO> {
    return this.cacheService.get(
      this.CACHE_KEYS.BY_ID(id),
      this.http.get<BonDeCommandeDTO>(`${this.apiUrl}/${id}`).pipe(
        catchError(this.handleError)
      ),
      this.cacheService.getLongTTL()
    );
  }

  /**
   * Update BonDeCommande
   */
  updateBonDeCommande(id: number, bonDeCommande: BonDeCommandeDTO): Observable<BonDeCommandeDTO> {
    return this.http.put<BonDeCommandeDTO>(`${this.apiUrl}/${id}`, bonDeCommande)
      .pipe(
        catchError(this.handleError),
        tap(() => {
          this.cacheService.invalidate(this.CACHE_KEYS.ALL);
          this.cacheService.invalidate(this.CACHE_KEYS.BY_ID(id));
        })
      );
  }

  /**
   * Delete BonDeCommande
   */
  deleteBonDeCommande(id: number): Observable<void> {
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
   * Download PDF for BonDeCommande
   */
  downloadPdf(id: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/${id}/pdf`, {
      responseType: 'blob'
    }).pipe(
      catchError(this.handleError)
    );
  }

  /**
   * Upload invoice for BonDeCommande
   */
  uploadInvoice(id: number, file: File): Observable<BonDeCommandeDTO> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<BonDeCommandeDTO>(`${this.apiUrl}/${id}/invoice`, formData)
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