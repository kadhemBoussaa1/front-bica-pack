import { Component, OnInit, OnDestroy } from '@angular/core';
import { MessageService } from 'primeng/api';
import { DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { Table } from 'primeng/table';
import { Fournisseur } from 'src/app/models/fournisseur';
import { ApiService } from 'src/app/services/api.service';
import { CompteComptable, CompteComptableService } from 'src/app/services/compte-comptable.service';
import { AutoCompleteCompleteEvent } from 'primeng/autocomplete';
import { TypeFournisseur } from 'src/app/models/type-fournisseur';
import { TranslateService } from '@ngx-translate/core';

@Component({
    selector: 'app-fournisseurs',
    templateUrl: './fournisseurs.component.html',
    styleUrls: ['./fournisseurs.component.scss', '../style-tab.scss'],
    providers: [MessageService, DatePipe],
})
export class FournisseursComponent implements OnInit, OnDestroy {
    // ========== Propriétés principales ==========
    fournisseur: Fournisseur = new Fournisseur();
    fournisseurs: Fournisseur[] = [];
    allFournisseurs: Fournisseur[] = []; // Sauvegarde complète pour le filtrage
    selectedFournisseurs: Fournisseur[] = [];
    
    // ========== États des dialogues ==========
    fournisseurDialogCreate: boolean = false;
    fournisseurDialogUpdate: boolean = false;
    deleteFournisseurDialog: boolean = false;
    deleteFournisseursDialog: boolean = false;
    compteCreditDialog: boolean = false;
    compteDebitDialog: boolean = false;
    
    // ========== États et validation ==========
    submitted: boolean = false;
    loading: boolean = true;
    isDesktop: boolean = true;
    
    // ========== Comptes comptables ==========
    comptesDebit: CompteComptable[] = [];
    comptesCredit: CompteComptable[] = [];
    filteredCompteCredit: CompteComptable[] = [];
    filteredCompteDebit: CompteComptable[] = [];
    compteCredit: CompteComptable;
    compteDebit: CompteComptable;
    
    // ========== Configuration du tableau ==========
    cols: any[] = [];
    rowsPerPageOptions = [5, 10, 20];
    
    // ========== Options et filtres Type Fournisseur ==========
    typeFournisseurOptions: { label: string; value: TypeFournisseur }[] = [];
    typeFournisseurFilterOptions: { label: string; value: TypeFournisseur | 'ALL' }[] = [];
    selectedTypeFournisseur: { label: string; value: TypeFournisseur | 'ALL' } | null = null;
    TypeFournisseur = TypeFournisseur;

    constructor(
        private messageService: MessageService,
        private api: ApiService,
        private datePipe: DatePipe,
        private compteService: CompteComptableService,
        private router: Router,
        private translate: TranslateService
    ) {}

    // ========== Lifecycle Hooks ==========
    ngOnInit(): void {
        this.initializeComponent();
        this.loadFournisseurs();
        this.loadComptes();
        this.initTypeFournisseurOptions();
        this.initTypeFournisseurFilterOptions();
        this.setupTableColumns();
        this.checkScreenSize();
        window.addEventListener('resize', this.checkScreenSize.bind(this));
    }

    ngOnDestroy(): void {
        window.removeEventListener('resize', this.checkScreenSize.bind(this));
    }

    // ========== Initialisation ==========
    private initializeComponent(): void {
        this.resetFournisseur();
    }

    private setupTableColumns(): void {
        this.cols = [
            { field: 'id', header: 'ID' },
            { field: 'nom', header: 'Nom Fournisseur' },
            { field: 'matFiscale', header: 'Matricule Fiscale' },
            { field: 'typeFournisseur', header: 'Type Fournisseur' }
        ];
    }

    initTypeFournisseurOptions(): void {
        this.typeFournisseurOptions = [
            { label: 'Encre', value: TypeFournisseur.ENCRE },
            { label: 'Papier Kraft', value: TypeFournisseur.PAPIER_KRAFT },
            { label: 'Colle', value: TypeFournisseur.COLLE },
            { label: 'Autre', value: TypeFournisseur.AUTRE }
        ];
    }

    initTypeFournisseurFilterOptions(): void {
        this.typeFournisseurFilterOptions = [
            { label: 'Tous les types', value: 'ALL' },
            { label: 'Encre', value: TypeFournisseur.ENCRE },
            { label: 'Papier Kraft', value: TypeFournisseur.PAPIER_KRAFT },
            { label: 'Colle', value: TypeFournisseur.COLLE },
            { label: 'Autre', value: TypeFournisseur.AUTRE }
        ];
    }

    // ========== Chargement des données ==========
    private loadFournisseurs(): void {
        this.loading = true;
        this.api.getAllFournisseurs().subscribe(
            (res) => {
                this.allFournisseurs = res.sort((a, b) => b.id - a.id);
                this.fournisseurs = [...this.allFournisseurs];
                this.loading = false;
            },
            (error) => {
                this.loading = false;
                this.showError('Erreur lors du chargement des fournisseurs');
                console.error('Erreur chargement fournisseurs:', error);
            }
        );
    }

    getAllFournisseurs(): void {
        this.api.getAllFournisseurs().subscribe(
            (res) => {
                this.allFournisseurs = res.sort((a, b) => b.id - a.id);
                this.applyCurrentFilter();
            },
            (error) => {
                this.showError('Erreur lors du rafraîchissement des fournisseurs');
                console.error('Erreur rafraîchissement fournisseurs:', error);
            }
        );
    }

    private loadComptes(): void {
        this.getComptesCredit();
        this.getComptesDebit();
    }

    getComptesCredit(): void {
        this.compteService.getAllCredit().subscribe(
            (res) => {
                this.comptesCredit = res;
            },
            (error) => {
                console.error('Erreur chargement comptes crédit:', error);
            }
        );
    }

    getComptesDebit(): void {
        this.compteService.getAllDebit().subscribe(
            (res) => {
                this.comptesDebit = res;
            },
            (error) => {
                console.error('Erreur chargement comptes débit:', error);
            }
        );
    }

    // ========== Filtrage ==========
    onTypeFournisseurFilterChange(event: any): void {
        const selectedValue = event.value?.value;
        
        if (!selectedValue || selectedValue === 'ALL') {
            this.fournisseurs = [...this.allFournisseurs];
        } else {
            this.fournisseurs = this.allFournisseurs.filter(
                f => f.typeFournisseur === selectedValue
            );
        }
    }

    private applyCurrentFilter(): void {
        if (this.selectedTypeFournisseur && this.selectedTypeFournisseur.value !== 'ALL') {
            this.fournisseurs = this.allFournisseurs.filter(
                f => f.typeFournisseur === this.selectedTypeFournisseur.value
            );
        } else {
            this.fournisseurs = [...this.allFournisseurs];
        }
    }

    resetFilter(): void {
        this.selectedTypeFournisseur = null;
        this.fournisseurs = [...this.allFournisseurs];
    }

    onGlobalFilter(table: Table, event: Event): void {
        table.filterGlobal(
            (event.target as HTMLInputElement).value,
            'contains'
        );
    }

    // ========== Gestion des dialogues ==========
    openNew(): void {
        this.resetFournisseur();
        this.submitted = false;
        this.fournisseurDialogCreate = true;
    }

    editFournisseur(fournisseur: Fournisseur): void {
        this.fournisseur = { ...fournisseur };
        this.fournisseurDialogUpdate = true;
    }

    deleteFournisseur(fournisseur: Fournisseur): void {
        this.fournisseur = { ...fournisseur };
        this.deleteFournisseurDialog = true;
    }

    deleteSelectedFournisseurs(): void {
        this.deleteFournisseursDialog = true;
    }

    hideDialog(): void {
        this.fournisseurDialogCreate = false;
        this.fournisseurDialogUpdate = false;
        this.submitted = false;
    }

    // ========== Opérations CRUD Fournisseur ==========
    saveFournisseur(): void {
        this.submitted = true;

        if (!this.fournisseur.nom?.trim()) {
            this.showError('Le nom du fournisseur est obligatoire');
            return;
        }

        if (this.fournisseur.id) {
            this.updateFournisseur();
        } else {
            this.createFournisseur();
        }
    }

    private createFournisseur(): void {
        this.api.addFournisseur(this.fournisseur).subscribe(
            (res) => {
                this.showSuccess('Fournisseur créé avec succès');
                this.getAllFournisseurs();
                this.fournisseurDialogCreate = false;
                this.resetFournisseur();
            },
            (error) => {
                this.showError('Erreur lors de la création du fournisseur');
                console.error('Erreur création:', error);
            }
        );
    }

    private updateFournisseur(): void {
        this.api.updateFournisseur(this.fournisseur).subscribe(
            (res) => {
                this.showSuccess('Fournisseur mis à jour avec succès');
                this.getAllFournisseurs();
                this.fournisseurDialogUpdate = false;
                this.resetFournisseur();
            },
            (error) => {
                this.showError('Erreur lors de la mise à jour du fournisseur');
                console.error('Erreur mise à jour:', error);
            }
        );
    }

    confirmDelete(): void {
        this.deleteFournisseurDialog = false;
        this.api.deleteFournisseur(this.fournisseur).subscribe(
            (res) => {
                this.fournisseurs = this.fournisseurs.filter(
                    (val) => val.id !== this.fournisseur.id
                );
                this.allFournisseurs = this.allFournisseurs.filter(
                    (val) => val.id !== this.fournisseur.id
                );
                this.showSuccess('Fournisseur supprimé avec succès');
                this.resetFournisseur();
            },
            (error) => {
                this.showError('Erreur lors de la suppression du fournisseur');
                console.error('Erreur suppression:', error);
            }
        );
    }

    confirmDeleteSelected(): void {
        this.deleteFournisseursDialog = false;
        
        const deletePromises = this.selectedFournisseurs.map(fournisseur =>
            this.api.deleteFournisseur(fournisseur).toPromise()
        );

        Promise.all(deletePromises).then(
            () => {
                this.fournisseurs = this.fournisseurs.filter(
                    (val) => !this.selectedFournisseurs.includes(val)
                );
                this.allFournisseurs = this.allFournisseurs.filter(
                    (val) => !this.selectedFournisseurs.includes(val)
                );
                this.showSuccess('Fournisseurs supprimés avec succès');
                this.selectedFournisseurs = [];
            },
            (error) => {
                this.showError('Erreur lors de la suppression des fournisseurs');
                console.error('Erreur suppression multiple:', error);
            }
        );
    }

    // ========== Gestion des Comptes Comptables ==========
    filterComptesCredit(event: AutoCompleteCompleteEvent): void {
        const query = event.query.toLowerCase();
        this.filteredCompteCredit = this.comptesCredit.filter(f =>
            f.numeroCompte.toLowerCase().startsWith(query)
        );
    }

    filterComptesDebit(event: AutoCompleteCompleteEvent): void {
        const query = event.query.toLowerCase();
        this.filteredCompteDebit = this.comptesDebit.filter(f =>
            f.numeroCompte.toLowerCase().startsWith(query)
        );
    }

    openNewCompteCredit(): void {
        this.compteCredit = {
            id: 0,
            intitule: this.fournisseur.nom?.toUpperCase() || '',
            numeroCompte: ''
        };
        this.compteCreditDialog = true;
    }

    openNewCompteDebit(): void {
        this.compteDebit = {
            id: 0,
            intitule: this.fournisseur.nom?.toUpperCase() || '',
            numeroCompte: ''
        };
        this.compteDebitDialog = true;
    }

    saveCompteCredit(): void {
        if (!this.compteCredit.numeroCompte?.trim()) {
            this.showError('Le numéro de compte est obligatoire');
            return;
        }

        this.compteService.createCompteCredit(this.compteCredit).subscribe(
            (res) => {
                this.fournisseur.compteCredit = res;
                this.showSuccess('Compte Crédit créé avec succès');
                this.compteCreditDialog = false;
                this.getComptesCredit();
            },
            (error) => {
                this.showError('Erreur lors de la création du Compte Crédit');
                console.error('Erreur création compte crédit:', error);
            }
        );
    }

    saveCompteDebit(): void {
        if (!this.compteDebit.numeroCompte?.trim()) {
            this.showError('Le numéro de compte est obligatoire');
            return;
        }

        this.compteService.createCompteDebit(this.compteDebit).subscribe(
            (res) => {
                this.fournisseur.compteDebit = res;
                this.showSuccess('Compte Débit créé avec succès');
                this.compteDebitDialog = false;
                this.getComptesDebit();
            },
            (error) => {
                this.showError('Erreur lors de la création du Compte Débit');
                console.error('Erreur création compte débit:', error);
            }
        );
    }

    hideDialogCompteCredit(): void {
        this.compteCreditDialog = false;
    }

    hideDialogCompteDebit(): void {
        this.compteDebitDialog = false;
    }

    // ========== Utilitaires ==========
    resetFournisseur(): void {
        this.fournisseur = {
            id: 0,
            nom: '',
            matFiscale: '',
            typeFournisseur: undefined,
            famille: '',
        };
    }

    findIndexById(id: string): number {
        return this.fournisseurs.findIndex(f => f.id.toString() === id);
    }

    hasEmptyFields(fournisseur: any): boolean {
        const fieldsToCheck = ['nom', 'matFiscale'];
        return fieldsToCheck.some(
            field => !fournisseur[field] || fournisseur[field].trim() === ''
        );
    }

    formValide(): boolean {
        return !!this.fournisseur.nom?.trim() && !!this.fournisseur.matFiscale?.trim();
    }

    checkScreenSize(): void {
        this.isDesktop = window.innerWidth >= 768;
    }

    // ========== Helpers pour l'affichage ==========
    getTypeFournisseurLabel(type: TypeFournisseur | undefined): string {
        if (!type) return '';
        const option = this.typeFournisseurOptions.find(opt => opt.value === type);
        return option ? option.label : type;
    }

getTypeFournisseurClass(type: TypeFournisseur | undefined): string {
    if (!type) return '';
    
    switch (type) {
        case TypeFournisseur.ENCRE:
            return 'type-encre';
        case TypeFournisseur.PAPIER_KRAFT:
            return 'type-papier-kraft';
        case TypeFournisseur.COLLE:
            return 'type-colle';
        case TypeFournisseur.AUTRE:
            return 'type-autre';
        default:
            return '';
    }
}

    
    // getTypeFournisseurSeverity(type: TypeFournisseur | undefined): string {
    //     if (!type) return 'info';
        
    //     switch (type) {
    //         case TypeFournisseur.ENCRE:
    //             return 'danger';
    //         case TypeFournisseur.PAPIER_KRAFT:
    //             return 'success';
    //         case TypeFournisseur.COLLE:
    //             return 'warning';
    //         case TypeFournisseur.AUTRE:
    //             return 'info';
    //         default:
    //             return 'info';
    //     }
    // }

    getSeverity(status: string): string {
        switch (status) {
            case 'NEW':
                return 'success';
            case 'EXT':
                return 'warning';
            default:
                return 'success';
        }
    }

    // ========== Messages utilisateur ==========
    private showSuccess(detail: string): void {
        this.messageService.add({
            severity: 'success',
            summary: 'Succès',
            detail: detail,
            life: 3000,
        });
    }

    private showError(detail: string): void {
        this.messageService.add({
            severity: 'error',
            summary: 'Erreur',
            detail: detail,
            life: 3000,
        });
    }

    private showWarning(detail: string): void {
        this.messageService.add({
            severity: 'warn',
            summary: 'Attention',
            detail: detail,
            life: 3000,
        });
    }

    private showInfo(detail: string): void {
        this.messageService.add({
            severity: 'info',
            summary: 'Information',
            detail: detail,
            life: 3000,
        });
    }


}