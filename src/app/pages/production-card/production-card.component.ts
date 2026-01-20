import { Component, Input, OnChanges, OnInit } from '@angular/core';
import { ProductionApiService, ProductionDTO } from 'src/app/services/production-api.service';
import { ConfirmationService } from 'primeng/api';
import { formatDate } from '@angular/common';
import { User } from 'src/app/models/user';
import { AuthService } from 'src/app/services/auth.service';

@Component({
  selector: 'app-production-card',
  templateUrl: './production-card.component.html',
  styleUrls: ['./production-card.component.scss']
})
export class ProductionCardComponent implements OnChanges, OnInit {
  @Input() commandeId!: number;
  @Input() cible = 0;
  @Input() nombreDeColis: number = 0;
  @Input() prixColis: number = 0;

  private lastProductionDate: string | null = null;

  // KPIs
  total = 0;
  today = 0;
  remain = 0;
  progress = 0;

  // Période
  filterFrom!: Date;
  filterTo!: Date;
  activeTimeRange: '7' | '30' | '90' | 'YTD' | null = '30';

  // Dialog ajout
  addVisible = false;
  addModel: { date: Date | null; qty: number | null } = { date: new Date(), qty: 100 };

  // Dialog édition
  editVisible = false;
  editModel: { id?: number; date: Date | null; qty: number | null } = { 
    id: undefined, 
    date: null, 
    qty: null 
  };

  // Données
  private rows: ProductionDTO[] = [];

  user: User = new User();
  fullnameUser: string = '';

  constructor(
    private api: ProductionApiService, 
    private confirm: ConfirmationService, 
    private auth: AuthService
  ) {}

  ngOnInit(): void {
    this.getUser();
  }

  ngOnChanges(): void {
    const t = new Date();
    this.filterTo = new Date(t.getFullYear(), t.getMonth(), t.getDate());
    this.filterFrom = new Date(this.filterTo);
    this.filterFrom.setDate(this.filterTo.getDate() - 30);

    if (this.commandeId != null) this.refreshAll();
  }

  /* ===================================
     NOUVELLE MÉTHODE: DATE DU JOUR
     =================================== */
  getCurrentDate(): string {
    const today = new Date();
    return formatDate(today, 'dd MMM yyyy', 'fr-FR');
  }

  /* ===================================
     UTILITAIRES DATES
     =================================== */
  private toLocalDateString(date: Date | string | null | undefined): string | null {
    if (!date) return null;
    
    if (typeof date === 'string') {
      return date.substring(0, 10);
    }
    
    if (date instanceof Date) {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    }
    
    return null;
  }

  private toIso(d: Date): string {
    return formatDate(d, 'yyyy-MM-dd', 'en');
  }

  private isoToday(): string { 
    return this.toIso(new Date()); 
  }

  formatEntryDate(dateStr: string): string {
    if (!dateStr) return '';
    const date = new Date(dateStr + 'T00:00:00');
    return formatDate(date, 'dd MMM. yyyy, HH:mm', 'fr-FR');
  }

  /* ===================================
     GESTION CIBLE
     =================================== */
  get isCompleted(): boolean {
    return (this.cible ?? 0) > 0 && (this.total ?? 0) >= (this.cible ?? 0) - 1e-9;
  }

  /* ===================================
     TRI & CHARGEMENT
     =================================== */
  private sortRows(a: ProductionDTO, b: ProductionDTO): number {
    if (a.dateProduction < b.dateProduction) return 1;
    if (a.dateProduction > b.dateProduction) return -1;
    return (a.id ?? 0) - (b.id ?? 0);
  }

  private refreshAll(): void {
    const fromISO = this.toIso(this.filterFrom);
    const toISO = this.toIso(this.filterTo);

    this.api.listBetween(this.commandeId, fromISO, toISO).subscribe({
      next: rows => {
        this.rows = (rows ?? []).sort(this.sortRows.bind(this));

        const tISO = this.isoToday();
        this.today = this.rows
          .filter(r => r.dateProduction === tISO)
          .reduce((s, r) => s + (r.quantite || 0), 0);

        this.checkDateChange();
        this.api.notifyChanged(this.commandeId);
      },
      error: () => { 
        this.rows = []; 
        this.today = 0; 
      }
    });

    this.api.total(this.commandeId).subscribe({
      next: v => {
        this.total = v || 0;
        this.progress = this.cible > 0 ? Math.min(100, Math.round((this.total / this.cible) * 100)) : 0;
        this.remain = this.cible > 0 ? Math.max(0, this.cible - this.total) : 0;

        this.api.notifyChanged(this.commandeId);
      },
      error: () => { 
        this.total = 0; 
        this.progress = 0; 
        this.remain = 0; 
      }
    });
  }

  get displayedRows(): ProductionDTO[] {
    const fromISO = this.toIso(this.filterFrom);
    const toISO = this.toIso(this.filterTo);
    return (this.rows ?? [])
      .filter(r => r.dateProduction >= fromISO && r.dateProduction <= toISO)
      .sort(this.sortRows.bind(this));
  }

  /* ===================================
     FILTRES & PÉRIODE
     =================================== */
  onPeriodChange(): void { 
    this.activeTimeRange = null;
    this.refreshAll(); 
  }

  resetPeriod(): void {
    const t = new Date();
    this.filterTo = new Date(t.getFullYear(), t.getMonth(), t.getDate());
    this.filterFrom = new Date(this.filterTo);
    this.filterFrom.setDate(this.filterTo.getDate() - 30);
    this.activeTimeRange = '30';
    this.refreshAll();
  }

  quickRange(kind: '7' | '30' | '90' | 'YTD'): void {
    const t = new Date();
    const today = new Date(t.getFullYear(), t.getMonth(), t.getDate());
    this.filterTo = today;

    if (kind === 'YTD') {
      this.filterFrom = new Date(today.getFullYear(), 0, 1);
    } else {
      const days = Number(kind);
      this.filterFrom = new Date(today);
      this.filterFrom.setDate(today.getDate() - days + 1);
    }
    
    this.activeTimeRange = kind;
    this.refreshAll();
  }

  /* ===================================
     INDICATEURS
     =================================== */
  getEfficiency(): number {
    if (this.cible <= 0) return 0;
    return Math.min(100, Math.round((this.total / this.cible) * 100));
  }

  getAveragePerEntry(): number {
    if (!this.rows || this.rows.length === 0) return 0;
    const sum = this.rows.reduce((acc, r) => acc + (r.quantite || 0), 0);
    return Math.round(sum / this.rows.length);
  }

  /* ===================================
     CARD AUJOURD'HUI - EMOJI & MESSAGE
     =================================== */
  getTodayMood(): string {
    const qty = this.today;
    
    if (qty === 0) return 'sleep';
    if (qty < 5000) return 'angry';
    if (qty >= 5001 && qty <= 10000) return 'upset';
    if (qty >= 10001 && qty <= 15000) return 'neutral';
    if (qty >= 15001 && qty <= 20000) return 'happy';
    if (qty >= 20001 && qty <= 25999) return 'happy';
    if (qty >= 26000) return 'excited';
    
    return 'sleep';
  }

  /* ===================================
     PROGRESSION GLOBALE (CERCLE)
     =================================== */
  getProgressLevel(): string {
    if (this.progress === 0) return 'sleep';
    if (this.progress <= 19) return 'worried';
    if (this.progress <= 39) return 'neutral';
    if (this.progress <= 59) return 'slight-smile';
    if (this.progress <= 79) return 'happy';
    if (this.progress <= 99) return 'excited';
    return 'celebration';
  }

  getProgressEmoji(): string {
    if (this.progress === 0) return '😴';
    if (this.progress <= 19) return '😟';
    if (this.progress <= 39) return '😐';
    if (this.progress <= 59) return '🙂';
    if (this.progress <= 79) return '😊';
    if (this.progress <= 99) return '🤩';
    return '🎉';
  }

  getProgressText(): string {
    if (this.progress === 0) return "Let's get started!";
    if (this.progress <= 19) return 'Just beginning...';
    if (this.progress <= 39) return 'Making progress!';
    if (this.progress <= 59) return 'Halfway there!';
    if (this.progress <= 79) return 'Almost done!';
    if (this.progress <= 99) return 'So close!';
    return 'Completed!';
  }

  getProgressColor(): string {
    if (this.progress === 0) return '#E61515';
    if (this.progress <= 19) return '#ee7553ff';
    if (this.progress <= 39) return '#ed8936';
    if (this.progress <= 59) return '#f59e0b';
    if (this.progress <= 79) return '#71d299ff';
    if (this.progress <= 99) return '#2ecc70ff';
    return '#48bb78';
  }

  getProgressColorEnd(): string {
    if (this.progress === 0) return '#94a3b8';
    if (this.progress <= 19) return '#e53e3e';
    if (this.progress <= 39) return '#dd6b20';
    if (this.progress <= 59) return '#f59e0b';
    if (this.progress <= 79) return '#71d299ff';
    if (this.progress <= 99) return '#2ecc70ff';
    return '#38a169';
  }

  /* ===================================
     AJOUT
     =================================== */
  openAdd(): void {
    if (this.isCompleted) return;
    this.addModel = { date: new Date(), qty: 100 };
    this.addVisible = true;
  }

  canConfirmAdd(): boolean {
    const q = Number(this.addModel.qty || 0);
    return !!this.addModel.date && q > 0 && !this.isCompleted;
  }

  cancelAdd(): void { 
    this.addVisible = false; 
    this.resetAdd(); 
  }

  resetAdd(): void { 
    this.addModel = { date: new Date(), qty: 100 }; 
  }

  confirmAdd(): void {
    if (!this.canConfirmAdd()) return;

    const iso = this.toLocalDateString(this.addModel.date);
    if (!iso) return;

    const wanted = Math.max(0, Number(this.addModel.qty || 0));
    const allowed = Math.max(0, (this.cible || 0) - (this.total || 0));
    const q = this.cible > 0 ? Math.min(wanted, allowed) : wanted;

    const dto = { 
      commandeId: this.commandeId, 
      dateProduction: iso,
      quantite: q, 
      createdBy: this.fullnameUser 
    };

    this.api.create(this.commandeId, dto).subscribe({
      next: (created) => {
        this.addVisible = false;
        this.resetAdd();

        this.rows = [created, ...this.rows].sort(this.sortRows.bind(this));

        this.total = (this.total || 0) + (created.quantite || 0);
        this.progress = this.cible > 0 ? Math.min(100, Math.round((this.total / this.cible) * 100)) : 0;
        
        if (created.dateProduction === this.isoToday()) {
          this.today += created.quantite || 0;
          this.lastProductionDate = this.isoToday();
        }
        
        this.remain = this.cible > 0 ? Math.max(0, this.cible - this.total) : 0;
        
        this.api.notifyChanged(this.commandeId);
      }
    });
  }

  /* ===================================
     USER
     =================================== */
  getUser() {
    this.auth.getProfile().subscribe(res => {
      this.user = res;
      this.fullnameUser = this.user.firstname + ' ' + this.user.lastname;
    });
  }

  /* ===================================
     ÉDITION
     =================================== */
  openEdit(row: ProductionDTO): void {
    const dateObj = row.dateProduction ? new Date(row.dateProduction + 'T00:00:00') : null;
    
    this.editModel = { 
      id: row.id, 
      date: dateObj,
      qty: row.quantite 
    };
    this.editVisible = true;
  }

  canConfirmEdit(): boolean {
    const q = Number(this.editModel.qty || 0);
    return !!this.editModel.id && !!this.editModel.date && q >= 0;
  }

  cancelEdit(): void { 
    this.editVisible = false; 
    this.resetEdit(); 
  }

  resetEdit(): void { 
    this.editModel = { id: undefined, date: null, qty: null }; 
  }

  confirmEdit(): void {
    if (!this.canConfirmEdit()) return;

    const { id, date } = this.editModel;
    if (id == null || !date) return;

    const old = this.rows.find(r => r.id === id);
    if (!old) return;

    const oldQty = old.quantite || 0;
    const hasQtyChange = this.editModel.qty !== null && 
                         this.editModel.qty !== undefined &&
                         this.editModel.qty !== oldQty;

    let q = oldQty;

    if (hasQtyChange) {
      const wanted = Math.max(0, Number(this.editModel.qty));
      const allowedNew = this.cible > 0
        ? Math.max(0, this.cible - ((this.total || 0) - oldQty))
        : Number.MAX_SAFE_INTEGER;

      q = this.cible > 0 ? Math.min(wanted, allowedNew) : wanted;
    }

    const cleanDate = this.toLocalDateString(date);
    if (!cleanDate) return;

    const payload = {
      commandeId: this.commandeId,
      dateProduction: cleanDate,
      quantite: q,
      updatedBy: this.fullnameUser
    };

    this.api.update(this.commandeId, id, payload).subscribe({
      next: (updated) => {
        const filteredRows = this.rows.filter(r => r.id !== id);
        this.rows = [...filteredRows, updated].sort(this.sortRows.bind(this));

        const tISO = this.isoToday();
        this.today = this.rows
          .filter(r => r.dateProduction === tISO)
          .reduce((s, r) => s + (r.quantite || 0), 0);

        this.api.total(this.commandeId).subscribe({
          next: v => {
            this.total = v || 0;
            this.progress = this.cible > 0 
              ? Math.min(100, Math.round((this.total / this.cible) * 100)) 
              : 0;
            this.remain = this.cible > 0 
              ? Math.max(0, this.cible - this.total) 
              : 0;

            this.editVisible = false;
            this.resetEdit();
            this.api.notifyChanged(this.commandeId);
          },
          error: () => {
            this.total = (this.total - oldQty) + (updated.quantite || 0);
            this.progress = this.cible > 0
              ? Math.min(100, Math.round((this.total / this.cible) * 100))
              : 0;
            this.remain = this.cible > 0
              ? Math.max(0, this.cible - this.total)
              : 0;

            this.editVisible = false;
            this.resetEdit();
            this.api.notifyChanged(this.commandeId);
          }
        });
      }
    });
  }

  /* ===================================
     SUPPRESSION
     =================================== */
  deleteRow(row: ProductionDTO): void {
    if (row.id == null) return;

    this.confirm.confirm({
      header: 'Supprimer l\'entrée',
      message: `Êtes-vous sûr de vouloir supprimer cette entrée du ${this.formatEntryDate(row.dateProduction)} (${row.quantite || 0} unités) ?`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Oui, supprimer',
      rejectLabel: 'Annuler',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.api.remove(this.commandeId, row.id!).subscribe({
          next: () => {
            const wasToday = row.dateProduction === this.isoToday();

            this.rows = this.rows.filter(r => r.id !== row.id);
            this.total = (this.total || 0) - (row.quantite || 0);

            if (wasToday) {
              this.today = this.rows
                .filter(r => r.dateProduction === this.isoToday())
                .reduce((s, r) => s + (r.quantite || 0), 0);
            }

            this.progress = this.cible > 0 ? Math.min(100, Math.round((this.total / this.cible) * 100)) : 0;
            this.remain = this.cible > 0 ? Math.max(0, this.cible - this.total) : 0;
            
            this.api.notifyChanged(this.commandeId);
          }
        });
      }
    });
  }

  /* ===================================
     NOTIFICATION DU JOUR
     =================================== */
  shouldShowNotification(): boolean {
    const todayISO = this.isoToday();
    const hasTodayProduction = this.rows.some(r => r.dateProduction === todayISO);
    
    if (!hasTodayProduction) {
      return true;
    }
    
    if (this.lastProductionDate !== todayISO) {
      this.lastProductionDate = todayISO;
      return true;
    }
    
    return this.lastProductionDate === todayISO;
  }

  getTodayNotificationEmoji(): string {
    const qty = this.today;
    
     if (qty === 0) return '😴';  // Ajout pour pas de production
    if (qty < 5000) return '😡';
    if (qty >= 5000 && qty <= 10000) return '😠';
    if (qty >= 10001 && qty <= 15000) return '🤨';
    if (qty >= 15001 && qty <= 19500) return '😊';
    if (qty > 19500) return '🤩​';
    
    return '😴';
  }

  getTodayNotificationTitle(): string {
    const qty = this.today;
    
    if (qty === 0) return 'No production today';  // Ajout
    if (qty < 5000) return 'Production faible';
    if (qty >= 5000 && qty <= 10000) return 'Production insuffisante';
    if (qty >= 10001 && qty <= 15000) return 'Progression moyenne';
    if (qty >= 15001 && qty <= 19500) return 'Bonne progression';
    if (qty > 19500) return 'Excellent travail!';
    
    return 'Aucune production';
  }

  getTodayNotificationMessage(): string {
    const qty = this.today;
    
      if (qty === 0) {
    return "Il n'y a pas de production aujourd'hui";  // Ajout
  }
    
    if (qty < 5000) {
      return "Allez, on peut faire mieux! La quantité d'aujourd'hui est en dessous des attentes.";
    }
    
    if (qty >= 5000 && qty <= 10000) {
      return "Allez, Allez on peut faire mieux plus que ça! La quantité doit être améliorée.";
    }
    
    if (qty >= 10001 && qty <= 15000) {
      return "Moyenne progression, you can do more best. Continuez vos efforts!";
    }
    
    if (qty >= 15001 && qty <= 19500) {
      return "Bonne progression, Continuez comme ça! Vous êtes sur la bonne voie pour atteindre l'objectif.";
    }
    
    if (qty > 19500) {
      return "Excellent travail! Félicitations! Vous avez dépassé les attentes. Merci pour votre excellent travail!";
    }
    
    return "Commencez la production pour voir les statistiques.";
  }

  getTodayAlertLevel(): string {
    const qty = this.today;
    
    if (qty < 5000) return 'critical';
    if (qty >= 5000 && qty <= 15000) return 'warning';
    if (qty > 15000) return 'success';
    
    return 'warning';
  }

  private checkDateChange(): void {
    const todayISO = this.isoToday();
    
    if (this.lastProductionDate && this.lastProductionDate !== todayISO) {
      this.lastProductionDate = null;
    }
  }
}