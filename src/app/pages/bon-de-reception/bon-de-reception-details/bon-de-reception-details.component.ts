import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { BonDeReceptionService } from '../../../services/bon-de-reception.service';
import { BonDeReceptionDTO } from '../../../models/BonDeReception';

@Component({
  selector: 'app-bon-de-reception-details',
  templateUrl: './bon-de-reception-details.component.html',
  styleUrl: './bon-de-reception-details.component.scss'
})
export class BonDeReceptionDetailsComponent implements OnInit, OnDestroy {
  id!: number;
  bonDeReception!: BonDeReceptionDTO;
  loading = true;
  pdfPreviewUrl: string = '';

  constructor(
    private route: ActivatedRoute,
    private brService: BonDeReceptionService,
    private router: Router,
    private messageService: MessageService
  ) {}

  ngOnInit(): void {
    this.id = Number(this.route.snapshot.paramMap.get('id'));
    this.loadData();
  }

  loadData(): void {
    this.loading = true;

    this.brService.getBonDeReceptionById(this.id).subscribe({
      next: (br) => {
        // Initialize lignes if null/undefined
        if (!br.lignes) {
          br.lignes = [];
        }

        this.bonDeReception = br;

        // Load PDF via HttpClient to include authentication token
        this.loadPdf();

        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.messageService.add({
          severity: 'error',
          summary: 'Erreur',
          detail: 'Impossible de charger le Bon de Réception'
        });
      }
    });
  }

  loadPdf(): void {
    this.brService.downloadPdf(this.id).subscribe({
      next: (blob) => {
        // Create a Blob URL from the PDF blob
        const url = window.URL.createObjectURL(blob);
        this.pdfPreviewUrl = url;
      },
      error: (error) => {
        console.error('Error loading PDF:', error);
        this.pdfPreviewUrl = '';
        this.messageService.add({
          severity: 'warn',
          summary: 'Avertissement',
          detail: 'Impossible de charger le PDF'
        });
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/pages/bon-de-reception']);
  }

  ngOnDestroy(): void {
    // Clean up blob URL to prevent memory leaks
    if (this.pdfPreviewUrl && this.pdfPreviewUrl.startsWith('blob:')) {
      window.URL.revokeObjectURL(this.pdfPreviewUrl);
    }
  }

  downloadPdf(): void {
    this.brService.downloadPdf(this.id).subscribe({
      next: (blob) => {
        // Create a download link
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `bon_de_reception_${this.id}.pdf`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
      },
      error: (error) => {
        console.error('Error downloading PDF:', error);
        this.messageService.add({
          severity: 'error',
          summary: 'Erreur',
          detail: 'Impossible de télécharger le PDF'
        });
      }
    });
  }

}
