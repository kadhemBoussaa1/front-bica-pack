import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Employee } from '../models/employee';
import { environment } from 'src/environments/environment.prod';
import { CacheService } from './cache.service';

export interface Absence {
  id?: number;
  employee: Employee;
  date: string;            // YYYY-MM-DD
  reason?: string;
  note?: string;
  createdBy?: string;
  createdAt?: string;
}


export interface AbsenceRequest {
  employeeId: number;
  date: string;            // YYYY-MM-DD
  reason?: string;
  note?: string;
}

export interface BulkAbsenceRequest {
  employeeIds: number[];
  date: string;            // YYYY-MM-DD
  reason?: string;
  note?: string;
}

export interface BulkUnmarkRequest {
  employeeIds: number[];
  date: string;            // YYYY-MM-DD
}

export interface AttendanceSummaryDTO {
  sousTraitantId: number;
  sousTraitantCodeUsine : string; 
  sousTraitantName : string ; 
  date: string;
  effectifActif: number;
  absents: number;
  presents: number;
}

@Injectable({ providedIn: 'root' })
export class AttendanceService {
  private http = inject(HttpClient);
  private cacheService = inject(CacheService);
  private baseUrl = `${environment.apiUrl}attendance`;
  private readonly CACHE_TTL_SHORT = 60 * 1000; // 1 minute (données changent fréquemment)

  constructor() {}

  getDailySummary(sousTraitantId: number, date: string): Observable<AttendanceSummaryDTO> {
    const params = new HttpParams().set('date', date);
    const cacheKey = `attendance.summary.${sousTraitantId}.${date}`;
    
    return this.cacheService.get(
      cacheKey,
      this.http.get<AttendanceSummaryDTO>(`${this.baseUrl}/summary/${sousTraitantId}`, { params }),
      this.CACHE_TTL_SHORT
    );
  }

  listAbsences(sousTraitantId: number, date: string): Observable<Absence[]> {
    const params = new HttpParams().set('date', date);
    const cacheKey = `attendance.absences.${sousTraitantId}.${date}`;
    
    return this.cacheService.get(
      cacheKey,
      this.http.get<Absence[]>(`${this.baseUrl}/absences/${sousTraitantId}`, { params }),
      this.CACHE_TTL_SHORT
    );
  }

  listPresents(sousTraitantId: number, date: string): Observable<Employee[]> {
    const params = new HttpParams().set('date', date);
    const cacheKey = `attendance.presents.${sousTraitantId}.${date}`;
    
    return this.cacheService.get(
      cacheKey,
      this.http.get<Employee[]>(`${this.baseUrl}/presents/${sousTraitantId}`, { params }),
      this.CACHE_TTL_SHORT
    );
  }

  markAbsent(payload: AbsenceRequest, xUser?: string) {
    const headers = xUser ? new HttpHeaders({ 'X-User': xUser }) : undefined;
    return this.http.post<Absence>(`${this.baseUrl}/absences`, payload, { headers }).pipe(
      tap(() => {
        // ✅ Invalide le cache pour cette date
        this.cacheService.invalidate(`attendance.absences.${payload.employeeId}.${payload.date}`);
        this.cacheService.invalidate(`attendance.summary.${payload.employeeId}.${payload.date}`);
        this.cacheService.invalidate(`attendance.presents.${payload.employeeId}.${payload.date}`);
        // Invalide aussi les caches par sous-traitant pour cette date
        this.cacheService.invalidateByPrefix(`attendance.absences.st.`);
        this.cacheService.invalidateByPrefix(`attendance.summary.`);
        this.cacheService.invalidateByPrefix(`attendance.presents.`);
      })
    );
  }

  unmarkAbsent(employeeId: number, date: string) {
    const params = new HttpParams().set('date', date);
    return this.http.delete<void>(`${this.baseUrl}/absences/${employeeId}`, { params }).pipe(
      tap(() => {
        this.cacheService.invalidate(`attendance.absences.${employeeId}.${date}`);
        this.cacheService.invalidateByPrefix(`attendance.absences.st.`);
        this.cacheService.invalidateByPrefix(`attendance.summary.`);
        this.cacheService.invalidateByPrefix(`attendance.presents.`);
      })
    );
  }

  markAbsentBulk(payload: BulkAbsenceRequest, xUser?: string) {
    const headers = xUser ? new HttpHeaders({ 'X-User': xUser }) : undefined;
    return this.http.post<Absence[]>(`${this.baseUrl}/absences/bulk`, payload, { headers }).pipe(
      tap(() => {
        this.cacheService.invalidateByPrefix(`attendance.`);
      })
    );
  }

  listAbsencesBySousTraitant(sousTraitantId: number, date: string): Observable<Absence[]> {
    const params = new HttpParams().set('date', date);
    const cacheKey = `attendance.absences.st.${sousTraitantId}.${date}`;
    
    return this.cacheService.get(
      cacheKey,
      this.http.get<Absence[]>(`${this.baseUrl}/sous-traitant/${sousTraitantId}`, { params }),
      this.CACHE_TTL_SHORT
    );
  }
  
  unmarkAbsentBulk(payload: BulkUnmarkRequest) {
    return this.http.delete<void>(`${this.baseUrl}/absences/bulk`, { body: payload }).pipe(
      tap(() => {
        this.cacheService.invalidateByPrefix(`attendance.`);
      })
    );
  }
}
