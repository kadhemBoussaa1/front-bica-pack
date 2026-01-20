import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, forkJoin } from 'rxjs';
import { tap } from 'rxjs/operators';
import { CommandeDTO } from '../models/CommandeDTO';
import { environment } from 'src/environments/environment.prod';
import { CacheService } from './cache.service';

export interface RouleauCommandeDTO {
  id: number;
  commandeId: number;
  rouleauId: number;
  poidsReserve: number;
  metrageReserve?: number;
  etat: 'RESERVED' | 'CONSUMED' | 'CANCELED';
  dateAllocation?: string;
  dateConsommation?: string;
  dateAnnulation?: string;
}

@Injectable({ providedIn: 'root' })
export class CommandeService {
  private http = inject(HttpClient);
  private cacheService = inject(CacheService);
  private baseUrl = `${environment.apiUrl}commandes`; // ajuste si besoin

  private readonly CACHE_KEYS = {
    ALL: 'commande.all',
    ALL_NON_EXPORT_NON_FACT: 'commande.all.non-export-non-fact',
    ALL_OFFRES: 'commande.all.offres',
    ALL_EXPORT: 'commande.all.export',
    ALL_FACTURATION: 'commande.all.facturation',
    ALL_EXPORT_PLANIFIES: 'commande.all.export-planifies',
    BY_ID: (id: number) => `commande.${id}`,
  };

  /* CRUD */
  getAll(): Observable<CommandeDTO[]> {
    return this.cacheService.get(
      this.CACHE_KEYS.ALL,
      this.http.get<CommandeDTO[]>(this.baseUrl)
    );
  }

  getAllOkFacturation(): Observable<CommandeDTO[]> {
    return this.cacheService.get(
      this.CACHE_KEYS.ALL_FACTURATION,
      this.http.get<CommandeDTO[]>(`${this.baseUrl}/facturees`)
    );
  }

  getAllOkExport(): Observable<CommandeDTO[]> {
    return this.cacheService.get(
      this.CACHE_KEYS.ALL_EXPORT,
      this.http.get<CommandeDTO[]>(`${this.baseUrl}/exporte`)
    );
  }

  getAllNonExportNonFacturation(): Observable<CommandeDTO[]> {
    return this.cacheService.get(
      this.CACHE_KEYS.ALL_NON_EXPORT_NON_FACT,
      this.http.get<CommandeDTO[]>(`${this.baseUrl}/non-facturees-et-non-exporte`)
    );
  }

  getAllOffres(): Observable<CommandeDTO[]> {
    return this.cacheService.get(
      this.CACHE_KEYS.ALL_OFFRES,
      this.http.get<CommandeDTO[]>(`${this.baseUrl}/offres-de-prix`)
    );
  }

  getById(id: number): Observable<CommandeDTO> {
    return this.cacheService.get(
      this.CACHE_KEYS.BY_ID(id),
      this.http.get<CommandeDTO>(`${this.baseUrl}/${id}`),
      this.cacheService.getLongTTL()
    );
  }

  create(payload: CommandeDTO): Observable<CommandeDTO> {
    return this.http.post<CommandeDTO>(this.baseUrl, payload).pipe(
      tap(() => {
        this.cacheService.invalidateByPrefix('commande.all');
      })
    );
  }

  update(payload: CommandeDTO): Observable<CommandeDTO> { 
    // 🔍 Debug: Log the exact payload being sent to backend
    console.log('=== HTTP REQUEST DEBUG ===');
    console.log('PUT URL:', `${this.baseUrl}/${payload.id}`);
    console.log('Request payload:', JSON.stringify(payload, null, 2));
    console.log('Price fields in payload:');
    console.log('  prixKilo:', payload.prixKilo, typeof payload.prixKilo);
    console.log('  marge:', payload.marge, typeof payload.marge);
    console.log('  tauxPerte:', payload.tauxPerte, typeof payload.tauxPerte);
    console.log('  prixCarton:', payload.prixCarton, typeof payload.prixCarton);
    console.log('  prixTransport:', payload.prixTransport, typeof payload.prixTransport);
    
    return this.http.put<CommandeDTO>(`${this.baseUrl}/${payload.id}`, payload).pipe(
      tap(() => {
        this.cacheService.invalidateByPrefix('commande.all');
        if (payload.id) {
          this.cacheService.invalidate(this.CACHE_KEYS.BY_ID(payload.id));
        }
      })
    );
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`).pipe(
      tap(() => {
        this.cacheService.invalidateByPrefix('commande.all');
        this.cacheService.invalidate(this.CACHE_KEYS.BY_ID(id));
      })
    );
  }

  deleteMany(ids: number[]): Observable<void[]> {
    return forkJoin(ids.map(id => this.delete(id)));
  }

  /* Métier */
  calculPoidsNecessaire(commandeId: number, grammage: number): Observable<void> {
    const params = new HttpParams().set('grammage', grammage);
    return this.http.post<void>(`${this.baseUrl}/${commandeId}/calcul-poids`, null, { params });
  }

  reserver(commandeId: number , rouleauId : number  , poids : number): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/${commandeId}/${rouleauId}/${poids}/reserver`, null);
  }

  consommer(commandeId: number): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/${commandeId}/consommer`, null);
  }

  annulerReservation(commandeId: number): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/${commandeId}/annuler-reservation`, null);
  }

  getAllocations(commandeId: number): Observable<RouleauCommandeDTO[]> {
    return this.http.get<RouleauCommandeDTO[]>(`${this.baseUrl}/${commandeId}/allocations`);
  }
getByExportStatus(status: string): Observable<CommandeDTO[]> {
  return this.http.get<CommandeDTO[]>(`${this.baseUrl}/export-status/${status}`);
}

updateExportStatus(commandeId: number, status: string): Observable<string> {
  return this.http.put(`${this.baseUrl}/${commandeId}/export-status?status=${status}`, null, { responseType: 'text' });
}

  uploadImage(commandeId: number, file: File): Observable<void> {
    const form = new FormData();
    form.append('file', file, file.name); // le nom du champ DOIT être "file"
    return this.http.post<void>(`${this.baseUrl}/${commandeId}/fichier/upload`, form);
  }
  uploadImage2(commandeId: number, file: File): Observable<void> {
    const form = new FormData();
    form.append('file', file, file.name); // le nom du champ DOIT être "file"
    return this.http.post<void>(`${this.baseUrl}/${commandeId}/fichier2/upload`, form);
  }
  uploadImage3(commandeId: number, file: File): Observable<void> {
    const form = new FormData();
    form.append('file', file, file.name); // le nom du champ DOIT être "file"
    return this.http.post<void>(`${this.baseUrl}/${commandeId}/fichier3/upload`, form);
  }
  uploadImage4(commandeId: number, file: File): Observable<void> {
    const form = new FormData();
    form.append('file', file, file.name); // le nom du champ DOIT être "file"
    return this.http.post<void>(`${this.baseUrl}/${commandeId}/fichier4/upload`, form);
  }
  addAllocation(commandeId: number, payload: { rouleauId: number; poidsReserve: number }) {
    return this.http.post<RouleauCommandeDTO>(
      `${this.baseUrl}/${commandeId}/allocations`,
      payload
    );
  }

  consumeAllocation(commandeId: number, allocationId: number) {
    return this.http.post<RouleauCommandeDTO>(
      `${this.baseUrl}/${commandeId}/allocations/${allocationId}/consommer`,
      null
    );
  }

  deleteAllocation(commandeId: number, allocationId: number) {
    return this.http.delete<void>(
      `${this.baseUrl}/${commandeId}/allocations/${allocationId}`
    );
  }

  /* === ✅ Nouveaux endpoints === */
  updateExport(commandeId: number, okExport: boolean): Observable<string> {
    return this.http.put(`${this.baseUrl}/${commandeId}/export?okExport=${okExport}`, null, { responseType: 'text' }).pipe(
      tap(() => {
        this.cacheService.invalidateByPrefix('commande.all');
        this.cacheService.invalidate(this.CACHE_KEYS.BY_ID(commandeId));
      })
    );
  }

  updateFacturation(commandeId: number, okFacturation: boolean): Observable<string> {
    return this.http.put(`${this.baseUrl}/${commandeId}/facturation?okFacturation=${okFacturation}`, null, { responseType: 'text' }).pipe(
      tap(() => {
        this.cacheService.invalidateByPrefix('commande.all');
        this.cacheService.invalidate(this.CACHE_KEYS.BY_ID(commandeId));
      })
    );
  }

  planifierExport(payload: {
  commandeId: number;
  plannedExportDate: string;
  comments?: string;
}): Observable<string> {
  return this.http.post(
    `${this.baseUrl}/planifier-export`,
    payload,
    { responseType: 'text' }
  );
}

annulerPlanificationExport(commandeId: number): Observable<string> {
  return this.http.post(
    `${this.baseUrl}/annuler-planification/${commandeId}`,
    {},
    { responseType: 'text' }
  );
}

getExportPlanifies(): Observable<CommandeDTO[]> {
  return this.cacheService.get(
    this.CACHE_KEYS.ALL_EXPORT_PLANIFIES,
    this.http.get<CommandeDTO[]>(`${this.baseUrl}/export-planifies`)
  );
}



}
