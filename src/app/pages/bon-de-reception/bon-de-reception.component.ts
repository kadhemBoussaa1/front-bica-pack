import { Component, OnInit } from '@angular/core';
import { MessageService, ConfirmationService } from 'primeng/api';
import { BonDeReceptionService } from '../../services/bon-de-reception.service';
import { BonDeReceptionDTO, LigneBonDeReceptionDTO } from '../../models/BonDeReception';
import { StatutReception } from '../../models/statut-reception';
import { Router, ActivatedRoute } from '@angular/router';
import { BonDeCommandeService, BonDeCommandeDTO } from '../../services/bon-de-commande.service';
import { forkJoin, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';

@Component({
  selector: 'app-bon-de-reception',
  templateUrl: './bon-de-reception.component.html',
  styleUrls: ['./bon-de-reception.component.scss', '../style-tab.scss'],
  providers: [MessageService, ConfirmationService]
})
export class BonDeReceptionComponent implements OnInit {
  bonDeReceptions: BonDeReceptionDTO[] = [];
  selectedBonDeReceptions: BonDeReceptionDTO[] = [];
  deleteBonDeReceptionDialog = false;
  deleteBonsDeReceptionDialog = false;
  selectedBonDetails: BonDeReceptionDTO | null = null;

  // Edit dialog
  editDialog = false;
  editingBR: BonDeReceptionDTO | null = null;
  editingLignes: LigneBonDeReceptionDTO[] = [];
  orderedQuantities: Map<number, number> = new Map(); // Map ligneId -> quantité commandée
  submitted = false;
  loading = false;
  saving = false;

  cols: any[] = [];

  constructor(
    private bonDeReceptionService: BonDeReceptionService,
    private bonDeCommandeService: BonDeCommandeService,
    private messageService: MessageService,
    private confirmationService: ConfirmationService,
    private router: Router,
    private route: ActivatedRoute
  ) { }

  ngOnInit(): void {
    this.loadBonDeReceptions();

    // Check if there's a query param to open a specific BR for editing
    this.route.queryParams.subscribe(params => {
      if (params['id']) {
        const brId = Number(params['id']);
        this.bonDeReceptionService.getBonDeReceptionById(brId).subscribe({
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
      { field: 'bonDeCommandeId', header: 'BC Associé' }
    ];
  }

  loadBonDeReceptions(): void {
    this.loading = true;
    this.bonDeReceptionService.getAllBonDeReception().subscribe({
      next: (data) => {
        if (!data || !Array.isArray(data)) {
          this.bonDeReceptions = [];
          this.loading = false;
          return;
        }

        // Le backend gère déjà validationStatus, pas besoin d'initialisation
        this.bonDeReceptions = data;
        
        // Load PO numbers for all BRs that have a bonDeCommandeId
        const uniquePOIds = [...new Set(data
          .filter(br => br.bonDeCommandeId)
          .map(br => br.bonDeCommandeId!))];
        
        if (uniquePOIds.length > 0) {
          // Load all POs in parallel
          const poRequests = uniquePOIds.map(poId => 
            this.bonDeCommandeService.getBonDeCommandeById(poId).pipe(
              map(po => ({ id: poId, numero: po.numeroBon })),
              catchError(() => of({ id: poId, numero: undefined }))
            )
          );

          forkJoin(poRequests).subscribe({
            next: (poNumbers) => {
              // Create a map of PO ID -> PO number
              const poNumberMap = new Map<number, string>();
              poNumbers.forEach(po => {
                if (po.numero) {
                  poNumberMap.set(po.id!, po.numero);
                }
              });

              // Assign PO numbers to BRs
              this.bonDeReceptions.forEach(br => {
                if (br.bonDeCommandeId && poNumberMap.has(br.bonDeCommandeId)) {
                  br.bonDeCommandeNumero = poNumberMap.get(br.bonDeCommandeId);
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

  deleteBonDeReception(bonDeReception: BonDeReceptionDTO): void {
    this.deleteBonDeReceptionDialog = true;
    this.selectedBonDetails = bonDeReception;
  }

  confirmDelete(): void {
    this.deleteBonDeReceptionDialog = false;

    if (!this.selectedBonDetails?.id) {
      return;
    }

    this.bonDeReceptionService.deleteBonDeReception(this.selectedBonDetails.id).subscribe({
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
      this.bonDeReceptionService.deleteBonDeReception(bon.id!).toPromise()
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

  viewDetails(bonDeReception: BonDeReceptionDTO): void {
    if (bonDeReception.id) {
      this.router.navigate(['/pages/bon-de-reception', bonDeReception.id]);
    }
  }

  navigateToPO(bonDeCommandeId?: number): void {
    if (bonDeCommandeId) {
      this.router.navigate(['/pages/bon-de-commande', bonDeCommandeId]);
    }
  }

  // ---------- Edit BR Dialog ----------

  openEditDialog(br: BonDeReceptionDTO): void {
    this.submitted = false;
    this.saving = false;
    this.orderedQuantities.clear();
    
    // Load full BR data with lines
    if (br.id) {
      this.bonDeReceptionService.getBonDeReceptionById(br.id).subscribe({
        next: (fullBR) => {
          this.editingBR = { ...fullBR };
          this.editingLignes = fullBR.lignes ? fullBR.lignes.map(l => ({ ...l })) : [];
          
          // Normalize dates for calendar
          if (this.editingBR.receptionDate) {
            this.editingBR.receptionDate = this.normalizeForCalendar(this.editingBR.receptionDate);
          }
          
          // Load the associated BC to get ordered quantities
          if (fullBR.bonDeCommandeId) {
            this.bonDeCommandeService.getBonDeCommandeById(fullBR.bonDeCommandeId).subscribe({
              next: (bc) => {
                // Store ordered quantities for each line
                if (bc.lignes && this.editingLignes) {
                  this.editingLignes.forEach(brLine => {
                    if (brLine.ligneBonDeCommandeId) {
                      const bcLine = bc.lignes?.find(l => l.id === brLine.ligneBonDeCommandeId);
                      if (bcLine && bcLine.quantite != null) {
                        this.orderedQuantities.set(brLine.id || 0, bcLine.quantite);
                      } else {
                        // Fallback: calculate from remaining + received if BC line not found
                        const calculated = (brLine.remainingQuantity || 0) + (brLine.receivedQuantity || 0);
                        this.orderedQuantities.set(brLine.id || 0, calculated);
                      }
                    } else {
                      // Fallback: calculate from remaining + received
                      const calculated = (brLine.remainingQuantity || 0) + (brLine.receivedQuantity || 0);
                      this.orderedQuantities.set(brLine.id || 0, calculated);
                    }
                  });
                }
                this.editDialog = true;
              },
              error: () => {
                // If BC loading fails, use fallback calculation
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
            // No BC linked, use fallback calculation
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

    // Validate reception date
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

    // Validate at least one line has received quantity > 0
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

    // Build DTO for update
    const updateDTO: BonDeReceptionDTO = {
      receptionDate: this.formatDateForApi(this.editingBR.receptionDate),
      observation: this.editingBR.observation,
      lignes: this.editingLignes.map(l => ({
        id: l.id,
        receivedQuantity: l.receivedQuantity || 0,
        observation: l.observation
      }))
    };

    // Call update service
    this.bonDeReceptionService.updateBonDeReception(this.editingBR.id, updateDTO).subscribe({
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

  // Helper methods for status display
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

  validateBonDeReception(br: BonDeReceptionDTO): void {
    if (br.validationStatus === 'VALIDE') {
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
    this.bonDeReceptionService.validateBonDeReception(br.id, 'VALIDE').subscribe({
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

  // Date helpers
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
    this.bonDeReceptionService.downloadPdf(id).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `bon_de_reception_${id}.pdf`;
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
}
