import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { environment } from 'src/environments/environment.prod';
import { DocumentFacturation } from '../models/documentFacture';
import { FactureVente, FactureAchat } from '../models/facture-achat-delavage';
import { CacheService } from './cache.service';

export interface AffectationRequest {
  commandeId: number;
  pourcentage: number;
}

export interface DeviseTotalDTO {
  devise : string ; 
  total : number ; 
}
const API_URL = `${environment.apiUrl}factures-vente`;
const API_URL_ACHAT = `${environment.apiUrl}factures-achat`;
@Injectable({
  providedIn: 'root'
})
export class FacturationService {
  private http = inject(HttpClient);
  private cacheService = inject(CacheService);

  private readonly CACHE_KEYS = {
    VENTE_ALL: 'facture.vente.all',
    VENTE_BY_ID: (id: number) => `facture.vente.${id}`,
    VENTE_TOTAL: 'facture.vente.total',
    ACHAT_ALL: 'facture.achat.all',
    ACHAT_BY_ID: (id: number) => `facture.achat.${id}`,
    ACHAT_TOTAL: 'facture.achat.total',
  };

  constructor() {}

  getAll(): Observable<FactureVente[]> {
    return this.cacheService.get(
      this.CACHE_KEYS.VENTE_ALL,
      this.http.get<FactureVente[]>(API_URL)
    );
  }

  getTotalFacturesAchat(): Observable<DeviseTotalDTO[]> {
    return this.cacheService.get(
      this.CACHE_KEYS.ACHAT_TOTAL,
      this.http.get<DeviseTotalDTO[]>(API_URL_ACHAT+'/totals'),
      2 * 60 * 1000 // TTL court : 2 minutes (total change souvent)
    );
  }

  getTotalFacturesVente(): Observable<any> {
    return this.cacheService.get(
      this.CACHE_KEYS.VENTE_TOTAL,
      this.http.get<any>(API_URL+'/totals'),
      2 * 60 * 1000 // TTL court : 2 minutes
    );
  }

  getById(id: number): Observable<FactureVente> {
    return this.cacheService.get(
      this.CACHE_KEYS.VENTE_BY_ID(id),
      this.http.get<FactureVente>(`${API_URL}/${id}`),
      this.cacheService.getLongTTL()
    );
  }

  create(facture: FactureVente): Observable<FactureVente> {
    return this.http.post<FactureVente>(API_URL, facture).pipe(
      tap(() => {
        this.cacheService.invalidate(this.CACHE_KEYS.VENTE_ALL);
        this.cacheService.invalidate(this.CACHE_KEYS.VENTE_TOTAL);
      })
    );
  }

  update(id: number, facture: FactureVente): Observable<FactureVente> {
    return this.http.put<FactureVente>(`${API_URL}/${id}`, facture).pipe(
      tap(() => {
        this.cacheService.invalidate(this.CACHE_KEYS.VENTE_ALL);
        this.cacheService.invalidate(this.CACHE_KEYS.VENTE_BY_ID(id));
        this.cacheService.invalidate(this.CACHE_KEYS.VENTE_TOTAL);
      })
    );
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${API_URL}/${id}`).pipe(
      tap(() => {
        this.cacheService.invalidate(this.CACHE_KEYS.VENTE_ALL);
        this.cacheService.invalidate(this.CACHE_KEYS.VENTE_BY_ID(id));
        this.cacheService.invalidate(this.CACHE_KEYS.VENTE_TOTAL);
      })
    );
  }


  uploadFactureFile(id: number, file: File): Observable<any> {
    const formData = new FormData();
    formData.append('file', file);
  
    return this.http.post(`${API_URL}/facture/${id}/upload`, formData).pipe(
      tap(() => {
        this.cacheService.invalidate(this.CACHE_KEYS.VENTE_BY_ID(id));
      })
    );
  }


// getFacturesAchatPagedFiltered(
//   page: number,
//   size: number,
//   sortField: string,
//   sortOrder: string,
//   filters: { search?: string; fournisseurId?: number; exonere?: boolean }
// ): Observable<any> {
//   const params: any = {
//     page,
//     size,
//     sortField,
//     sortOrder
//   };

//   if (filters.search) params.search = filters.search;
//   if (filters.fournisseurId) params.fournisseurId = filters.fournisseurId;
//   if (filters.exonere !== undefined) params.exonere = filters.exonere;

//   return this.http.get<any>(API_URL_ACHAT+ '/page', { params });
// }

getFacturesAchatPagedFiltered(
  page: number,
  size: number,
  sortField: string,
  sortOrder: string,
  filters: { search?: string; fournisseurId?: number; startDate?: string; endDate?: string }
): Observable<any> {
  const params: any = { page, size, sortField, sortOrder };

  if (filters.search) params.search = filters.search;
  if (filters.fournisseurId) params.fournisseurId = filters.fournisseurId;
  if (filters.startDate) params.startDate = filters.startDate; // format YYYY-MM-DD
  if (filters.endDate) params.endDate = filters.endDate;

  return this.http.get<any>(API_URL_ACHAT + '/page', { params });
}

// getFacturesVentePagedFiltered(
//   page: number,
//   size: number,
//   sortField: string,
//   sortOrder: string,
//   filters: { search?: string; fournisseurId?: number; exonere?: boolean }
// ): Observable<any> {
//   const params: any = {
//     page,
//     size,
//     sortField,
//     sortOrder
//   };

//   if (filters.search) params.search = filters.search;
//   if (filters.fournisseurId) params.fournisseurId = filters.fournisseurId;
//   if (filters.exonere !== undefined) params.exonere = filters.exonere;

//   return this.http.get<any>(API_URL+ '/page', { params });
// }


getFacturesVentePagedFiltered(
  page: number,
  size: number,
  sortField: string,
  sortOrder: string,
  filters: { search?: string; fournisseurId?: number; startDate?: string; endDate?: string }
): Observable<any> {
  const params: any = { page, size, sortField, sortOrder };

  if (filters.search) params.search = filters.search;
  if (filters.fournisseurId) params.fournisseurId = filters.fournisseurId;
  if (filters.startDate) params.startDate = filters.startDate; // format YYYY-MM-DD
  if (filters.endDate) params.endDate = filters.endDate;

  return this.http.get<any>(API_URL + '/page', { params });
}
  // 🔹 CRUD Facture Achat
  getAllFactureAchat(): Observable<FactureAchat[]> {
    return this.cacheService.get(
      this.CACHE_KEYS.ACHAT_ALL,
      this.http.get<FactureAchat[]>(API_URL_ACHAT)
    );
  }

  getFactureAchatById(id: number): Observable<FactureAchat> {
    return this.cacheService.get(
      this.CACHE_KEYS.ACHAT_BY_ID(id),
      this.http.get<FactureAchat>(`${API_URL_ACHAT}/${id}`),
      this.cacheService.getLongTTL()
    );
  }

  createFactureAchat(facture: FactureAchat): Observable<FactureAchat> {
    return this.http.post<FactureAchat>(API_URL_ACHAT, facture).pipe(
      tap(() => {
        this.cacheService.invalidate(this.CACHE_KEYS.ACHAT_ALL);
        this.cacheService.invalidate(this.CACHE_KEYS.ACHAT_TOTAL);
      })
    );
  }

  updateFactureAchat(id: number, facture: FactureAchat): Observable<FactureAchat> {
    return this.http.put<FactureAchat>(`${API_URL_ACHAT}/${id}`, facture).pipe(
      tap(() => {
        this.cacheService.invalidate(this.CACHE_KEYS.ACHAT_ALL);
        this.cacheService.invalidate(this.CACHE_KEYS.ACHAT_BY_ID(id));
        this.cacheService.invalidate(this.CACHE_KEYS.ACHAT_TOTAL);
      })
    );
  }

  deleteFactureAchat(id: number): Observable<void> {
    return this.http.delete<void>(`${API_URL_ACHAT}/${id}`).pipe(
      tap(() => {
        this.cacheService.invalidate(this.CACHE_KEYS.ACHAT_ALL);
        this.cacheService.invalidate(this.CACHE_KEYS.ACHAT_BY_ID(id));
        this.cacheService.invalidate(this.CACHE_KEYS.ACHAT_TOTAL);
      })
    );
  }

  // 🔹 Upload d'un seul document
  uploadDocument(id: number, file: File, role: string): Observable<DocumentFacturation> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('role', role);
    return this.http.post<DocumentFacturation>(`${API_URL_ACHAT}/${id}/upload`, formData).pipe(
      tap(() => {
        this.cacheService.invalidate(this.CACHE_KEYS.ACHAT_BY_ID(id));
      })
    );
  }

  // 🔹 Upload de plusieurs documents en une seule requête
  uploadMultipleDocuments(id: number, files: File[], role: string): Observable<DocumentFacturation[]> {
    const formData = new FormData();
    files.forEach(file => formData.append('files', file));
    formData.append('role', role);
    return this.http.post<DocumentFacturation[]>(`${API_URL_ACHAT}/${id}/upload-multiple`, formData);
  }

  // 🔹 Supprimer un document lié à une facture
  deleteDocument( documentId: number): Observable<void> {
    return this.http.delete<void>(`${API_URL_ACHAT}/facture/${documentId}`);
  }

  affecterLigneFacture(ligneId: number, affectations: AffectationRequest[]): Observable<void> {
    return this.http.post<void>(`${API_URL_ACHAT}/lignes/${ligneId}/affectations`, affectations);
  }
}
