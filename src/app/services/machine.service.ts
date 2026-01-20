import { HttpClient } from "@angular/common/http";
import { environment } from "src/environments/environment.prod";
import { Machine } from "../models/Machine.model";
import { Observable } from "rxjs";
import { tap } from "rxjs/operators";
import { Injectable, inject } from "@angular/core";
import { CacheService } from "./cache.service";

@Injectable({
  providedIn: 'root'
})
export class MachineService {
    private http = inject(HttpClient);
    private cacheService = inject(CacheService);
    private apiUrl = `${environment.apiUrl}machines`;

    private readonly CACHE_KEYS = {
        ALL: 'machine.all',
        BY_ID: (id: number) => `machine.${id}`,
    };

    constructor (){}

    getAll(): Observable<Machine[]>{
        return this.cacheService.get(
            this.CACHE_KEYS.ALL,
            this.http.get<Machine[]>(this.apiUrl)
        );
    }

    getById(id: number): Observable<Machine>{
        return this.cacheService.get(
            this.CACHE_KEYS.BY_ID(id),
            this.http.get<Machine>(`${this.apiUrl}/${id}`),
            this.cacheService.getLongTTL()
        );
    }

    create(machine: Machine): Observable<Machine>{
        return this.http.post<Machine>(this.apiUrl, machine).pipe(
            tap(() => {
                this.cacheService.invalidate(this.CACHE_KEYS.ALL);
            })
        );
    }

    update(id: number, machine: Machine): Observable<Machine>{
        return this.http.put<Machine>(`${this.apiUrl}/${id}`, machine).pipe(
            tap(() => {
                this.cacheService.invalidate(this.CACHE_KEYS.ALL);
                this.cacheService.invalidate(this.CACHE_KEYS.BY_ID(id));
            })
        );
    }

    delete(id: number): Observable<void>{
        return this.http.delete<void>(`${this.apiUrl}/${id}`).pipe(
            tap(() => {
                this.cacheService.invalidate(this.CACHE_KEYS.ALL);
                this.cacheService.invalidate(this.CACHE_KEYS.BY_ID(id));
            })
        );
    }

    uploadImage(machineId: number, file: File): Observable<Machine> {
        const formData = new FormData();
        formData.append('file', file, file.name);
        return this.http.post<Machine>(`${this.apiUrl}/${machineId}/image/upload`, formData).pipe(
            tap(() => {
                this.cacheService.invalidate(this.CACHE_KEYS.BY_ID(machineId));
                this.cacheService.invalidate(this.CACHE_KEYS.ALL);
            })
        );
    }

}