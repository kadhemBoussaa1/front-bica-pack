import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { BonDeCommandeGlueDTO } from 'src/app/models/bon-de-commande-glue';
import { BonDeCommandeGlueService } from 'src/app/services/bon-de-commande-glue.service';
import { environment } from 'src/environments/environment.prod';

@Component({
  selector: 'app-bon-de-commande-glue-details',
  templateUrl: './bon-de-commande-glue-details.component.html',
  styleUrl: './bon-de-commande-glue-details.component.scss'
})
export class BonDeCommandeGlueDetailsComponent implements OnInit, OnDestroy {
  id!: number;
  bon!: BonDeCommandeGlueDTO;
  loading = true;
  pdfPreviewUrl: string = '';

  constructor(
    private route: ActivatedRoute,
    private bcService: BonDeCommandeGlueService,
    private router: Router,
    private messageService: MessageService
  ) { }

  ngOnInit(): void {
    this.id = Number(this.route.snapshot.paramMap.get('id'));
    this.loadData();
  }

  loadData(): void {
    this.loading = true;

    this.bcService.getBonDeCommandeGlueById(this.id).subscribe({
      next: (bon) => {
        if (!bon) {
          this.loading = false;
          this.messageService.add({
            severity: 'error',
            summary: 'Erreur',
            detail: 'Aucune donnée reçue du serveur',
            life: 3000
          });
          return;
        }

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

        this.bon = bon;

        // Charger le PDF via le service pour inclure les headers d'authentification
        this.loadPdf();

        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading bon de commande glue:', error);
        this.loading = false;
        this.messageService.add({
          severity: 'error',
          summary: 'Erreur',
          detail: 'Impossible de charger le Bon de Commande',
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

  goBack(): void {
    this.router.navigate(['/pages/bon-de-commande-glue']);
  }

  downloadPdf(): void {
    this.bcService.downloadPdf(this.id).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `bon_de_commande_glue_${this.id}.pdf`;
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
        let errorMessage = 'Impossible de télécharger le PDF';
        if (error.status === 403) {
          errorMessage = 'Accès refusé. Vous n\'avez pas les permissions pour télécharger ce PDF.';
        } else if (error.status === 404) {
          errorMessage = 'PDF non trouvé.';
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

  loadPdf(): void {
    this.bcService.downloadPdf(this.id).subscribe({
      next: (blob) => {
        // Créer un blob URL pour l'iframe (inclut les headers d'authentification)
        const url = window.URL.createObjectURL(blob);
        this.pdfPreviewUrl = url;
      },
      error: (error) => {
        console.error('Error loading PDF for preview:', error);
        this.pdfPreviewUrl = '';
        // Ne pas afficher d'erreur ici, juste ne pas afficher le PDF
        // L'utilisateur pourra toujours utiliser le bouton de téléchargement
      }
    });
  }

  onPdfError(): void {
    console.error('Error loading PDF in iframe');
    this.messageService.add({
      severity: 'warn',
      summary: 'Avertissement',
      detail: 'Impossible de charger le PDF dans l\'aperçu. Essayez de le télécharger.',
      life: 5000
    });
  }

  ngOnDestroy(): void {
    // Nettoyer le blob URL pour éviter les fuites mémoire
    if (this.pdfPreviewUrl && this.pdfPreviewUrl.startsWith('blob:')) {
      window.URL.revokeObjectURL(this.pdfPreviewUrl);
    }
  }
}