import { Component, OnInit } from '@angular/core';
import { MessageService, ConfirmationService } from 'primeng/api';
import { BonDeCommandeGlueService } from '../../services/bon-de-commande-glue.service';
import { BonDeCommandeGlueDTO, LigneBonDeCommandeGlueDTO } from '../../models/bon-de-commande-glue';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { NavigationEnd, Router } from '@angular/router';
import { Fournisseur } from 'src/app/models/fournisseur';
import { filter } from 'rxjs';

@Component({
  selector: 'app-bon-de-commande-glue',
  templateUrl: './bon-de-commande-glue.component.html',
  styleUrls: ['./bon-de-commande-glue.component.scss', '../style-tab.scss'],
  providers: [MessageService, ConfirmationService]
})
export class BonDeCommandeGlueComponent implements OnInit {
  bonDeCommandeDialog = false;
  deleteBonDeCommandeDialog = false;
  deleteBonsDeCommandeDialog = false;

  bonDeCommandes: BonDeCommandeGlueDTO[] = [];
  bonDeCommande: BonDeCommandeGlueDTO = {};
  selectedBonDeCommandes: BonDeCommandeGlueDTO[] = [];

  submitted = false;
  loading = false;

  cols: any[] = [];

  safeInvoiceUrl!: SafeResourceUrl;
  fournisseurs: any[] = [];
  filteredFournisseurs: any[] = [];
  selectedFournisseur: any = null;

  // Fournisseur
  fournisseur: Fournisseur = new Fournisseur();
  filteredFournisseur: Fournisseur[] = [];

  fournisseurDialogCreate = false;
  fournisseurDialogUpdate = false;
  deleteFournisseurDialog = false;
  submittedFournisseur = false;

  detailDialog = false;
  selectedBonDetails: BonDeCommandeGlueDTO | null = null;

  // Items management
  lignes: LigneBonDeCommandeGlueDTO[] = [];

  // PO Tracking Counter
  poTotalCount: number = 0;

  constructor(
    private bonDeCommandeGlueService: BonDeCommandeGlueService,
    private messageService: MessageService,
    private confirmationService: ConfirmationService,
    public router: Router,
    private sanitizer: DomSanitizer
  ) { }

  ngOnInit(): void {
    this.loadBonDeCommandes();
    this.loadFournisseurs();
    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe(() => {
        this.loadBonDeCommandes();
      });

    this.cols = [
      { field: 'id', header: 'ID' },
      { field: 'numeroBon', header: 'Bon Number' },
      { field: 'date', header: 'Date' },
      { field: 'fournisseurNom', header: 'Fournisseur' }
    ];
  }

  // ---------- Data Loading ----------

  loadFournisseurs(): void {
    this.bonDeCommandeGlueService.getAllFournisseurs().subscribe({
      next: (data) => {
        this.fournisseurs = data;
        this.filteredFournisseurs = [...data];
      },
      error: () => {
        this.messageService.add({
          severity: 'error',
          summary: 'Erreur',
          detail: 'Échec du chargement des fournisseurs',
          life: 3000
        });
      }
    });
  }

  onFournisseurFilter(event: any): void {
    const query = event.target.value.toLowerCase();
    if (!query) {
      this.filteredFournisseurs = [...this.fournisseurs];
    } else {
      this.filteredFournisseurs = this.fournisseurs.filter(f =>
        f.nom?.toLowerCase().includes(query)
      );
    }
  }

  // ---------- Fournisseur Management ----------

  openNewFournisseur(): void {
    this.fournisseur = new Fournisseur();
    this.fournisseur.id = 0;
    this.fournisseur.nom = '';
    this.fournisseur.matFiscale = '';
    this.submittedFournisseur = false;
    this.fournisseurDialogCreate = true;
  }

  hideDialogFournisseur(): void {
    this.fournisseurDialogCreate = false;
    this.fournisseur = new Fournisseur();
    this.submittedFournisseur = false;
  }

  saveFournisseur(): void {
    this.submittedFournisseur = true;

    if (!this.fournisseur.nom?.trim()) {
      this.messageService.add({
        severity: 'error',
        summary: 'Erreur de validation',
        detail: 'Le nom du fournisseur est requis',
        life: 3000
      });
      return;
    }

    this.bonDeCommandeGlueService.createFournisseur(this.fournisseur).subscribe({
      next: (data) => {
        this.loadFournisseurs();
        this.selectedFournisseur = data;
        this.messageService.add({
          severity: 'success',
          summary: 'Succès',
          detail: 'Fournisseur créé avec succès',
          life: 3000
        });
        this.hideDialogFournisseur();
      },
      error: () => {
        this.messageService.add({
          severity: 'error',
          summary: 'Erreur',
          detail: 'Échec de la création du fournisseur',
          life: 3000
        });
      }
    });
  }

  // ---------- Bon de Commande Loading ----------

  loadBonDeCommandes(): void {
    this.loading = true;
    this.bonDeCommandeGlueService.getAllBonDeCommandeGlue().subscribe({
      next: (data) => {
        if (!data || !Array.isArray(data)) {
          this.bonDeCommandes = [];
          this.poTotalCount = 0;
          this.loading = false;
          return;
        }

        this.bonDeCommandes = data.map(bon => {
          if (!bon.lignes) {
            bon.lignes = [];
          }
          if (bon.totalQuantityOrdered == null && bon.lignes && bon.lignes.length > 0) {
            bon.totalQuantityOrdered = bon.lignes
              .filter(l => l.quantite != null)
              .reduce((sum, l) => sum + (l.quantite || 0), 0);
          } else if (bon.totalQuantityOrdered == null) {
            bon.totalQuantityOrdered = 0;
          }
          return bon;
        });
        this.poTotalCount = data.length;
        this.loading = false;
      },
      error: () => {
        this.messageService.add({
          severity: 'error',
          summary: 'Erreur',
          detail: 'Échec du chargement des bons de commande',
          life: 3000
        });
        this.bonDeCommandes = [];
        this.poTotalCount = 0;
        this.loading = false;
      }
    });
  }

  // ---------- CRUD UI Actions ----------

  openNew(): void {
    this.bonDeCommande = {};
    this.selectedFournisseur = null;
    this.lignes = [];
    this.addLigne();
    this.submitted = false;
    this.bonDeCommandeDialog = true;
  }

  deleteSelectedBonDeCommandes(): void {
    this.deleteBonsDeCommandeDialog = true;
  }

  editBonDeCommande(bonDeCommande: BonDeCommandeGlueDTO): void {
    this.bonDeCommande = { ...bonDeCommande };
    this.bonDeCommande.date = this.normalizeForCalendar(bonDeCommande.date);
    this.bonDeCommande.estimatedReceivingDate = this.normalizeForCalendar(bonDeCommande.estimatedReceivingDate);

    if (bonDeCommande.lignes && bonDeCommande.lignes.length > 0) {
      this.lignes = bonDeCommande.lignes.map(l => ({ ...l }));
    } else {
      this.lignes = [];
    }

    if (bonDeCommande.fournisseurId) {
      this.selectedFournisseur = this.fournisseurs.find(f => f.id === bonDeCommande.fournisseurId) || null;
    } else {
      this.selectedFournisseur = null;
    }

    this.bonDeCommandeDialog = true;
  }

  deleteBonDeCommande(bonDeCommande: BonDeCommandeGlueDTO): void {
    this.deleteBonDeCommandeDialog = true;
    this.bonDeCommande = { ...bonDeCommande };
  }

  confirmDeleteSelected(): void {
    this.deleteBonsDeCommandeDialog = false;

    const deletePromises = this.selectedBonDeCommandes.map(bon =>
      this.bonDeCommandeGlueService.deleteBonDeCommandeGlue(bon.id!).toPromise()
    );

    Promise.all(deletePromises)
      .then(() => {
        this.selectedBonDeCommandes = [];
        this.loadBonDeCommandes();
        this.messageService.add({
          severity: 'success',
          summary: 'Succès',
          detail: 'Bons de commande supprimés',
          life: 3000
        });
      })
      .catch(() => {
        this.messageService.add({
          severity: 'error',
          summary: 'Erreur',
          detail: 'Échec de la suppression de certains bons de commande',
          life: 3000
        });
        this.loadBonDeCommandes();
      });
  }

  confirmDelete(): void {
    this.deleteBonDeCommandeDialog = false;

    this.bonDeCommandeGlueService.deleteBonDeCommandeGlue(this.bonDeCommande.id!).subscribe({
      next: () => {
        this.bonDeCommande = {};
        this.loadBonDeCommandes();
        this.messageService.add({
          severity: 'success',
          summary: 'Succès',
          detail: 'Bon de commande supprimé',
          life: 3000
        });
      },
      error: () => {
        this.messageService.add({
          severity: 'error',
          summary: 'Erreur',
          detail: 'Échec de la suppression du bon de commande',
          life: 3000
        });
        this.loadBonDeCommandes();
      }
    });
  }

  hideDialog(): void {
    this.bonDeCommandeDialog = false;
    this.resetForm();
  }

  saveBonDeCommande(): void {
    this.submitted = true;

    if (!this.lignes || this.lignes.length === 0) {
      this.messageService.add({
        severity: 'error',
        summary: 'Erreur de validation',
        detail: 'Au moins un article est requis',
        life: 3000
      });
      return;
    }

    const invalidItems = this.lignes.filter(l =>
      !l.designation?.trim() || !l.prixUnit || !l.quantite
    );

    if (invalidItems.length > 0) {
      this.messageService.add({
        severity: 'error',
        summary: 'Erreur de validation',
        detail: 'Tous les articles doivent avoir une désignation, un prix unitaire et une quantité',
        life: 3000
      });
      return;
    }

    if (this.selectedFournisseur) {
      this.bonDeCommande.fournisseurId = this.selectedFournisseur.id;
    }

    const payload = this.buildPayload();

    if (this.bonDeCommande.id) {
      this.bonDeCommandeGlueService.updateBonDeCommandeGlue(this.bonDeCommande.id, payload).subscribe({
        next: (data) => {
          this.loadBonDeCommandes();
          this.messageService.add({
            severity: 'success',
            summary: 'Succès',
            detail: 'Bon de commande mis à jour',
            life: 3000
          });
          this.bonDeCommandeDialog = false;
          this.resetForm();
        },
        error: () => {
          this.messageService.add({
            severity: 'error',
            summary: 'Erreur',
            detail: 'Échec de la mise à jour du bon de commande',
            life: 3000
          });
        }
      });
    } else {
      this.bonDeCommandeGlueService.createBonDeCommandeGlue(payload).subscribe({
        next: (data) => {
          this.loadBonDeCommandes();
          let message = 'Bon de Commande créé avec succès';
          if (data.bonDeReceptionGlueId) {
            message += `. Un Bon de Réception (BR #${data.bonDeReceptionGlueId}) a été automatiquement généré avec le statut EN_ATTENTE. Vous pouvez le mettre à jour depuis le module Bon de Réception - Colle.`;
          }
          this.messageService.add({
            severity: 'success',
            summary: 'Succès',
            detail: message,
            life: 5000
          });
          this.bonDeCommandeDialog = false;
          this.resetForm();
        },
        error: () => {
          this.messageService.add({
            severity: 'error',
            summary: 'Erreur',
            detail: 'Échec de la création du Bon de Commande',
            life: 3000
          });
        }
      });
    }
  }

  // ---------- Helpers ----------

  private formatDateForApi(value: string | Date): string {
    if (value instanceof Date) {
      return this.toDateString(value);
    }
    if (typeof value === 'string') {
      if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return value;
      }
      const parsed = new Date(value);
      return this.toDateString(parsed);
    }
    return '';
  }

  private toDateString(date: Date): string {
    if (isNaN(date.getTime())) {
      return '';
    }
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private normalizeForCalendar(value?: string | Date): Date | undefined {
    if (!value) {
      return undefined;
    }
    if (value instanceof Date) {
      return value;
    }
    const parsed = new Date(value);
    return isNaN(parsed.getTime()) ? undefined : parsed;
  }

  private resetForm(): void {
    this.bonDeCommande = {};
    this.selectedFournisseur = null;
    this.lignes = [];
    this.submitted = false;
  }

  private buildPayload(): BonDeCommandeGlueDTO {
    const payload: BonDeCommandeGlueDTO = {
      date: this.bonDeCommande.date
        ? this.formatDateForApi(this.bonDeCommande.date)
        : undefined,
      estimatedReceivingDate: this.bonDeCommande.estimatedReceivingDate
        ? this.formatDateForApi(this.bonDeCommande.estimatedReceivingDate)
        : undefined,
      addresse: this.bonDeCommande.addresse,
      fournisseurId: this.bonDeCommande.fournisseurId,
      observation: this.bonDeCommande.observation,
      lignes: this.lignes.map(ligne => {
        const quantite = ligne.quantite ?? 0;
        const prixUnit = ligne.prixUnit ?? 0;
        const totalHt = quantite * prixUnit;

        const lignePayload: LigneBonDeCommandeGlueDTO = {
          id: ligne.id,
          designation: ligne.designation,
          quantite: quantite,
          prixUnit: prixUnit,
          totalHt: totalHt
        };

        if (!this.bonDeCommande.id) {
          delete lignePayload.id;
        }

        return lignePayload;
      })
    };

    if (this.bonDeCommande.totalQuantityOrdered != null) {
      payload.totalQuantityOrdered = this.bonDeCommande.totalQuantityOrdered;
    }

    return payload;
  }

  onGlobalFilter(table: any, event: Event): void {
    table.filterGlobal((event.target as HTMLInputElement).value, 'contains');
  }

  addLigne(): void {
    const newLigne: LigneBonDeCommandeGlueDTO = {
      designation: '',
      prixUnit: 0,
      quantite: 0,
      totalHt: 0
    };
    this.lignes.push(newLigne);
  }

  deleteLigne(ligne: LigneBonDeCommandeGlueDTO): void {
    this.lignes = this.lignes.filter(l => l !== ligne);
    this.calculateOrderTotals();
  }

  calculateLigneTotal(ligne: LigneBonDeCommandeGlueDTO): void {
    const quantite = ligne.quantite ?? 0;
    const prixUnit = ligne.prixUnit ?? 0;

    ligne.totalHt = quantite * prixUnit;

    this.calculateOrderTotals();
  }

  calculateOrderTotals(): void {
    const totalHt = this.lignes
      .filter(l => l.totalHt != null)
      .reduce((sum, l) => sum + (l.totalHt || 0), 0);

    this.bonDeCommande.totalHt = totalHt;

    const totalQuantityOrdered = this.lignes
      .filter(l => l.quantite != null)
      .reduce((sum, l) => sum + (l.quantite || 0), 0);

    this.bonDeCommande.totalQuantityOrdered = totalQuantityOrdered;
  }

  downloadPdf(id: number): void {
    this.bonDeCommandeGlueService.downloadPdf(id).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `bon_de_commande_glue_${id}.pdf`;
        link.click();
        window.URL.revokeObjectURL(url);
        this.messageService.add({
          severity: 'success',
          summary: 'Succès',
          detail: 'PDF téléchargé',
          life: 3000
        });
      },
      error: () => {
        this.messageService.add({
          severity: 'error',
          summary: 'Erreur',
          detail: 'Échec du téléchargement du PDF',
          life: 3000
        });
      }
    });
  }

  navigateToBR(bonDeReceptionGlueId?: number): void {
    if (bonDeReceptionGlueId) {
      this.router.navigate(['/pages/bon-de-reception-glue'], {
        queryParams: { id: bonDeReceptionGlueId }
      });
    } else {
      this.router.navigate(['/pages/bon-de-reception-glue']);
    }
  }

  uploadInvoice(id: number, event: any): void {
    const file = event.target.files[0];
    if (!file) {
      return;
    }

    if (file.type !== 'application/pdf') {
      this.messageService.add({
        severity: 'warn',
        summary: 'Avertissement',
        detail: 'Seuls les fichiers PDF sont recommandés',
        life: 3000
      });
    }

    this.bonDeCommandeGlueService.uploadInvoice(id, file).subscribe({
      next: (data) => {
        const index = this.bonDeCommandes.findIndex(b => b.id === id);
        if (index !== -1) {
          this.bonDeCommandes[index] = data;
        }

        if (this.bonDeCommande.id === id) {
          this.bonDeCommande.invoiceUrl = data.invoiceUrl;
        }

        this.messageService.add({
          severity: 'success',
          summary: 'Succès',
          detail: 'Facture téléchargée avec succès',
          life: 3000
        });
      },
      error: () => {
        this.messageService.add({
          severity: 'error',
          summary: 'Erreur',
          detail: 'Échec du téléchargement de la facture',
          life: 3000
        });
      }
    });
  }
}
