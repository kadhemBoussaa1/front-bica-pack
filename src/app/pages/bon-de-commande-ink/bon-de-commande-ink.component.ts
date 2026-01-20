import { Component, OnInit } from '@angular/core';
import { MessageService, ConfirmationService } from 'primeng/api';
import { BonDeCommandeInkService, BonDeCommandeInkDTO, LigneBonDeCommandeInkDTO } from '../../services/bon-de-commande-ink.service';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { NavigationEnd, Router } from '@angular/router';
import { Fournisseur } from 'src/app/models/fournisseur';
import { filter } from 'rxjs';

@Component({
  selector: 'app-bon-de-commande-ink',
  templateUrl: './bon-de-commande-ink.component.html',
  styleUrls: ['./bon-de-commande-ink.component.scss', '../style-tab.scss'],
  providers: [MessageService, ConfirmationService]
})
export class BonDeCommandeInkComponent implements OnInit {
  bonDeCommandeDialog = false;
  deleteBonDeCommandeDialog = false;
  deleteBonsDeCommandeDialog = false;

  bonDeCommandes: BonDeCommandeInkDTO[] = [];
  bonDeCommande: BonDeCommandeInkDTO = {};
  selectedBonDeCommandes: BonDeCommandeInkDTO[] = [];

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
  selectedBonDetails: BonDeCommandeInkDTO | null = null;

  // Items management
  lignes: LigneBonDeCommandeInkDTO[] = [];

  // PO Tracking Counter
  poTotalCount: number = 0;

  // Associated Receptions
  associatedReceptions: any[] = [];

  constructor(
    private bonDeCommandeInkService: BonDeCommandeInkService,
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
      { field: 'designation', header: 'Designation' },
      { field: 'date', header: 'Date' },
      { field: 'status', header: 'Status' }
    ];
  }

  // ---------- Data Loading ----------

  loadFournisseurs(): void {
    this.bonDeCommandeInkService.getAllFournisseurs().subscribe({
      next: (data) => {
        this.fournisseurs = data;
        this.filteredFournisseurs = [...data];
      },
      error: () => {
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Failed to load Suppliers',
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

    this.bonDeCommandeInkService.createFournisseur(this.fournisseur).subscribe({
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
    this.bonDeCommandeInkService.getAllBonDeCommandeInk().subscribe({
      next: (data) => {
        // Handle null or undefined data - initialize as empty array
        if (!data || !Array.isArray(data)) {
          this.bonDeCommandes = [];
          this.poTotalCount = 0;
          this.loading = false;
          return;
        }

        // Ensure lignes is initialized as empty array if null/undefined
        // Also ensure totalQuantityOrdered is calculated if missing
        this.bonDeCommandes = data.map(bon => {
          // Initialize lignes if null/undefined
          if (!bon.lignes) {
            bon.lignes = [];
          }
          // Calculate totalQuantityOrdered if missing or null
          if (bon.totalQuantityOrdered == null && bon.lignes && bon.lignes.length > 0) {
            bon.totalQuantityOrdered = bon.lignes
              .filter(l => l.quantite != null)
              .reduce((sum, l) => sum + (l.quantite || 0), 0);
          } else if (bon.totalQuantityOrdered == null) {
            bon.totalQuantityOrdered = 0;
          }
          return bon;
        });
        this.poTotalCount = data.length; // ✨ Update total count
        this.loading = false;
      },
      error: () => {
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Failed to load Bon de Commandes',
          life: 3000
        });
        // Initialize as empty array on error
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

  editBonDeCommande(bonDeCommande: BonDeCommandeInkDTO): void {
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

  deleteBonDeCommande(bonDeCommande: BonDeCommandeInkDTO): void {
    this.deleteBonDeCommandeDialog = true;
    this.bonDeCommande = { ...bonDeCommande };
  }

  confirmDeleteSelected(): void {
    this.deleteBonsDeCommandeDialog = false;

    const deletePromises = this.selectedBonDeCommandes.map(bon =>
      this.bonDeCommandeInkService.deleteBonDeCommandeInk(bon.id!).toPromise()
    );

    Promise.all(deletePromises)
      .then(() => {
        this.selectedBonDeCommandes = [];
        // Reload list from server to ensure consistency, especially when all POs are deleted
        this.loadBonDeCommandes();
        this.messageService.add({
          severity: 'success',
          summary: 'Successful',
          detail: 'Bon de Commandes Deleted',
          life: 3000
        });
      })
      .catch(() => {
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Failed to delete some Bon de Commandes',
          life: 3000
        });
        // Reload list anyway to ensure consistency
        this.loadBonDeCommandes();
      });
  }

  confirmDelete(): void {
    this.deleteBonDeCommandeDialog = false;

    this.bonDeCommandeInkService.deleteBonDeCommandeInk(this.bonDeCommande.id!).subscribe({
      next: () => {
        this.bonDeCommande = {};
        // Reload list from server to ensure consistency, especially when all POs are deleted
        this.loadBonDeCommandes();
        this.messageService.add({
          severity: 'success',
          summary: 'Successful',
          detail: 'Bon de Commande Deleted',
          life: 3000
        });
      },
      error: () => {
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Failed to delete Bon de Commande',
          life: 3000
        });
        // Reload list anyway to ensure consistency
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
        summary: 'Validation Error',
        detail: 'At least one item is required',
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
        summary: 'Validation Error',
        detail: 'All items must have designation, unit price, and quantity',
        life: 3000
      });
      return;
    }

    if (this.selectedFournisseur) {
      this.bonDeCommande.fournisseurId = this.selectedFournisseur.id;
    }

    const payload = this.buildPayload();

    if (this.bonDeCommande.id) {
      this.bonDeCommandeInkService.updateBonDeCommandeInk(this.bonDeCommande.id, payload).subscribe({
        next: (data) => {
          const index = this.bonDeCommandes.findIndex(b => b.id === data.id);
          if (index !== -1) {
            this.bonDeCommandes[index] = data;
          }
          this.loadBonDeCommandes();
          this.messageService.add({
            severity: 'success',
            summary: 'Successful',
            detail: 'Bon de Commande Updated',
            life: 3000
          });
          this.bonDeCommandeDialog = false;
          this.resetForm();
        },
        error: () => {
          this.messageService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'Failed to update Bon de Commande',
            life: 3000
          });
        }
      });
    } else {
      this.bonDeCommandeInkService.createBonDeCommandeInk(payload).subscribe({
        next: (data) => {
          this.loadBonDeCommandes();
          let message = 'Bon de Commande créé avec succès';
          if (data.bonDeReceptionInkId) {
            message += `. Un Bon de Réception (BR #${data.bonDeReceptionInkId}) a été automatiquement généré avec le statut EN_ATTENTE. Vous pouvez le mettre à jour depuis le module Bon de Réception Ink.`;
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

  private buildPayload(): BonDeCommandeInkDTO {
    const payload: BonDeCommandeInkDTO = {
      date: this.bonDeCommande.date
        ? this.formatDateForApi(this.bonDeCommande.date)
        : undefined,
      estimatedReceivingDate: this.bonDeCommande.estimatedReceivingDate
        ? this.formatDateForApi(this.bonDeCommande.estimatedReceivingDate)
        : undefined,
      fournisseurId: this.bonDeCommande.fournisseurId,
      addresse: this.bonDeCommande.addresse,
      observation: this.bonDeCommande.observation,
      lignes: this.lignes.map(ligne => {
        const quantite = ligne.quantite ?? 0;
        const prixUnit = ligne.prixUnit ?? 0;
        const totalHt = quantite * prixUnit;

        const lignePayload: LigneBonDeCommandeInkDTO = {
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

    // Include totalQuantityOrdered (backend will also calculate it, but we send for consistency)
    if (this.bonDeCommande.totalQuantityOrdered != null) {
      payload.totalQuantityOrdered = this.bonDeCommande.totalQuantityOrdered;
    }

    return payload;
  }

  onGlobalFilter(table: any, event: Event): void {
    table.filterGlobal((event.target as HTMLInputElement).value, 'contains');
  }

  addLigne(): void {
    const newLigne: LigneBonDeCommandeInkDTO = {
      designation: '',
      prixUnit: 0,
      quantite: 0,
      totalHt: 0
    };
    this.lignes.push(newLigne);
  }

  deleteLigne(ligne: LigneBonDeCommandeInkDTO): void {
    this.lignes = this.lignes.filter(l => l !== ligne);
    this.calculateOrderTotals();
  }

  calculateLigneTotal(ligne: LigneBonDeCommandeInkDTO): void {
    const quantite = ligne.quantite ?? 0;
    const prixUnit = ligne.prixUnit ?? 0;

    ligne.totalHt = quantite * prixUnit;

    this.calculateOrderTotals();
  }

  calculateOrderTotals(): void {
    // Calculate total HT
    const totalHt = this.lignes
      .filter(l => l.totalHt != null)
      .reduce((sum, l) => sum + (l.totalHt || 0), 0);

    this.bonDeCommande.totalHt = totalHt;

    // Calculate total quantity ordered (sum of all line quantities)
    const totalQuantityOrdered = this.lignes
      .filter(l => l.quantite != null)
      .reduce((sum, l) => sum + (l.quantite || 0), 0);

    this.bonDeCommande.totalQuantityOrdered = totalQuantityOrdered;
  }

  downloadPdf(id: number): void {
    this.bonDeCommandeInkService.downloadPdf(id).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `bon_de_commande_ink_${id}.pdf`;
        link.click();
        window.URL.revokeObjectURL(url);
        this.messageService.add({
          severity: 'success',
          summary: 'Success',
          detail: 'PDF Downloaded',
          life: 3000
        });
      },
      error: () => {
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Failed to download PDF',
          life: 3000
        });
      }
    });
  }

  loadAssociatedReceptions(bcId: number): void {
    // Bon de réception module has been removed
    // This method is no longer functional
    this.associatedReceptions = [];
  }

  // Navigate to BR module to update the auto-generated BR
  navigateToBR(bonDeReceptionInkId?: number): void {
    if (bonDeReceptionInkId) {
      this.router.navigate(['/pages/bon-de-reception-ink'], { 
        queryParams: { id: bonDeReceptionInkId } 
      });
    } else {
      this.router.navigate(['/pages/bon-de-reception-ink']);
    }
  }

  uploadInvoice(id: number, event: any): void {
    const file = event.target.files[0];
    if (!file) {
      return;
    }

    // Validate file type (optional - PDF preferred)
    if (file.type !== 'application/pdf') {
      this.messageService.add({
        severity: 'warn',
        summary: 'Warning',
        detail: 'Only PDF files are recommended',
        life: 3000
      });
    }

    this.bonDeCommandeInkService.uploadInvoice(id, file).subscribe({
      next: (data) => {
        // Update the bon de commande in the list
        const index = this.bonDeCommandes.findIndex(b => b.id === id);
        if (index !== -1) {
          this.bonDeCommandes[index] = data;
        }
        
        // If editing, update the current bon de commande
        if (this.bonDeCommande.id === id) {
          this.bonDeCommande.invoiceUrl = data.invoiceUrl;
        }
        
        this.messageService.add({
          severity: 'success',
          summary: 'Success',
          detail: 'Invoice uploaded successfully',
          life: 3000
        });
      },
      error: () => {
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Failed to upload invoice',
          life: 3000
        });
      }
    });
  }
}
