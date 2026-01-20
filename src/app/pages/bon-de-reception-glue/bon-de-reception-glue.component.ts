import { Component, OnInit } from '@angular/core';
import { MessageService, ConfirmationService } from 'primeng/api';
import { BonDeReceptionGlueService } from '../../services/bon-de-reception-glue.service';
import { BonDeReceptionGlueDTO, LigneBonDeReceptionGlueDTO } from '../../models/bon-de-reception-glue';
import { StatutReception } from '../../models/statut-reception';
import { Router, ActivatedRoute } from '@angular/router';
import { BonDeCommandeGlueService } from '../../services/bon-de-commande-glue.service';
import { BonDeCommandeGlueDTO } from '../../models/bon-de-commande-glue';
import { forkJoin, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';

@Component({
  selector: 'app-bon-de-reception-glue',
  templateUrl: './bon-de-reception-glue.component.html',
  styleUrls: ['./bon-de-reception-glue.component.scss', '../style-tab.scss'],
  providers: [MessageService, ConfirmationService]
})
export class BonDeReceptionGlueComponent implements OnInit {
  bonDeReceptions: BonDeReceptionGlueDTO[] = [];
  selectedBonDeReceptions: BonDeReceptionGlueDTO[] = [];
  deleteBonDeReceptionDialog = false;
  deleteBonsDeReceptionDialog = false;
  selectedBonDetails: BonDeReceptionGlueDTO | null = null;

  // Edit dialog
  editDialog = false;
  editingBR: BonDeReceptionGlueDTO | null = null;
  editingLignes: LigneBonDeReceptionGlueDTO[] = [];
  orderedQuantities: Map<number, number> = new Map();
  submitted = false;
  loading = false;
  saving = false;

  cols: any[] = [];

  constructor(
    private bonDeReceptionGlueService: BonDeReceptionGlueService,
    private bonDeCommandeGlueService: BonDeCommandeGlueService,
    private messageService: MessageService,
    private confirmationService: ConfirmationService,
    private router: Router,
    private route: ActivatedRoute
  ) { }

  ngOnInit(): void {
    this.loadBonDeReceptions();

    this.route.queryParams.subscribe(params => {
      if (params['id']) {
        const brId = Number(params['id']);
        this.bonDeReceptionGlueService.getBonDeReceptionGlueById(brId).subscribe({
          next: (br) => {
            this.openEditDialog(br);
          },
          error: () => {
            this.messageService.add({
              severity: 'error',
              summary: 'Erreur',
              detail: 'Bon de réception introuvable',
              life: 3000
            });
          }
        });
      }
    });

    this.cols = [
      { field: 'numeroBonReception', header: 'Numéro BR' },
      { field: 'date', header: 'Date de Création' },
      { field: 'receptionDate', header: 'Date de Réception' },
      { field: 'fournisseurNom', header: 'Fournisseur' },
      { field: 'receivedQuantity', header: 'Quantité Reçue' },
      { field: 'status', header: 'Statut' },
      { field: 'bonDeCommandeGlueId', header: 'BC Associé' }
    ];
  }

  loadBonDeReceptions(): void {
    this.loading = true;
    this.bonDeReceptionGlueService.getAllBonDeReceptionGlue().subscribe({
      next: (data) => {
        if (!data || !Array.isArray(data)) {
          this.bonDeReceptions = [];
          this.loading = false;
          return;
        }

        // Le backend gère déjà validationStatus, pas besoin d'initialisation
        this.bonDeReceptions = data;

        const uniquePOIds = [...new Set(data
          .filter(br => br.bonDeCommandeGlueId)
          .map(br => br.bonDeCommandeGlueId!))];

        if (uniquePOIds.length > 0) {
          const poRequests = uniquePOIds.map(poId =>
            this.bonDeCommandeGlueService.getBonDeCommandeGlueById(poId).pipe(
              map(po => ({ 
                id: poId, 
                numero: po.numeroBon,
                totalQuantityOrdered: po.totalQuantityOrdered || 0
              })),
              catchError(() => of({ id: poId, numero: undefined, totalQuantityOrdered: 0 }))
            )
          );

          forkJoin(poRequests).subscribe({
            next: (poData) => {
              const poNumberMap = new Map<number, string>();
              const poQuantityMap = new Map<number, number>();
              
              poData.forEach(po => {
                if (po.numero) {
                  poNumberMap.set(po.id!, po.numero);
                }
                if (po.totalQuantityOrdered != null) {
                  poQuantityMap.set(po.id!, po.totalQuantityOrdered);
                }
              });

              this.bonDeReceptions.forEach(br => {
                if (br.bonDeCommandeGlueId) {
                  if (poNumberMap.has(br.bonDeCommandeGlueId)) {
                    br.bonDeCommandeGlueNumeroBon = poNumberMap.get(br.bonDeCommandeGlueId);
                  }
                  if (poQuantityMap.has(br.bonDeCommandeGlueId)) {
                    br.bonDeCommandeGlueTotalQuantityOrdered = poQuantityMap.get(br.bonDeCommandeGlueId);
                  }
                }
              });

              this.loading = false;
            },
            error: () => {
              this.loading = false;
            }
          });
        } else {
          this.loading = false;
        }
      },
      error: () => {
        this.messageService.add({
          severity: 'error',
          summary: 'Erreur',
          detail: 'Échec du chargement des bons de réception',
          life: 3000
        });
        this.bonDeReceptions = [];
        this.loading = false;
      }
    });
  }

  deleteBonDeReception(bonDeReception: BonDeReceptionGlueDTO): void {
    this.deleteBonDeReceptionDialog = true;
    this.selectedBonDetails = bonDeReception;
  }

  confirmDelete(): void {
    this.deleteBonDeReceptionDialog = false;

    if (!this.selectedBonDetails?.id) {
      return;
    }

    this.bonDeReceptionGlueService.deleteBonDeReceptionGlue(this.selectedBonDetails.id).subscribe({
      next: () => {
        this.messageService.add({
          severity: 'success',
          summary: 'Succès',
          detail: 'Bon de réception supprimé',
          life: 3000
        });
        this.loadBonDeReceptions();
        this.selectedBonDetails = null;
      },
      error: () => {
        this.messageService.add({
          severity: 'error',
          summary: 'Erreur',
          detail: 'Échec de la suppression du bon de réception',
          life: 3000
        });
      }
    });
  }

  deleteSelectedBonDeReceptions(): void {
    this.deleteBonsDeReceptionDialog = true;
  }

  confirmDeleteSelected(): void {
    this.deleteBonsDeReceptionDialog = false;

    const deletePromises = this.selectedBonDeReceptions.map(bon =>
      this.bonDeReceptionGlueService.deleteBonDeReceptionGlue(bon.id!).toPromise()
    );

    Promise.all(deletePromises)
      .then(() => {
        this.selectedBonDeReceptions = [];
        this.loadBonDeReceptions();
        this.messageService.add({
          severity: 'success',
          summary: 'Succès',
          detail: 'Bons de réception supprimés',
          life: 3000
        });
      })
      .catch(() => {
        this.messageService.add({
          severity: 'error',
          summary: 'Erreur',
          detail: 'Échec de la suppression de certains bons de réception',
          life: 3000
        });
        this.loadBonDeReceptions();
      });
  }

  viewDetails(bonDeReception: BonDeReceptionGlueDTO): void {
    if (bonDeReception.id) {
      this.router.navigate(['/pages/bon-de-reception-glue', bonDeReception.id]);
    }
  }

  navigateToPO(bonDeCommandeGlueId?: number): void {
    if (bonDeCommandeGlueId) {
      this.router.navigate(['/pages/bon-de-commande-glue', bonDeCommandeGlueId]);
    }
  }

  openEditDialog(br: BonDeReceptionGlueDTO): void {
    this.submitted = false;
    this.saving = false;
    this.orderedQuantities.clear();

    if (br.id) {
      this.bonDeReceptionGlueService.getBonDeReceptionGlueById(br.id).subscribe({
        next: (fullBR) => {
          this.editingBR = { ...fullBR };
          this.editingLignes = fullBR.lignes ? fullBR.lignes.map(l => ({ ...l })) : [];

          if (this.editingBR.receptionDate) {
            this.editingBR.receptionDate = this.normalizeForCalendar(this.editingBR.receptionDate);
          }

          if (fullBR.bonDeCommandeGlueId) {
            this.bonDeCommandeGlueService.getBonDeCommandeGlueById(fullBR.bonDeCommandeGlueId).subscribe({
              next: (bc) => {
                if (bc.lignes && this.editingLignes) {
                  this.editingLignes.forEach(brLine => {
                    if (brLine.ligneBonDeCommandeGlueId) {
                      const bcLine = bc.lignes?.find(l => l.id === brLine.ligneBonDeCommandeGlueId);
                      if (bcLine && bcLine.quantite != null) {
                        this.orderedQuantities.set(brLine.id || 0, bcLine.quantite);
                      } else {
                        const calculated = (brLine.remainingQuantity || 0) + (brLine.receivedQuantity || 0);
                        this.orderedQuantities.set(brLine.id || 0, calculated);
                      }
                    } else {
                      const calculated = (brLine.remainingQuantity || 0) + (brLine.receivedQuantity || 0);
                      this.orderedQuantities.set(brLine.id || 0, calculated);
                    }
                  });
                }
                this.editDialog = true;
              },
              error: () => {
                if (this.editingLignes) {
                  this.editingLignes.forEach(brLine => {
                    const calculated = (brLine.remainingQuantity || 0) + (brLine.receivedQuantity || 0);
                    this.orderedQuantities.set(brLine.id || 0, calculated);
                  });
                }
                this.editDialog = true;
              }
            });
          } else {
            if (this.editingLignes) {
              this.editingLignes.forEach(brLine => {
                const calculated = (brLine.remainingQuantity || 0) + (brLine.receivedQuantity || 0);
                this.orderedQuantities.set(brLine.id || 0, calculated);
              });
            }
            this.editDialog = true;
          }
        },
        error: () => {
          this.messageService.add({
            severity: 'error',
            summary: 'Erreur',
            detail: 'Échec du chargement du bon de réception',
            life: 3000
          });
        }
      });
    }
  }

  getOrderedQuantity(ligneId?: number): number {
    if (!ligneId) return 0;
    return this.orderedQuantities.get(ligneId) || 0;
  }

  hideEditDialog(): void {
    this.editDialog = false;
    this.editingBR = null;
    this.editingLignes = [];
    this.submitted = false;
    this.saving = false;
  }

  saveBonDeReception(): void {
    this.submitted = true;
    this.saving = true;

    if (!this.editingBR || !this.editingBR.id) {
      this.messageService.add({
        severity: 'error',
        summary: 'Erreur',
        detail: 'Bon de réception invalide',
        life: 3000
      });
      this.saving = false;
      return;
    }

    if (!this.editingBR.receptionDate) {
      this.messageService.add({
        severity: 'error',
        summary: 'Erreur de validation',
        detail: 'La date de réception est obligatoire',
        life: 3000
      });
      this.saving = false;
      return;
    }

    const hasValidQuantity = this.editingLignes.some(l =>
      l.receivedQuantity != null && l.receivedQuantity > 0
    );
    if (!hasValidQuantity) {
      this.messageService.add({
        severity: 'error',
        summary: 'Erreur de validation',
        detail: 'Au moins une ligne doit avoir une quantité reçue supérieure à 0',
        life: 3000
      });
      this.saving = false;
      return;
    }

    const updateDTO: BonDeReceptionGlueDTO = {
      receptionDate: this.formatDateForApi(this.editingBR.receptionDate),
      observation: this.editingBR.observation,
      lignes: this.editingLignes.map(l => ({
        id: l.id,
        receivedQuantity: l.receivedQuantity || 0,
        observation: l.observation
      }))
    };

    this.bonDeReceptionGlueService.updateBonDeReceptionGlue(this.editingBR.id, updateDTO).subscribe({
      next: (updatedBR) => {
        this.messageService.add({
          severity: 'success',
          summary: 'Succès',
          detail: 'Bon de réception mis à jour avec succès',
          life: 3000
        });
        this.loadBonDeReceptions();
        this.hideEditDialog();
      },
      error: (error) => {
        this.saving = false;
        this.messageService.add({
          severity: 'error',
          summary: 'Erreur',
          detail: error.error?.message || 'Échec de la mise à jour du bon de réception',
          life: 3000
        });
      }
    });
  }

  getStatusLabel(status: StatutReception | undefined | null): string {
    if (!status) {
      return 'En Attente';
    }
    switch (status) {
      case StatutReception.EN_ATTENTE:
        return 'En Attente';
      case StatutReception.PARTIELLEMENT_RECU:
        return 'Partiellement Reçu';
      case StatutReception.TOTALEMENT_RECU:
        return 'Totalement Reçu';
      default:
        return 'En Attente';
    }
  }

  getStatusSeverity(status: StatutReception | undefined | null): string {
    if (!status) {
      return 'warning';
    }
    switch (status) {
      case StatutReception.EN_ATTENTE:
        return 'warning';
      case StatutReception.PARTIELLEMENT_RECU:
        return 'info';
      case StatutReception.TOTALEMENT_RECU:
        return 'success';
      default:
        return 'warning';
    }
  }

  getStatusIcon(status: StatutReception | undefined | null): string {
    if (!status) {
      return 'pi pi-clock';
    }
    switch (status) {
      case StatutReception.EN_ATTENTE:
        return 'pi pi-clock';
      case StatutReception.PARTIELLEMENT_RECU:
        return 'pi pi-exclamation-triangle';
      case StatutReception.TOTALEMENT_RECU:
        return 'pi pi-check-circle';
      default:
        return 'pi pi-clock';
    }
  }

  private formatDateForApi(value?: string | Date): string {
    if (!value) {
      return '';
    }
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

  downloadPdf(id: number): void {
    this.bonDeReceptionGlueService.downloadPdf(id).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `bon_de_reception_glue_${id}.pdf`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        this.messageService.add({
          severity: 'success',
          summary: 'Succès',
          detail: 'PDF téléchargé avec succès',
          life: 3000
        });
      },
      error: (error) => {
        console.error('Error downloading PDF:', error);
        this.messageService.add({
          severity: 'error',
          summary: 'Erreur',
          detail: 'Impossible de télécharger le PDF',
          life: 3000
        });
      }
    });
  }

  onGlobalFilter(table: any, event: Event): void {
    table.filterGlobal((event.target as HTMLInputElement).value, 'contains');
  }

  calculateRemainingQuantity(ligne: LigneBonDeReceptionGlueDTO): number {
    const ordered = this.getOrderedQuantity(ligne.id);
    const received = ligne.receivedQuantity || 0;
    return Math.max(0, ordered - received);
  }

  // Validation helpers
  getValidationLabel(validationStatus: string | undefined | null): string {
    if (!validationStatus || validationStatus === 'NON_VALIDE') {
      return 'Non valid';
    }
    if (validationStatus === 'VALIDE') {
      return 'Valid';
    }
    return 'Non valid'; // Default
  }

  getValidationSeverity(validationStatus: string | undefined | null): string {
    if (!validationStatus || validationStatus === 'NON_VALIDE') {
      return 'danger';
    }
    if (validationStatus === 'VALIDE') {
      return 'success';
    }
    return 'danger'; // Default
  }

  getValidationIcon(validationStatus: string | undefined | null): string {
    if (!validationStatus || validationStatus === 'NON_VALIDE') {
      return 'pi pi-times-circle';
    }
    if (validationStatus === 'VALIDE') {
      return 'pi pi-check-circle';
    }
    return 'pi pi-times-circle'; // Default
  }

  canValidate(br: BonDeReceptionGlueDTO): boolean {
    // Le bouton est activé uniquement si :
    // 1. La validation n'est pas déjà 'VALIDE'
    // 2. La quantité reçue correspond à la quantité commandée
    if (br.validationStatus === 'VALIDE') {
      return false;
    }
    
    const receivedQty = br.receivedQuantity || 0;
    const orderedQty = br.bonDeCommandeGlueTotalQuantityOrdered || 0;
    
    // Comparer avec une tolérance de 0.01 pour éviter les problèmes de précision flottante
    return Math.abs(receivedQty - orderedQty) < 0.01;
  }

  validateBonDeReception(br: BonDeReceptionGlueDTO): void {
    if (br.validationStatus === 'VALIDE') {
      return;
    }
    
    // Vérifier que la quantité reçue correspond à la quantité commandée
    const receivedQty = br.receivedQuantity || 0;
    const orderedQty = br.bonDeCommandeGlueTotalQuantityOrdered || 0;
    
    if (Math.abs(receivedQty - orderedQty) >= 0.01) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Avertissement',
        detail: 'La quantité reçue doit correspondre à la quantité commandée pour valider',
        life: 3000
      });
      return;
    }
    
    if (!br.id) {
      this.messageService.add({
        severity: 'error',
        summary: 'Erreur',
        detail: 'Impossible de valider le bon de réception',
        life: 3000
      });
      return;
    }
    
    // Appeler le service backend pour valider
    this.bonDeReceptionGlueService.validateBonDeReceptionGlue(br.id, 'VALIDE').subscribe({
      next: (updatedBR) => {
        br.validationStatus = 'VALIDE';
        this.messageService.add({
          severity: 'success',
          summary: 'Succès',
          detail: 'Bon de réception validé',
          life: 3000
        });
        // Recharger la liste pour s'assurer que les données sont à jour
        this.loadBonDeReceptions();
      },
      error: (error) => {
        console.error('Error validating bon de réception:', error);
        let errorMessage = 'Échec de la validation du bon de réception';
        if (error.error && typeof error.error === 'string') {
          errorMessage = error.error;
        } else if (error.error && error.error.message) {
          errorMessage = error.error.message;
        }
        this.messageService.add({
          severity: 'error',
          summary: 'Erreur',
          detail: errorMessage,
          life: 3000
        });
      }
    });
  }
}