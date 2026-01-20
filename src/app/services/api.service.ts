import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from 'src/environments/environment.prod';
import { User } from '../models/user';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Fournisseur } from '../models/fournisseur';
import { Employee } from '../models/employee';
import { SousTraitant } from '../models/sousTraitant';
import { EffectifSousTraitant } from '../models/effectifSousTraitant';
import { Absence } from './attendance.service';
import { Client } from '../models/client';
import { TypeFournisseur } from '../models/type-fournisseur';
import { CacheService } from './cache.service';
import { SalaryIncreaseHistory } from '../models/salary-increase-history';



@Injectable({
  providedIn: 'root'
})

export class ApiService {
  private http = inject(HttpClient);
  private cacheService = inject(CacheService);
  
  apiUser: string;
  apiSousTraitant: string;
   apiEmployee: string;
    apiFournisseur: string;
    apiClient : string ; 
  apiUrl: string;
  
  private readonly CACHE_KEYS = {
    CLIENTS: 'api.clients.all',
    CLIENTS_BY_ID: (id: number) => `api.clients.${id}`,
    FOURNISSEURS: 'api.fournisseurs.all',
    FOURNISSEURS_BY_ID: (id: number) => `api.fournisseurs.${id}`,
    EMPLOYEES: 'api.employees.all',
    EMPLOYEES_BY_ID: (id: number) => `api.employees.${id}`,
    EMPLOYEES_BY_ST: (stId: number) => `api.employees.st.${stId}`,
    SOUS_TRAITANTS: 'api.sous-traitants.all',
    SOUS_TRAITANTS_BY_ID: (id: number) => `api.sous-traitants.${id}`,
    USERS: 'api.users.all',
    USERS_BY_ID: (id: number) => `api.users.${id}`,
  };

  constructor() { 
    this.apiUrl = environment.apiUrl ; 
    this.apiUser = this.apiUrl + 'users/';
    this.apiFournisseur = this.apiUrl + 'fournisseurs/';
        this.apiClient = this.apiUrl + 'clients/';
    this.apiSousTraitant = this.apiUrl + 'sous-traitants/';
    this.apiEmployee = this.apiUrl + 'employees/';

  }


   /// Users Services
   getUserById(id: number): Observable<User> {
    return this.cacheService.get(
      this.CACHE_KEYS.USERS_BY_ID(id),
      this.http.get<User>(this.apiUser + id),
      this.cacheService.getLongTTL()
    );
}

addUser(user: User): Observable<User> {
    return this.http.post<User>(this.apiUser, user).pipe(
      tap(() => {
        this.cacheService.invalidate(this.CACHE_KEYS.USERS);
      })
    );
}

deletUser(user: User): Observable<User> {
    return this.http.delete<User>(this.apiUser + user.id).pipe(
      tap(() => {
        this.cacheService.invalidate(this.CACHE_KEYS.USERS);
        this.cacheService.invalidate(this.CACHE_KEYS.USERS_BY_ID(user.id));
      })
    );
}

getAllUser(): Observable<User[]> {
    return this.cacheService.get(
      this.CACHE_KEYS.USERS,
      this.http.get<User[]>(this.apiUser)
    );
}

updateUser(user: User): Observable<User> {
    return this.http.put<User>(this.apiUser + user.id, user).pipe(
      tap(() => {
        this.cacheService.invalidate(this.CACHE_KEYS.USERS);
        this.cacheService.invalidate(this.CACHE_KEYS.USERS_BY_ID(user.id));
      })
    );
}


  /// Services for Fournisseur
    getFournisseurById(id: number): Observable<Fournisseur> {
        return this.cacheService.get(
          this.CACHE_KEYS.FOURNISSEURS_BY_ID(id),
          this.http.get<Fournisseur>(this.apiFournisseur + id),
          this.cacheService.getLongTTL()
        );
    }
    addFournisseur(fournisseur: Fournisseur): Observable<Fournisseur> {
        return this.http.post<Fournisseur>(this.apiFournisseur, fournisseur).pipe(
          tap(() => {
            this.cacheService.invalidate(this.CACHE_KEYS.FOURNISSEURS);
          })
        );
    }
    deleteFournisseur(fournisseur: Fournisseur): Observable<Fournisseur> {
        return this.http.delete<Fournisseur>(
            this.apiFournisseur + fournisseur.id
        ).pipe(
          tap(() => {
            this.cacheService.invalidate(this.CACHE_KEYS.FOURNISSEURS);
            this.cacheService.invalidate(this.CACHE_KEYS.FOURNISSEURS_BY_ID(fournisseur.id));
          })
        );
    }
    getAllFournisseurs(): Observable<Fournisseur[]> {
        return this.cacheService.get(
          this.CACHE_KEYS.FOURNISSEURS,
          this.http.get<Fournisseur[]>(this.apiFournisseur)
        );
    }
    updateFournisseur(fournisseur: Fournisseur): Observable<Fournisseur> {
        return this.http.put<Fournisseur>(
            this.apiFournisseur + fournisseur.id,
            fournisseur
        ).pipe(
          tap(() => {
            this.cacheService.invalidate(this.CACHE_KEYS.FOURNISSEURS);
            this.cacheService.invalidate(this.CACHE_KEYS.FOURNISSEURS_BY_ID(fournisseur.id));
          })
        );
    }

       getFournisseursByType(type: TypeFournisseur): Observable<Fournisseur[]> {
        return this.http.get<Fournisseur[]>(
            this.apiFournisseur + 'type/' + type
        );
    }
    getFournisseursByFamille(famille: string): Observable<Fournisseur[]> {
        return this.http.get<Fournisseur[]>(
            this.apiFournisseur + 'famille/' + famille
        );
    }
    


      /// EMPLOYEES API
    getEmployeeById(id: number): Observable<Employee> {
        return this.cacheService.get(
          this.CACHE_KEYS.EMPLOYEES_BY_ID(id),
          this.http.get<Employee>(this.apiEmployee + id),
          this.cacheService.getLongTTL()
        );
    }
    addEmployee(employee: Employee): Observable<Employee> {
        return this.http.post<Employee>(this.apiEmployee, employee).pipe(
          tap(() => {
            this.cacheService.invalidateByPrefix('api.employees');
          })
        );
    }
    deleteEmployee(employee: Employee): Observable<Employee> {
        return this.http.delete<Employee>(this.apiEmployee + employee.id).pipe(
          tap(() => {
            this.cacheService.invalidateByPrefix('api.employees');
          })
        );
    }
    getAllEmployees(): Observable<Employee[]> {
        return this.cacheService.get(
          this.CACHE_KEYS.EMPLOYEES,
          this.http.get<Employee[]>(this.apiEmployee)
        );
    }
    updateEmployee(employee: Employee): Observable<Employee> {
        return this.http.put<Employee>(
            this.apiEmployee + employee.id,
            employee
        ).pipe(
          tap(() => {
            this.cacheService.invalidateByPrefix('api.employees');
          })
        );
    }
     getAbsencesEmployee(employeeId : number): Observable<Absence[]> {
        return this.http.get<Absence[]>(this.apiEmployee+'absences/'+employeeId);
    }
    uploadEmployeePhoto(employeeId: number, file: File): Observable<void> {
        const formData = new FormData();
        formData.append('file', file);
    
        return this.http.post<void>(
            `${this.apiEmployee}${employeeId}/photo/upload`,
            formData
        ).pipe(
          tap(() => {
            this.cacheService.invalidate(this.CACHE_KEYS.EMPLOYEES_BY_ID(employeeId));
          })
        );
    }
    addEmployeeForSousTraitant(sousTraitantId: number, employee: Employee): Observable<Employee> {
        return this.http.post<Employee>(`${this.apiEmployee}sous-traitant/${sousTraitantId}`, employee).pipe(
          tap(() => {
            this.cacheService.invalidate(this.CACHE_KEYS.EMPLOYEES_BY_ST(sousTraitantId));
            this.cacheService.invalidate(this.CACHE_KEYS.EMPLOYEES);
          })
        );
    }
    getEmployeesBySousTraitant(sousTraitantId: number): Observable<Employee[]> {
        return this.cacheService.get(
          this.CACHE_KEYS.EMPLOYEES_BY_ST(sousTraitantId),
          this.http.get<Employee[]>(`${this.apiEmployee}sous-traitant/${sousTraitantId}`)
        );
    }
        
    getSuspendedEmployeesBySousTraitant(sousTraitantId: number): Observable<Employee[]> {
        return this.http.get<Employee[]>(`${this.apiEmployee}sous-traitant/suspended/${sousTraitantId}`);
    }

    /// Salary Increase History API
    addSalaryIncrease(employeeId: number, salaryIncrease: SalaryIncreaseHistory): Observable<SalaryIncreaseHistory> {
        return this.http.post<SalaryIncreaseHistory>(
            `${this.apiEmployee}${employeeId}/salary-increases`,
            salaryIncrease
        ).pipe(
            tap(() => {
                this.cacheService.invalidate(this.CACHE_KEYS.EMPLOYEES_BY_ID(employeeId));
                this.cacheService.invalidateByPrefix('api.employees');
            })
        );
    }

    getSalaryIncreasesByEmployee(employeeId: number): Observable<SalaryIncreaseHistory[]> {
        return this.http.get<SalaryIncreaseHistory[]>(
            `${this.apiEmployee}${employeeId}/salary-increases`
        );
    }

    deleteSalaryIncrease(id: number): Observable<void> {
        return this.http.delete<void>(
            `${this.apiUrl}salary-increases/${id}`
        ).pipe(
            tap(() => {
                this.cacheService.invalidateByPrefix('api.employees');
            })
        );
    }


        /// SousTraitant API
    getSousTraitantById(id: number): Observable<SousTraitant> {
        return this.cacheService.get(
          this.CACHE_KEYS.SOUS_TRAITANTS_BY_ID(id),
          this.http.get<SousTraitant>(this.apiSousTraitant + id),
          this.cacheService.getLongTTL()
        );
    }
    getSousTraitantByCodeUsine(code: number): Observable<SousTraitant> {
        return this.http.get<SousTraitant>(this.apiSousTraitant +'code/'+code);
    }
    addSousTraitant(sousTraitant: SousTraitant): Observable<SousTraitant> {
        return this.http.post<SousTraitant>(this.apiSousTraitant, sousTraitant).pipe(
          tap(() => {
            this.cacheService.invalidate(this.CACHE_KEYS.SOUS_TRAITANTS);
          })
        );
    }
    addEffectifSousTraitant(sousTraitant: EffectifSousTraitant , stId: number): Observable<EffectifSousTraitant> {
        return this.http.post<EffectifSousTraitant>(this.apiSousTraitant+'addEffectifPresent/'+stId, sousTraitant);
    }
    updateEffectifSousTraitant(sousTraitant: EffectifSousTraitant , effectifId: number): Observable<EffectifSousTraitant> {
        return this.http.put<EffectifSousTraitant>(this.apiSousTraitant+'updateEffectifPresent/'+effectifId, sousTraitant);
    }
    getEffectifByDate(sousTraitantId: number, dateJour: string): Observable<EffectifSousTraitant> {
        return this.http.get<EffectifSousTraitant>(`${this.apiSousTraitant}effectif/${sousTraitantId}/${dateJour}`);
      }
    deleteSousTraitant(sousTraitant: SousTraitant): Observable<SousTraitant> {
        return this.http.delete<SousTraitant>(
            this.apiSousTraitant + sousTraitant.id
        ).pipe(
          tap(() => {
            this.cacheService.invalidate(this.CACHE_KEYS.SOUS_TRAITANTS);
            this.cacheService.invalidate(this.CACHE_KEYS.SOUS_TRAITANTS_BY_ID(sousTraitant.id));
          })
        );
    }
    deleteEffectifPresent(effectifId : number): Observable<EffectifSousTraitant> {
        return this.http.delete<EffectifSousTraitant>(
            this.apiSousTraitant + effectifId+'/effectif'
        ); 
    }
    getAllSousTraitants(): Observable<SousTraitant[]> {
        return this.cacheService.get(
          this.CACHE_KEYS.SOUS_TRAITANTS,
          this.http.get<SousTraitant[]>(this.apiSousTraitant)
        );
    }
    updateSousTraitant(sousTraitant: SousTraitant): Observable<SousTraitant> {
        return this.http.put<SousTraitant>(
            this.apiSousTraitant + sousTraitant.id,
            sousTraitant
        ).pipe(
          tap(() => {
            this.cacheService.invalidate(this.CACHE_KEYS.SOUS_TRAITANTS);
            this.cacheService.invalidate(this.CACHE_KEYS.SOUS_TRAITANTS_BY_ID(sousTraitant.id));
          })
        );
    }

     /// Services for clients
    getClientById(id: number): Observable<Client> {
        return this.cacheService.get(
          this.CACHE_KEYS.CLIENTS_BY_ID(id),
          this.http.get<Client>(this.apiClient + id),
          this.cacheService.getLongTTL()
        );
    }
    addClient(client: Client): Observable<Client> {
        return this.http.post<Client>(this.apiClient, client).pipe(
          tap(() => {
            this.cacheService.invalidate(this.CACHE_KEYS.CLIENTS);
          })
        );
    }
    deleteClient(client: Client): Observable<Client> {
        return this.http.delete<Client>(this.apiClient + client.id).pipe(
          tap(() => {
            this.cacheService.invalidate(this.CACHE_KEYS.CLIENTS);
            this.cacheService.invalidate(this.CACHE_KEYS.CLIENTS_BY_ID(client.id));
          })
        );
    }
    getAllClients(): Observable<Client[]> {
        return this.cacheService.get(
          this.CACHE_KEYS.CLIENTS,
          this.http.get<Client[]>(this.apiClient)
        );
    }
    getAllClientsNotification(): Observable<Notification[]> {
        return this.http.get<Notification[]>(
            this.apiClient + 'checkaddClientNotifications'
        );
    }
    updateClient(client: Client): Observable<Client> {
        return this.http.put<Client>(this.apiClient + client.id, client).pipe(
          tap(() => {
            this.cacheService.invalidate(this.CACHE_KEYS.CLIENTS);
            this.cacheService.invalidate(this.CACHE_KEYS.CLIENTS_BY_ID(client.id));
          })
        );
    }

}
