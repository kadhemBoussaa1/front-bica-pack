import { Component, OnInit } from '@angular/core';
import { CommandeService } from 'src/app/services/commande.service';
import { MessageService } from 'primeng/api';
import { CommandeDTO } from 'src/app/models/CommandeDTO';

@Component({
  selector: 'app-export-planifie',
  templateUrl: './export-planifie.component.html',
  styleUrls: ['./export-planifie.component.scss'],
  providers: [MessageService]
})
export class ExportPlanifieComponent implements OnInit {

  rows: CommandeDTO[] = [];
  loading = false;

  constructor(
    private svc: CommandeService,
    private toast: MessageService
  ) {}

  ngOnInit(): void {
    this.loadData();
  }

  loadData() {
    this.loading = true;

    this.svc.getExportPlanifies().subscribe({
      next: data => {
        this.rows = data || [];
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.toast.add({ severity: 'error', summary: 'Erreur', detail: 'Chargement impossible' });
      }
    });
  }

  executerExport(id: number) {
    this.svc.updateExport(id, true).subscribe(() => {
      this.svc.updateExportStatus(id, 'EN_ATTENTE').subscribe(() => {
        this.toast.add({ severity: 'success', summary: 'Export exécuté', detail: 'Commande envoyée en exportation.' });
        this.loadData();
      });
    });
  }

  annulerPlanification(id: number) {
    this.svc.annulerPlanificationExport(id).subscribe(() => {
      this.toast.add({ severity: 'success', summary: 'Annulé', detail: 'Planification supprimée.' });
      this.loadData();
    });
  }
}