import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpEventType } from '@angular/common/http';
import { filter, map, Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { ImportModel, RouleauImport } from '../models/import';
import { environment } from 'src/environments/environment.prod';
import { CacheService } from './cache.service';

@Injectable({
  providedIn: 'root'
})
export class ImportService {
  private http = inject(HttpClient);
  private cacheService = inject(CacheService);
  private apiUrl = `${environment.apiUrl}imports`;

  private readonly CACHE_KEYS = {
    ALL: 'import.all',
    BY_ID: (id: number) => `import.${id}`,
    ROULEAUX: (importId: number) => `import.${importId}.rouleaux`,
  };

  constructor() {}

  // ▶ Ajouter un nouvel import
  createImport(data: ImportModel): Observable<ImportModel> {
    return this.http.post<ImportModel>(this.apiUrl, data).pipe(
      tap(() => {
        this.cacheService.invalidate(this.CACHE_KEYS.ALL);
      })
    );
  }

  // ▶ Obtenir un import par ID
  getImportById(id: number): Observable<ImportModel> {
    return this.cacheService.get(
      this.CACHE_KEYS.BY_ID(id),
      this.http.get<ImportModel>(`${this.apiUrl}/${id}`),
      this.cacheService.getLongTTL()
    );
  }

  // ▶ Obtenir tous les imports
  getAllImports(): Observable<ImportModel[]> {
    return this.cacheService.get(
      this.CACHE_KEYS.ALL,
      this.http.get<ImportModel[]>(this.apiUrl)
    );
  }

  // ▶ Supprimer un import
  deleteImport(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`).pipe(
      tap(() => {
        this.cacheService.invalidate(this.CACHE_KEYS.ALL);
        this.cacheService.invalidate(this.CACHE_KEYS.BY_ID(id));
        this.cacheService.invalidate(this.CACHE_KEYS.ROULEAUX(id));
      })
    );
  }
// ▶ Rechercher les rouleaux disponibles par laize et poids minimum
searchRouleauxByLaizeAndPoidsMin(laize: number, poidsMin: number): Observable<RouleauImport[]> {
  const url = `${this.apiUrl}/search?laize=${laize}&poidsMin=${poidsMin}`;
  return this.http.get<RouleauImport[]>(url);
}

  // ▶ Ajouter un rouleau à un import
  addRouleauToImport(importId: number, rouleau: RouleauImport): Observable<RouleauImport> {
    return this.http.post<RouleauImport>(`${this.apiUrl}/${importId}/rouleaux`, rouleau).pipe(
      tap(() => {
        this.cacheService.invalidate(this.CACHE_KEYS.ROULEAUX(importId));
        this.cacheService.invalidate(this.CACHE_KEYS.BY_ID(importId));
      })
    );
  }
  uploadFacture(importId: number, file: File): Observable<void> {
    const form = new FormData();
    form.append('file', file, file.name); // le nom du champ DOIT être "file"
    return this.http.post<void>(`${this.apiUrl}/${importId}/fichier/upload`, form).pipe(
      tap(() => {
        this.cacheService.invalidate(this.CACHE_KEYS.BY_ID(importId));
      })
    );
  }
  uploadPackingList(importId: number, file: File): Observable<void> {
    const form = new FormData();
    form.append('file', file, file.name); // le nom du champ DOIT être "file"
    return this.http.post<void>(`${this.apiUrl}/${importId}/packing-list/upload`, form);
  }

  uploadFactureWithProgress(importId: number, file: File): Observable<number> {
    const form = new FormData();
    form.append('file', file, file.name);
    return this.http.post(`${this.apiUrl}/${importId}/fichier/upload`, form, {
      reportProgress: true,
      observe: 'events'
    }).pipe(
      filter(evt => evt.type === HttpEventType.UploadProgress || evt.type === HttpEventType.Response),
      map(evt => {
        if (evt.type === HttpEventType.UploadProgress) {
          const percent = evt.total ? Math.round((100 * evt.loaded) / evt.total) : 0;
          return percent;
        }
        // Réponse finale (202/200) => 100%
        return 100;
      })
    );
  }

  // ▶ Modifier un rouleau
  updateRouleau(rouleauId: number, rouleau: RouleauImport): Observable<RouleauImport> {
    return this.http.put<RouleauImport>(`${this.apiUrl}/rouleaux/${rouleauId}`, rouleau).pipe(
      tap(() => {
        // Invalide tous les caches de rouleaux (on ne connaît pas l'importId ici)
        this.cacheService.invalidateByPrefix('import.');
      })
    );
  }

  // ▶ Supprimer un rouleau
  deleteRouleau(rouleauId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/rouleaux/${rouleauId}`).pipe(
      tap(() => {
        this.cacheService.invalidateByPrefix('import.');
      })
    );
  }

  // ▶ Update complet (si nécessaire)
updateImport(importData: ImportModel): Observable<ImportModel> {
  return this.http.post<ImportModel>(`${this.apiUrl}`, importData).pipe(
    tap(() => {
      this.cacheService.invalidate(this.CACHE_KEYS.ALL);
      if (importData.id) {
        this.cacheService.invalidate(this.CACHE_KEYS.BY_ID(importData.id));
        this.cacheService.invalidate(this.CACHE_KEYS.ROULEAUX(importData.id));
      }
    })
  );
}

listRouleaux(importId: number) {
  return this.cacheService.get(
    this.CACHE_KEYS.ROULEAUX(importId),
    this.http.get<RouleauImport[]>(`${this.apiUrl}/${importId}/rouleaux`)
  );
}


}
