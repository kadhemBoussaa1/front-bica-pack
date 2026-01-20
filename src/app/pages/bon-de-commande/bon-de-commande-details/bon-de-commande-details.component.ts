import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { BonDeCommandeDTO, BonDeCommandeService } from 'src/app/services/bon-de-commande.service';
import { environment } from 'src/environments/environment.prod';

@Component({
  selector: 'app-bon-de-commande-details',
  templateUrl: './bon-de-commande-details.component.html',
  styleUrl: './bon-de-commande-details.component.scss'
})
export class BonDeCommandeDetailsComponent implements OnInit{
  id!: number;
  bon!: BonDeCommandeDTO;
  receptions: any[] = [];
  loading = true;
  pdfPreviewUrl: string=''
  constructor(
    private route: ActivatedRoute,
    private bcService: BonDeCommandeService,
    private router: Router,
    private messageService: MessageService
  ) {}

  ngOnInit(): void {
    this.id = Number(this.route.snapshot.paramMap.get('id'));
    this.loadData();
  }

 loadData(): void {
    this.loading = true;

    this.bcService.getBonDeCommandeById(this.id).subscribe({
      next: (bon) => {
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
        
        this.bon = bon;

        this.pdfPreviewUrl = `${environment.apiUrl}bon-de-commande/${this.id}/pdf`;

        // Bon de réception module has been removed
        // No longer loading associated receptions
        this.receptions = [];
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.messageService.add({
          severity: 'error',
          summary: 'Erreur',
          detail: 'Impossible de charger le Bon de Commande'
        });
      }
    });
  }

  navigateToBR(bonDeReceptionId?: number): void {
    if (bonDeReceptionId) {
      this.router.navigate(['/pages/bon-de-reception'], { 
        queryParams: { id: bonDeReceptionId } 
      });
    } else {
      this.router.navigate(['/pages/bon-de-reception']);
    }
  }

  goBack(): void {
    this.router.navigate(['/pages/bon-de-commande']);
  }
}
