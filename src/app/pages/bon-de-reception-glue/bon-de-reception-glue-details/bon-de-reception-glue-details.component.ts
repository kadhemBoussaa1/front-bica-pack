import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { BonDeReceptionGlueService } from '../../../services/bon-de-reception-glue.service';
import { BonDeReceptionGlueDTO } from '../../../models/bon-de-reception-glue';

@Component({
  selector: 'app-bon-de-reception-glue-details',
  templateUrl: './bon-de-reception-glue-details.component.html',
  styleUrl: './bon-de-reception-glue-details.component.scss'
})
export class BonDeReceptionGlueDetailsComponent implements OnInit, OnDestroy {
  id!: number;
  bonDeReception!: BonDeReceptionGlueDTO;
  loading = true;
  pdfPreviewUrl: string = '';

  constructor(
    private route: ActivatedRoute,
    private brService: BonDeReceptionGlueService,
    private router: Router,
    private messageService: MessageService
  ) { }

  ngOnInit(): void {
    this.id = Number(this.route.snapshot.paramMap.get('id'));
    this.loadData();
  }

  loadData(): void {
    this.loading = true;

    this.brService.getBonDeReceptionGlueById(this.id).subscribe({
      next: (br) => {
        if (!br.lignes) {
          br.lignes = [];
        }

        this.bonDeReception = br;

        this.loadPdf();

        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.messageService.add({
          severity: 'error',
          summary: 'Erreur',
          detail: 'Impossible de charger le Bon de Réception',
          life: 3000
        });
      }
    });
  }

  loadPdf(): void {
    this.brService.downloadPdf(this.id).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        this.pdfPreviewUrl = url;
      },
      error: (error) => {
        console.error('Error loading PDF:', error);
        this.pdfPreviewUrl = '';
        this.messageService.add({
          severity: 'warn',
          summary: 'Avertissement',
          detail: 'Impossible de charger le PDF',
          life: 3000
        });
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/pages/bon-de-reception-glue']);
  }

  ngOnDestroy(): void {
    if (this.pdfPreviewUrl && this.pdfPreviewUrl.startsWith('blob:')) {
      window.URL.revokeObjectURL(this.pdfPreviewUrl);
    }
  }

  downloadPdf(): void {
    this.brService.downloadPdf(this.id).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `bon_de_reception_glue_${this.id}.pdf`;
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
          detail: 'Impossible de télécharger le PDF',
          life: 3000
        });
      }
    });
  }
}
