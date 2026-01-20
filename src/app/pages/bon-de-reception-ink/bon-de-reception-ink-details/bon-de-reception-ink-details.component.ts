import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { BonDeReceptionInkDTO } from 'src/app/models/BonDeReceptionInk';
import { BonDeReceptionInkService } from 'src/app/services/bon-de-reception-ink.service';

@Component({
  selector: 'app-bon-de-reception-ink-details',
  templateUrl: './bon-de-reception-ink-details.component.html',
  styleUrl: './bon-de-reception-ink-details.component.scss'
})
export class BonDeReceptionInkDetailsComponent implements OnInit, OnDestroy {
  id!: number;
  bon!: BonDeReceptionInkDTO;
  loading = true;
  pdfPreviewUrl: string = '';

  constructor(
    private route: ActivatedRoute,
    private brService: BonDeReceptionInkService,
    private router: Router,
    private messageService: MessageService
  ) {}

  ngOnInit(): void {
    this.id = Number(this.route.snapshot.paramMap.get('id'));
    this.loadData();
  }

  loadData(): void {
    this.loading = true;

    this.brService.getBonDeReceptionInkById(this.id).subscribe({
      next: (bon) => {
        // Initialize lignes if null/undefined
        if (!bon.lignes) {
          bon.lignes = [];
        }
        
        this.bon = bon;

        // Charger le PDF via le service pour inclure les headers d'authentification
        this.loadPdf();

        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.messageService.add({
          severity: 'error',
          summary: 'Erreur',
          detail: 'Impossible de charger le Bon de Réception Ink'
        });
      }
    });
  }

  loadPdf(): void {
    this.brService.downloadPdf(this.id).subscribe({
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

  downloadPdf(): void {
    this.brService.downloadPdf(this.id).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `bon_de_reception_ink_${this.id}.pdf`;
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

  onPdfError(): void {
    console.error('Error loading PDF in iframe');
    this.messageService.add({
      severity: 'warn',
      summary: 'Avertissement',
      detail: 'Impossible de charger le PDF dans l\'aperçu. Essayez de le télécharger.',
      life: 5000
    });
  }

  navigateToBC(bonDeCommandeInkId?: number): void {
    if (bonDeCommandeInkId) {
      this.router.navigate(['/pages/bon-de-commande-ink', bonDeCommandeInkId]);
    } else {
      this.router.navigate(['/pages/bon-de-commande-ink']);
    }
  }

  goBack(): void {
    this.router.navigate(['/pages/bon-de-reception-ink']);
  }

  ngOnDestroy(): void {
    // Nettoyer le blob URL pour éviter les fuites mémoire
    if (this.pdfPreviewUrl && this.pdfPreviewUrl.startsWith('blob:')) {
      window.URL.revokeObjectURL(this.pdfPreviewUrl);
    }
  }
}
