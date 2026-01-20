import { Component, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { Table } from 'primeng/table';
import { Employee } from 'src/app/models/employee';
import { SousTraitant } from 'src/app/models/sousTraitant';
import { ApiService } from 'src/app/services/api.service';
import { trigger, transition, style, animate } from '@angular/animations';
import { SalaryIncreaseHistory } from 'src/app/models/salary-increase-history';

@Component({
  selector: 'app-employees-st',
  templateUrl: './employees-st.component.html',
    styleUrls: ['./employees-st.component.scss', '../style-tab.scss'],
 animations: [
    trigger('fadeIn', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(20px)' }),
        animate('500ms ease', style({ opacity: 1, transform: 'translateY(0)' }))
      ])
    ])
  ],
  providers :[MessageService]
})
export class EmployeesStComponent {



  // ✅ AJOUTEZ CES 4 LIGNES de paginations
cardRows: number = 6;
cardFirst: number = 0;
cardTotal: number = 0;
cardRowsOptions: number[] = [6, 12, 18, 24];



// ✅ filtrage
filteredEmployees: Employee[] = [];
searchValue: string = '';

   // ✅ AJOUT : Référence à la table PrimeNG
  @ViewChild('dt') dt!: Table;


employee: Employee = new Employee(); // Remplacement de User par Employee
  employeeDialog: boolean = false;
  genders: any;
  deleteEmployeeDialog: boolean = false; // Mise à jour des noms des variables
  deleteEmployeesDialog: boolean = false;

  employees: Employee[] = []; // Remplacement de users par employees

  isDesktop: boolean = true;
  selectedEmployees: Employee[] = []; // Mise à jour de selectedUsers vers selectedEmployees

  loading: boolean = true;
  submitted: boolean = false;

  cols: any[] = [];
  types: any;
  statuses: any[] = [];
  selectedPhotoFile: File | null = null;

  // Salary increase fields
  salaryIncreaseDate?: Date;
  salaryIncreaseAmount?: number;
  salaryIncreaseRequestedBy?: string;
  salaryIncreasesList: Array<{date?: Date, amount?: number, requestedBy?: string}> = [];
  existingSalaryIncreases: SalaryIncreaseHistory[] = [];
  loadingSalaryIncreases: boolean = false;


  // 🆕 NOUVEAU : Système de navigation par étapes pour le dialog d'ajout employe
currentStep: number = 1;
totalSteps: number = 4;
steps = [
  { number: 1, label: 'Personnel', icon: 'pi-user', completed: false },
  { number: 2, label: 'Contact', icon: 'pi-phone', completed: false },
  { number: 3, label: 'Documents', icon: 'pi-id-card', completed: false },
  { number: 4, label: 'Emploi', icon: 'pi-briefcase', completed: false }
];



// 🆕 AJOUTEZ CETTE PROPRIÉTÉ APRÈS vos déclarations existantes
stepErrors = {
  step1: {
    firstname: '',
    lastname: '',
    birthDate: '',
    gender: ''
  },
  step2: {
    email: '',
    phoneNumber: '',
    address: ''
  },
  step3: {
    socialSecurityNumber: ''
  },
  step4: {
    department: '',
    hireDate: '',
    salary: ''
  }
};




  st: SousTraitant | null =null ; 
  // Patterns validation (inchangés car toujours applicables)
  cinPattern: RegExp = /^[0-9]{8}$/;
  adressePattern: RegExp = /^[a-zA-Z]+ [a-zA-Z]|[a-zA-Z 0-9]+$/;
  namePattern: RegExp = /^[a-zA-Z]+$/;
telPattern: RegExp = /^[+]?[\d\s-]{8,15}$/;
  emailPattern: RegExp = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  datePattern: RegExp = /^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[1-2][0-9]|3[0-1])$/;
  soustraitantId : any ; 
  rowsPerPageOptions = [5, 10, 20];
  isTable :string = 'true' ; 
  stateOptions = [
  { label: 'Table', value: 'true', icon: 'pi pi-table' },
  { label: 'Card', value: 'false', icon: 'pi pi-list' }
];


  constructor(private messageService: MessageService, private api: ApiService,private route : ActivatedRoute, 
     private router: Router) { }

  ngOnInit() {
      this.genders = [
          { label: 'Homme', value: 'Homme' },
          { label: 'Femme', value: 'Femme' }
      ];

      this.types = [
          { label: 'CDD', value: 'CDD' },
          { label: 'CDI', value: 'CDI' },
          { label: 'CIVP', value: 'CIVP' },
          { label: 'Autre', value: 'Autre' }
      ];
    //  this.soustraitantId = this.route.snapshot.paramMap.get('soustraitantId'); 
      // this.api.getAll Employees().subscribe(res => { // Mise à jour de l'API pour récupérer les employés
      //     this.employees = res;
      //     this.loading = false;
      //     console.log(this.employees);
      // }, err => {
      //     this.loading = false;
      // });
      this.getSt();
      this.cols = [
          { field: 'product', header: 'Product' },
          { field: 'price', header: 'Price' },
          { field: 'category', header: 'Category' },
          { field: 'rating', header: 'Reviews' },
          { field: 'inventoryStatus', header: 'Status' }
      ];

      this.checkScreenSize();
      window.addEventListener('resize', this.checkScreenSize.bind(this));
      this.getSt();
      this.statuses = [
          { label: 'INSTOCK', value: 'instock' },
          { label: 'LOWSTOCK', value: 'lowstock' },
          { label: 'OUTOFSTOCK', value: 'outofstock' }
      ];
  }

  checkScreenSize() {
      this.isDesktop = window.innerWidth >= 768;
  }

  getSt(){
    this.api.getSousTraitantByCodeUsine(3333).subscribe(res=>{
      this.st = res ;   
      this.soustraitantId = res.id; 
      this.getAllEmployees(this.st.id);

        // ✅ AJOUTEZ CETTE LIGNE :
    this.searchValue = ''; // Reset du filtre au chargement

    });
  }
 openNew() {
  this.employee = {
    id: 0,
    firstname: '',
    lastname: '',
    birthDate: new Date,
    gender: '',
    email: '',
    phoneNumber: '',
    address: '',
    hireDate: new Date,
    jobTitle: '',
    department: '',
    employmentType: '',
    salary: 0,
    socialSecurityNumber: '',
    matricule: '',
    cin: '',
    photo: '',
    contractEndDate: new Date
  };

  this.submitted = false;
  this.currentStep = 1;
  this.resetSteps();
  this.resetStepErrors(); // 🆕 AJOUTEZ CETTE LIGNE
  // Reset salary increase fields
  this.salaryIncreaseDate = undefined;
  this.salaryIncreaseAmount = undefined;
  this.salaryIncreaseRequestedBy = undefined;
  this.salaryIncreasesList = [];
  this.employeeDialog = true;
}

  deleteSelectedEmployees() {
      this.deleteEmployeesDialog = true;
  }

  editEmployee(employee: Employee) {
      this.employee = { ...employee };
        this.currentStep = 1;      // 🆕 AJOUTEZ
  this.resetSteps();         // 🆕 AJOUTEZ
      // Reset salary increase fields when editing
      this.salaryIncreaseDate = undefined;
      this.salaryIncreaseAmount = undefined;
      this.salaryIncreaseRequestedBy = undefined;
      this.salaryIncreasesList = [];
      this.existingSalaryIncreases = [];
      // Load existing salary increases for this employee
      if (employee.id) {
        this.loadSalaryIncreases(employee.id);
      }
      this.employeeDialog = true;
  }

  deleteEmployee(employee: Employee) {
      this.deleteEmployeeDialog = true;
      this.employee = { ...employee };
  }

  confirmDeleteSelected() {
      this.deleteEmployeesDialog = false;
      this.selectedEmployees.forEach(employee => {
          this.api.deleteEmployee(employee).subscribe(res => {
              // Handle success
          });
      });

      this.employees = this.employees.filter(val => !this.selectedEmployees.includes(val));
      this.messageService.add({ severity: 'success', summary: 'Successful', detail: 'Employees Deleted', life: 3000 });
      this.selectedEmployees = [];
  }

  confirmDelete() {
      this.deleteEmployeeDialog = false;
      this.api.deleteEmployee(this.employee).subscribe(res => {
          this.employees = this.employees.filter(val => val.id !== this.employee.id);
          this.messageService.add({ severity: 'success', summary: 'Successful', detail: 'Employee Deleted', life: 3000 });
          this.resetEmployeeForm();
      });
  }

 hideDialog() {
  this.employeeDialog = false;
  this.submitted = false;
  this.currentStep = 1;
  this.resetSteps();
  this.resetStepErrors(); // 🆕 AJOUTEZ CETTE LIGNE
  // Reset salary increase fields
  this.salaryIncreaseDate = undefined;
  this.salaryIncreaseAmount = undefined;
  this.salaryIncreaseRequestedBy = undefined;
  this.salaryIncreasesList = [];
}

  // === NAVIGATION ENTRE ÉTAPES ===
goToStep(stepNumber: number) {
  if (stepNumber <= this.totalSteps && stepNumber >= 1) {
    this.currentStep = stepNumber;
  }
}

// 🔄 MODIFIEZ nextStep() pour effacer les erreurs si tout est ok
nextStep() {
  if (this.validateCurrentStep()) {
    this.steps[this.currentStep - 1].completed = true;
    
    if (this.currentStep < this.totalSteps) {
      this.currentStep++;
    } else {
      this.saveEmployee();
    }
  }
}

// 🆕 AJOUTEZ une méthode pour reset les erreurs
resetStepErrors() {
  this.stepErrors = {
    step1: { firstname: '', lastname: '', birthDate: '', gender: '' },
    step2: { email: '', phoneNumber: '', address: '' },
    step3: { socialSecurityNumber: '' },
    step4: { department: '', hireDate: '', salary: '' }
  };
}

previousStep() {
  if (this.currentStep > 1) {
    this.currentStep--;
  }
}

resetSteps() {
  this.steps.forEach(step => step.completed = false);
}

// === VALIDATIONS PAR ÉTAPE ===
validateCurrentStep(): boolean {
  switch (this.currentStep) {
    case 1: return this.validatePersonnelStep();
    case 2: return this.validateContactStep();
    case 3: return this.validateDocumentsStep();
    case 4: return this.validateEmploiStep();
    default: return true;
  }
}

validatePersonnelStep(): boolean {
  // Reset errors
  this.stepErrors.step1 = {
    firstname: '',
    lastname: '',
    birthDate: '',
    gender: ''
  };

  let isValid = true;

  if (!this.employee.firstname || !this.employee.firstname.trim()) {
    this.stepErrors.step1.firstname = 'Le prénom est obligatoire';
    isValid = false;
  }

  if (!this.employee.lastname || !this.employee.lastname.trim()) {
    this.stepErrors.step1.lastname = 'Le nom est obligatoire';
    isValid = false;
  }

  if (!this.employee.birthDate) {
    this.stepErrors.step1.birthDate = 'La date de naissance est obligatoire';
    isValid = false;
  }

  if (!this.employee.gender) {
    this.stepErrors.step1.gender = 'Le genre est obligatoire';
    isValid = false;
  }

  return isValid;
}

validateContactStep(): boolean {
  // Reset errors
  this.stepErrors.step2 = {
    email: '',
    phoneNumber: '',
    address: ''
  };

  let isValid = true;

   // ✅ FIX PRINCIPAL : Conversion en string avant validation
  const phoneStr = String(this.employee.phoneNumber || '').trim();
  
  if (!phoneStr) {
    this.stepErrors.step2.phoneNumber = 'Le numéro de téléphone est obligatoire';
    isValid = false;
  } else if (!/^[+]?[\d\s-]{8,15}$/.test(phoneStr)) {
    this.stepErrors.step2.phoneNumber = 'Format de numéro invalide (8-15 chiffres)';
    isValid = false;
  }


   // ✅ FIX : Conversion en string pour address
  const addressStr = String(this.employee.address || '').trim();
  
  if (!addressStr) {
    this.stepErrors.step2.address = 'L\'adresse est obligatoire';
    isValid = false;
  }


  // ✅ Validation email (si fourni)
  if (this.employee.email) {
    const emailStr = String(this.employee.email).trim();
    if (emailStr && !this.emailPattern.test(emailStr)) {
      this.stepErrors.step2.email = 'Format email invalide';
      isValid = false;
    }
  }

  return isValid;
}

validateDocumentsStep(): boolean {
  // if (!this.employee.socialSecurityNumber) {
  //   this.messageService.add({
  //     severity: 'error',
  //     summary: 'Erreur',
  //     detail: 'Le numéro de sécurité sociale est requis',
  //     life: 3000
  //   });
  //   return false;
  // }
  return true;
}

validateEmploiStep(): boolean {
  // Reset errors
  this.stepErrors.step4 = {
    department: '',
    hireDate: '',
    salary: ''
  };

  let isValid = true;

  if (!this.employee.department || !this.employee.department.trim()) {
    this.stepErrors.step4.department = 'Le département est obligatoire';
    isValid = false;
  }

  if (!this.employee.hireDate) {
    this.stepErrors.step4.hireDate = 'La date d\'embauche est obligatoire';
    isValid = false;
  }

  return isValid;
}





  formValide(): boolean {
      return true;
  }
//     onGlobalFilter(table: Table, event: Event) {
//   table.filterGlobal(
//     (event.target as HTMLInputElement).value,
//     'contains'
//   );
// }

// ✅ MÉTHODE DE FILTRAGE GLOBAL CORRIGÉE
  // onGlobalFilter(table: Table, event: Event) {
  //   const inputValue = (event.target as HTMLInputElement).value;
  //   table.filterGlobal(inputValue, 'contains');
  // }
onGlobalFilter(table: Table, event: Event) {
  const inputValue = (event.target as HTMLInputElement).value;
  
  // Filtrage pour la table PrimeNG
  table.filterGlobal(inputValue, 'contains');
  
  // Filtrage pour les cards
  this.applyGlobalFilter(inputValue);
}

  // Applique le filtre sur les cards

applyGlobalFilter(filterValue: string) {
  this.searchValue = filterValue.toLowerCase().trim();
  
  console.log('🔍 Filtrage en cours:', this.searchValue);
  console.log('📊 Total employees:', this.employees.length);

  if (!this.searchValue) {
    // Pas de filtre : afficher tout
this.filteredEmployees = [...this.employees];
    console.log('✅ Aucun filtre - Affichage de tous les employés');
    } else {
    // Appliquer le filtre
     // Appliquer le filtre
    this.filteredEmployees = this.employees.filter(emp => {
      const firstname = (emp.firstname || '').toLowerCase();
      const lastname = (emp.lastname || '').toLowerCase();
      const email = (emp.email || '').toLowerCase();
      const cin = (emp.cin || '').toLowerCase();
      const matricule = (emp.matricule || '').toLowerCase();
      const phoneNumber = String(emp.phoneNumber || '').toLowerCase();
      const department = (emp.department || '').toLowerCase();
      const socialSecurityNumber = (emp.socialSecurityNumber || '').toLowerCase();
      
      const matches = (
        firstname.includes(this.searchValue) ||
        lastname.includes(this.searchValue) ||
        email.includes(this.searchValue) ||
        cin.includes(this.searchValue) ||
        matricule.includes(this.searchValue) ||
        phoneNumber.includes(this.searchValue) ||
        department.includes(this.searchValue) ||
        socialSecurityNumber.includes(this.searchValue)
      );
      
            return matches;

    });
        console.log('✅ Filtrage terminé - Résultats:', this.filteredEmployees.length);

  }
  
  // Mettre à jour le total et réinitialiser la pagination
  this.cardTotal = this.filteredEmployees.length;
  this.cardFirst = 0;

    console.log('📄 Pagination reset - Total:', this.cardTotal);

}


  // saveEmployee() {
  //     this.submitted = true;

  //     if (!this.formValide()) {
  //         return;
  //     }

  //     if (
  //         this.employee.firstname?.trim() &&
  //         this.employee.lastname?.trim() &&
  //         this.employee.email?.trim()
  //     ) {
  //         if (this.employee.id) {
  //             this.employees[this.findIndexById(this.employee.id.toString())] = this.employee;

  //             this.messageService.add({ severity: 'success', summary: 'Successful', detail: 'Employee Updated', life: 3000 });
  //             this.api.updateEmployee(this.employee).subscribe(res => {
  //                 this.employeeDialog = false;
  //             }, error => {
  //                 alert(error.message);
  //             });
  //         } else {
  //             this.employees.push(this.employee);
  //             this.api.addEmployee(this.employee).subscribe(res => {
  //                 this.messageService.add({ severity: 'success', summary: 'Successful', detail: 'Employee Created', life: 3000 });
  //                 this.getAllEmployees();
  //                 this.employeeDialog = false;
  //                 this.resetEmployeeForm();
  //             }, error => {
  //                 alert(error.message);
  //             });
  //         }
  //         this.employees = [...this.employees];
  //     }
  // }

// saveEmployee() {
//   this.submitted = true;

//   if (!this.formValide()) return;

//   if (
//     this.employee.firstname?.trim() &&
//     this.employee.lastname?.trim() &&
//     this.employee.email?.trim()
//   ) {
//     if (this.employee.id) {
//       // 🔄 Cas modification
//       this.api.updateEmployee(this.employee).subscribe({
//         next: (res) => {
//           this.messageService.add({
//             severity: 'success',
//             summary: 'Succès',
//             detail: 'Employé mis à jour',
//             life: 3000
//           });
//           this.uploadPhotoIfNeeded(this.employee.id);
//           this.employeeDialog = false;
//         },
//         error: (error) => {
//           alert(error.message);
//         }
//       });
//     } else {
//       // 🆕 Cas création
//       const employeeToSend = { ...this.employee };
//       delete employeeToSend.photo; // ⚠️ supprime le champ qui casse le POST

//       this.api.addEmployee(employeeToSend).subscribe({
//         next: (createdEmployee) => {
//           this.messageService.add({
//             severity: 'success',
//             summary: 'Succès',
//             detail: 'Employé créé',
//             life: 3000
//           });

//           this.uploadPhotoIfNeeded(createdEmployee.id);
//           this.getAllEmployees();
//           this.employeeDialog = false;
//           this.resetEmployeeForm();
//         },
//         error: (err) => {
//           console.error("❌ Erreur création:", err);
//           alert("Erreur lors de la création : " + err.message);
//         }
//       });
//     }
//   }
// }

saveEmployee() {
this.submitted = true;
if (!this.formValide()) return;

if (
  this.employee.firstname?.trim() &&
  this.employee.lastname?.trim() 
) {
  if (this.employee.id) {
    // 🔁 Modification
    const employeeToUpdate = { ...this.employee };
    delete employeeToUpdate.photo; // 🛑 Supprime le champ base64 avant PUT

    this.api.updateEmployee(employeeToUpdate).subscribe({
      next: () => {
        this.messageService.add({
          severity: 'success',
          summary: 'Succès',
          detail: 'Employé mis à jour',
          life: 3000
        });

        this.uploadPhotoIfNeeded(this.employee.id);
        
        // Create salary increase records if list is not empty
        if (this.salaryIncreasesList.length > 0) {
          this.createSalaryIncrease();
        } else {
          this.employeeDialog = false;
          this.getSt();
        }
      },
      error: (error) => {
        console.error('❌ Erreur update :', error);
        this.messageService.add({
          severity: 'error',
          summary: 'Erreur',
          detail: 'Échec de la mise à jour',
          life: 3000
        });
      }
    });

  } else {
    // 🆕 Création
    const employeeToSend = { ...this.employee };
    delete employeeToSend.photo;  
      //console.log(this.soustraitantId)
    this.api.addEmployeeForSousTraitant(this.st.id, employeeToSend).subscribe({
      next: (createdEmployee) => {
        this.messageService.add({
          severity: 'success',
          summary: 'Succès',
          detail: 'Employé créé',
          life: 3000
        });

        this.uploadPhotoIfNeeded(createdEmployee.id);
        this.getSt();
        this.employeeDialog = false;
        this.resetEmployeeForm();
      },
      error: (err) => {
        console.error("❌ Erreur création:", err);
        this.messageService.add({
          severity: 'error',
          summary: 'Erreur',
          detail: 'Impossible de créer l’employé'
        });
      }
    });
  }
  }
}

addSalaryIncreaseToList() {
  if (!this.salaryIncreaseDate && !this.salaryIncreaseAmount && !this.salaryIncreaseRequestedBy) {
    this.messageService.add({
      severity: 'warn',
      summary: 'Attention',
      detail: 'Veuillez remplir au moins un champ',
      life: 3000
    });
    return;
  }

  this.salaryIncreasesList.push({
    date: this.salaryIncreaseDate ? new Date(this.salaryIncreaseDate) : undefined,
    amount: this.salaryIncreaseAmount,
    requestedBy: this.salaryIncreaseRequestedBy
  });

  // Reset fields after adding to list
  this.salaryIncreaseDate = undefined;
  this.salaryIncreaseAmount = undefined;
  this.salaryIncreaseRequestedBy = undefined;

  this.messageService.add({
    severity: 'success',
    summary: 'Succès',
    detail: 'Augmentation ajoutée à la liste',
    life: 2000
  });
}

removeSalaryIncreaseFromList(index: number) {
  this.salaryIncreasesList.splice(index, 1);
  this.messageService.add({
    severity: 'info',
    summary: 'Information',
    detail: 'Augmentation supprimée de la liste',
    life: 2000
  });
}

loadSalaryIncreases(employeeId: number) {
  this.loadingSalaryIncreases = true;
  this.api.getSalaryIncreasesByEmployee(employeeId).subscribe({
    next: (increases) => {
      this.existingSalaryIncreases = increases || [];
      this.loadingSalaryIncreases = false;
    },
    error: (error) => {
      console.error('❌ Erreur chargement augmentations de salaire :', error);
      this.existingSalaryIncreases = [];
      this.loadingSalaryIncreases = false;
    }
  });
}

formatDateForDisplay(date?: Date): string {
  if (!date) return '-';
  const d = new Date(date);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

formatDateStringForDisplay(dateString?: string): string {
  if (!dateString) return '-';
  const d = new Date(dateString);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

deleteExistingSalaryIncrease(id: number) {
  this.api.deleteSalaryIncrease(id).subscribe({
    next: () => {
      this.messageService.add({
        severity: 'success',
        summary: 'Succès',
        detail: 'Augmentation de salaire supprimée',
        life: 3000
      });
      // Reload salary increases
      if (this.employee.id) {
        this.loadSalaryIncreases(this.employee.id);
      }
    },
    error: (error) => {
      console.error('❌ Erreur suppression augmentation de salaire :', error);
      this.messageService.add({
        severity: 'error',
        summary: 'Erreur',
        detail: 'Échec de la suppression de l\'augmentation de salaire',
        life: 3000
      });
    }
  });
}

createSalaryIncrease() {
  if (!this.employee.id || this.salaryIncreasesList.length === 0) {
    this.employeeDialog = false;
    this.getSt();
    return;
  }

  // Create all salary increases from the list
  let completedCount = 0;
  let errorCount = 0;
  const totalCount = this.salaryIncreasesList.length;

  this.salaryIncreasesList.forEach((increase, index) => {
    // Format date to string (YYYY-MM-DD format)
    let formattedDate: string | undefined;
    if (increase.date) {
      const date = new Date(increase.date);
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      formattedDate = `${year}-${month}-${day}`;
    }

    const salaryIncrease: SalaryIncreaseHistory = {
      employeeId: this.employee.id,
      increaseDate: formattedDate,
      increaseAmount: increase.amount,
      requestedBy: increase.requestedBy
    };

    this.api.addSalaryIncrease(this.employee.id, salaryIncrease).subscribe({
      next: () => {
        completedCount++;
        if (completedCount + errorCount === totalCount) {
          if (errorCount === 0) {
            this.messageService.add({
              severity: 'success',
              summary: 'Succès',
              detail: `${totalCount} augmentation(s) de salaire enregistrée(s)`,
              life: 3000
            });
          } else {
            this.messageService.add({
              severity: 'warn',
              summary: 'Attention',
              detail: `${completedCount} augmentation(s) enregistrée(s), ${errorCount} échec(s)`,
              life: 3000
            });
          }
          
          // Reset salary increase fields and list
          this.salaryIncreaseDate = undefined;
          this.salaryIncreaseAmount = undefined;
          this.salaryIncreaseRequestedBy = undefined;
          this.salaryIncreasesList = [];
          
          // Reload salary increases to show the newly created ones
          if (this.employee.id) {
            this.loadSalaryIncreases(this.employee.id);
          }
          
          this.employeeDialog = false;
          this.getSt();
        }
      },
      error: (error) => {
        console.error('❌ Erreur création augmentation de salaire :', error);
        errorCount++;
        if (completedCount + errorCount === totalCount) {
          if (errorCount === totalCount) {
            this.messageService.add({
              severity: 'error',
              summary: 'Erreur',
              detail: 'Échec de l\'enregistrement des augmentations de salaire',
              life: 3000
            });
          } else {
            this.messageService.add({
              severity: 'warn',
              summary: 'Attention',
              detail: `${completedCount} augmentation(s) enregistrée(s), ${errorCount} échec(s)`,
              life: 3000
            });
          }
          // Still close dialog and refresh even if some salary increases fail
          // Reload salary increases to show the newly created ones
          if (this.employee.id) {
            this.loadSalaryIncreases(this.employee.id);
          }
          this.employeeDialog = false;
          this.getSt();
        }
      }
    });
  });
}

uploadPhotoIfNeeded(employeeId: number) {
if (!this.selectedPhotoFile) return;

console.log("📸 Upload photo pour ID:", employeeId);

this.api.uploadEmployeePhoto(employeeId, this.selectedPhotoFile).subscribe({
  next: () => {
    this.messageService.add({
      severity: 'success',
      summary: 'Photo enregistrée',
      detail: 'La photo a été téléversée avec succès',
    });
    this.selectedPhotoFile = null;
  },
  error: (err) => {
    console.error('❌ Erreur lors de l’upload de la photo :', err);
    this.messageService.add({
      severity: 'error',
      summary: 'Échec de l’upload',
      detail: 'Impossible de téléverser la photo.',
    });
  }
});
}



  getAllEmployees(stId : number) {
      this.api.getEmployeesBySousTraitant(stId).subscribe(
          (res) => {
              // Convert each employee's birthDate and hireDate fields to Date objects
              this.employees = res.map(employee => {
                  if (employee.birthDate) {
                      employee.birthDate = new Date(employee.birthDate); // Convert ISO string to Date
                  }
                  if (employee.hireDate) {
                      employee.hireDate = new Date(employee.hireDate); // Convert ISO string to Date
                  }
                  if (employee.dateSuspension) {
                    employee.dateSuspension = new Date(employee.dateSuspension); // Convert ISO string to Date
                }
                  return employee;
              });

                   // ✅ AJOUTEZ CETTE LIGNE ICI
      // this.cardTotal = this.employees.length;
            // ✅ AJOUTEZ CES 3 LIGNES :
      this.filteredEmployees = [...this.employees];
      this.cardTotal = this.filteredEmployees.length;
      this.searchValue = ''; // Reset du filtre


              this.loading = false;
              this.suspended = false ; 
          },
          (err) => {
              // console.error('Error fetching employees:', err);
              this.loading = false;
          }
      );
  }
  suspended : boolean = false ; 

  fichePresence(soustraitantId : any ){
    window.open(this.router.serializeUrl(
      this.router.createUrlTree(['/pages/attendance-presence', this.soustraitantId])
    ), '_blank');
    
  }

  getAvatarColor(employee: any): string {
    const colors = ['avatar-blue', 'avatar-green', 'avatar-orange', 'avatar-purple', 'avatar-pink'];
    if (!employee?.firstname) return colors[0];
    const index = employee.firstname.charCodeAt(0) % colors.length;
    return colors[index];
  }
  
  getAllSuspendedEmployees() {
    this.api.getSuspendedEmployeesBySousTraitant(this.soustraitantId).subscribe(
        (res) => {
            // Convert each employee's birthDate and hireDate fields to Date objects
            this.employees = res.map(employee => {
                if (employee.birthDate) {
                    employee.birthDate = new Date(employee.birthDate); // Convert ISO string to Date
                }
                if (employee.hireDate) {
                    employee.hireDate = new Date(employee.hireDate); // Convert ISO string to Date
                }
                if (employee.dateSuspension) {
                  employee.dateSuspension = new Date(employee.dateSuspension); // Convert ISO string to Date
              }
                return employee;



                    // ✅ AJOUTEZ CETTE LIGNE ICI AUSSI
      // this.cardTotal = this.employees.length;
         this.filteredEmployees = [...this.employees];
      this.cardTotal = this.filteredEmployees.length;
      this.searchValue = ''; // Reset du filtre


            });
            this.loading = false;
            this.suspended = true ; 
        },
        (err) => {
            // console.error('Error fetching employees:', err);
            this.loading = false;
        }
    );
}
  findIndexById(id: string): number {
      let index = -1;
      for (let i = 0; i < this.employees.length; i++) {
          if (this.employees[i].id.toString() === id) {
              index = i;
              break;
          }
      }

      return index;
  }
  detailsEmployee(id: any) {
      this.router.navigateByUrl("/pages/employee/" + id)
  }
  resetEmployeeForm() {
      this.employee = {
          id: 0,
          firstname: '',
          lastname: '',
          birthDate: new Date,
          gender: '',
          email: '',
          phoneNumber: '',
          address: '',
          hireDate: new Date,
          jobTitle: '',
          department: '',
          employmentType: '',
          salary: 0,
          socialSecurityNumber: '',
          matricule: '',
          cin: '',
          photo: '',
          contractEndDate: new Date
      };
      // Reset salary increase fields
      this.salaryIncreaseDate = undefined;
      this.salaryIncreaseAmount = undefined;
      this.salaryIncreaseRequestedBy = undefined;
      this.salaryIncreasesList = [];
  }

  onFileSelected(event: any): void {
      const file = event.target.files?.[0];
      if (file) {
          this.selectedPhotoFile = file;
          this.previewImage(file);
          this.uploadPhotoAfterCreation(this.employee.id)
      }
  }

  onFileDrop(event: DragEvent): void {
      event.preventDefault();
      const file = event.dataTransfer?.files?.[0];
      if (file) {
          this.selectedPhotoFile = file;
          this.previewImage(file);
      }
  }

  previewImage(file: File): void {
      const reader = new FileReader();
      reader.onload = () => {
          this.employee.photo = reader.result as string; // Pour affichage seulement
      };
      reader.readAsDataURL(file);
  }

  onDragOver(event: DragEvent): void {
      event.preventDefault();
  }

  onDragLeave(event: DragEvent): void {
      event.preventDefault();
      this.uploadPhotoAfterCreation(this.employee.id)
  }

  readAndPreview(file: File | undefined): void {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
          this.employee.photo = reader.result as string;
      };
      reader.readAsDataURL(file);
  }

  removePhoto(): void {
      this.employee.photo = '';
      this.selectedPhotoFile = null;
  }


  uploadPhotoAfterCreation(employeeId: number) {
    if (!this.selectedPhotoFile) return;
  
    console.log("📸 Upload photo pour ID:", employeeId);
    this.loading = true ; 
    this.api.uploadEmployeePhoto(employeeId, this.selectedPhotoFile).subscribe({
      next: () => {
        this.messageService.add({
          severity: 'success',
          summary: 'Photo enregistrée',
          detail: 'La photo a été téléversée avec succès',
        });
        this.loading = false ; 
        this.selectedPhotoFile = null;
      },
      error: (err) => {
        console.error('❌ Erreur lors de l’upload de la photo :', err);
        this.messageService.add({
          severity: 'error',
          summary: 'Échec de l’upload',
          detail: 'Impossible de téléverser la photo.',
        });
        this.loading = false ; 
      }
    });
  }

  // ✅ AJOUTEZ CETTE NOUVELLE MÉTHODE
onCardPageChange(event: any) {
  this.cardFirst = event.first;
  this.cardRows = event.rows;
}

  // TrackBy functions for performance optimization
  trackByEmployeeId(index: number, item: Employee): number {
    return item.id;
  }

  trackByIndex(index: number): number {
    return index;
  }
  
}
