import { Component, Input, OnInit } from '@angular/core';
import { ConfirmationService, MessageService } from 'primeng/api';
import { CommandeService } from 'src/app/services/commande.service';

@Component({
  selector: 'app-production-card',
  templateUrl: './production-card.component.html',
  styleUrls: ['./production-card.component.scss'],
  providers: [MessageService, ConfirmationService]
})
export class ProductionCardComponent implements OnInit {
  @Input() commandeId!: number;
  @Input() cible: number = 0;
  @Input() nombreDeColis: number = 0;
  @Input() prixColis: number = 0;

  productions: any[] = [];
  productionsFiltrees: any[] = [];
  totalProduit: number = 0;
  totalProduitToday: number = 0;
  nombreColisProduit: number = 0;
  avancement: number = 0;
  restant: number = 0;

  dateDebut: string = '';
  dateFin: string = '';
  currentFilter: string = '';
  nouvelleQuantite: number | null = null;

  constructor(
    private commandeService: CommandeService,
    private toast: MessageService,
    private confirmationService: ConfirmationService
  ) {}

  ngOnInit(): void {
    this.loadProductions();
  }

  // =================== CHARGEMENT DES PRODUCTIONS ===================
  loadProductions(): void {
    if (!this.commandeId) return;

    this.commandeService.getProductions(this.commandeId).subscribe({
      next: (data) => {
        this.productions = data.map(p => ({
          ...p,
          isEditing: false,
          originalData: { ...p }
        }));
        this.appliquerFiltres();
        this.calculateStats();
      },
      error: (err) => {
        console.error('Erreur chargement productions', err);
        this.productions = [];
        this.calculateStats();
      }
    });
  }

  // =================== CALCUL DES STATISTIQUES ===================
  calculateStats(): void {
    this.totalProduit = this.productions.reduce((sum, p) => sum + (p.quantite || 0), 0);

    const today = new Date().toISOString().split('T')[0];
    this.totalProduitToday = this.productions
      .filter(p => {
        const prodDate = new Date(p.dateProduction).toISOString().split('T')[0];
        return prodDate === today;
      })
      .reduce((sum, p) => sum + (p.quantite || 0), 0);

    this.nombreColisProduit = this.nombreDeColis;
    this.restant = this.cible - this.totalProduit;
    this.avancement = this.cible > 0 
      ? Math.min(Math.round((this.totalProduit / this.cible) * 100), 100)
      : 0;
  }

  // =================== AJOUTER UNE PRODUCTION ===================
  ajouterProduction(): void {
    if (!this.commandeId) return;

    if (!this.nouvelleQuantite || this.nouvelleQuantite <= 0) {
      this.toast.add({ 
        severity: 'warn', 
        summary: 'Attention', 
        detail: 'Veuillez entrer une quantité valide' 
      });
      return;
    }

    const nouvelleDate = this.dateFin || new Date().toISOString().split('T')[0];

    const production = {
      commandeId: this.commandeId,
      quantite: this.nouvelleQuantite,
      dateProduction: nouvelleDate
    };

    this.commandeService.ajouterProduction(this.commandeId, production).subscribe({
      next: () => {
        this.toast.add({ 
          severity: 'success', 
          summary: 'Succès', 
          detail: 'Production ajoutée' 
        });
        this.loadProductions();
        this.nouvelleQuantite = null;
      },
      error: (err) => {
        console.error('Erreur ajout production', err);
        this.toast.add({ 
          severity: 'error', 
          summary: 'Erreur', 
          detail: 'Impossible d\'ajouter la production' 
        });
      }
    });
  }

  // =================== ÉDITION ===================
  toggleEditMode(prod: any): void {
    prod.isEditing = true;
    prod.originalData = { 
      quantite: prod.quantite, 
      dateProduction: prod.dateProduction 
    };
  }

  annulerEdition(prod: any): void {
    prod.quantite = prod.originalData.quantite;
    prod.dateProduction = prod.originalData.dateProduction;
    prod.isEditing = false;
  }

  sauvegarderProduction(prod: any): void {
    if (!prod.quantite || prod.quantite <= 0) {
      this.toast.add({ 
        severity: 'warn', 
        summary: 'Attention', 
        detail: 'Quantité invalide' 
      });
      return;
    }

    this.commandeService.updateProduction(this.commandeId, prod.id, prod).subscribe({
      next: () => {
        prod.isEditing = false;
        this.calculateStats();
        this.toast.add({ 
          severity: 'success', 
          summary: 'Succès', 
          detail: 'Production mise à jour' 
        });
      },
      error: (err) => {
        console.error('Erreur modification', err);
        this.toast.add({ 
          severity: 'error', 
          summary: 'Erreur', 
          detail: 'Impossible de modifier' 
        });
      }
    });
  }

  // =================== SUPPRESSION ===================
  confirmerSuppression(prod: any): void {
    this.confirmationService.confirm({
      message: 'Voulez-vous vraiment supprimer cette production ?',
      header: 'Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.supprimerProduction(prod);
      }
    });
  }

  supprimerProduction(prod: any): void {
    this.commandeService.deleteProduction(this.commandeId, prod.id).subscribe({
      next: () => {
        this.productions = this.productions.filter(p => p.id !== prod.id);
        this.appliquerFiltres();
        this.calculateStats();
        this.toast.add({ 
          severity: 'success', 
          summary: 'Succès', 
          detail: 'Production supprimée' 
        });
      },
      error: (err) => {
        console.error('Erreur suppression', err);
        this.toast.add({ 
          severity: 'error', 
          summary: 'Erreur', 
          detail: 'Impossible de supprimer' 
        });
      }
    });
  }

  // =================== COPIER ===================
  copierProduction(prod: any): void {
    this.nouvelleQuantite = prod.quantite;
    this.toast.add({ 
      severity: 'info', 
      summary: 'Info', 
      detail: 'Quantité copiée dans le formulaire' 
    });
  }

  // =================== FILTRES ===================
  appliquerFiltres(): void {
    let filtered = [...this.productions];

    if (this.dateDebut) {
      filtered = filtered.filter(p => {
        const prodDate = new Date(p.dateProduction);
        const debut = new Date(this.dateDebut);
        return prodDate >= debut;
      });
    }

    if (this.dateFin) {
      filtered = filtered.filter(p => {
        const prodDate = new Date(p.dateProduction);
        const fin = new Date(this.dateFin);
        fin.setHours(23, 59, 59);
        return prodDate <= fin;
      });
    }

    this.productionsFiltrees = filtered;
  }

  setQuickFilter(filter: string): void {
    this.currentFilter = filter;
    const today = new Date();
    this.dateFin = today.toISOString().split('T')[0];

    switch(filter) {
      case '7j':
        const date7 = new Date(today);
        date7.setDate(date7.getDate() - 7);
        this.dateDebut = date7.toISOString().split('T')[0];
        break;
      case '30j':
        const date30 = new Date(today);
        date30.setDate(date30.getDate() - 30);
        this.dateDebut = date30.toISOString().split('T')[0];
        break;
      case '90j':
        const date90 = new Date(today);
        date90.setDate(date90.getDate() - 90);
        this.dateDebut = date90.toISOString().split('T')[0];
        break;
      case 'ytd':
        this.dateDebut = new Date(today.getFullYear(), 0, 1).toISOString().split('T')[0];
        break;
    }

    this.appliquerFiltres();
  }

  reinitialiserFiltres(): void {
    this.dateDebut = '';
    this.dateFin = '';
    this.currentFilter = '';
    this.appliquerFiltres();
  }

  formatQtyNoGroup(value: number | null | undefined): string {
    const v = value ?? 0;
    return v.toLocaleString('en-US', { 
      useGrouping: false, 
      minimumFractionDigits: 0, 
      maximumFractionDigits: 0 
    });
  }

  // TrackBy functions for performance optimization
  trackByProductionId(index: number, item: any): number | undefined {
    return item.id;
  }
}