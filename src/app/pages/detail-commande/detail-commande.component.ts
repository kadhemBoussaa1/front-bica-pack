import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ConfirmationService, ConfirmEventType, MessageService } from 'primeng/api';
import { AutoCompleteCompleteEvent } from 'primeng/autocomplete';
import { Client } from 'src/app/models/client';
import { CommandeDTO } from 'src/app/models/CommandeDTO';
import { RouleauImport } from 'src/app/models/import';
import { Marque } from 'src/app/models/marque';
import { User } from 'src/app/models/user';
import { ApiService } from 'src/app/services/api.service';
import { AuthService } from 'src/app/services/auth.service';
import { CommandeService } from 'src/app/services/commande.service';
import { ImportService } from 'src/app/services/import.service';
import { ProduitService } from 'src/app/services/produit.service';

type Allocation = {
  id: number;
  rouleauId: number | string;
  poidsReserve: number;
  etat: 'RESERVED' | 'CONSUMED' | 'CANCELED';
  dateAllocation?: string;
  dateConsommation?: string;
  dateAnnulation?: string;
};

type PieceJointe = { name: string; size: number; type: string; url: string };

@Component({
  selector: 'app-detail-commande',
  templateUrl: './detail-commande.component.html',
  styleUrls: ['./detail-commande.component.scss', '../style-tab.scss'],

  providers: [MessageService ,ConfirmationService]

})
export class DetailCommandeComponent implements OnInit {
  loading = true;
  notFound = false;
  commande?: CommandeDTO;
  qrValue = '';
  produits: any[] = [];
  fromRoute: string | null = null; // Store the route we came from

  // Image & upload
  uploading = false;
  uploading2 = false;
  uploading3 = false;
  uploading4 = false;
  cacheBust: number | null = null;
    activeImage: number = 1;  // 👈 AJOUTEZ CETTE LIGNE


  // Flags UI
  hasPoigner = false;
  hasSoufflet = false;
  viewMode: 'details' | 'production' = 'details';
  switch(mode: 'details' | 'production') { this.viewMode = mode; }


  
  // Vars temporaires (édition sans sauvegarder)
  poidsPoignerTmp: number | null = 0;
  souffletTmp: number | null = 0;
  pliLTmp: number = 1;
  pliWTmp: number = 0;
  pliError: string | null = null;

  grammage = 80; // g/m²
  pieces: PieceJointe[] = [];

  // Rouleaux / réservations
  rouleaux: RouleauImport[] = [];
  allocations: Allocation[] = [];
  formAlloc: { rouleauId: number | null; poids: number | null } = { rouleauId: null, poids: null };

  private localAllocs: Allocation[] = [];
 commandeId : any ; 
  user ?: User = new User() ; 
  produitsUtilises: { nom: string, prix: number }[] = [];
  nouveauProduit: { nom: string, prix: number } = { nom: '', prix: null };

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private svc: CommandeService,private authService : AuthService, 
    private produitService: ProduitService,private apiService : ApiService, 
    private importService: ImportService,
    private toast: MessageService, private confirmationService : ConfirmationService
  ) {}

  /** Normalise tout ce que le back peut renvoyer en 'FOND_V' | 'FOND_CARRE' */
  private normalizeTypeSac(t: any): 'FOND_V' | 'FOND_CARRE' {
    const v = (t ?? '').toString().trim().toUpperCase();
    if (v === 'FOND_CARRE' || v.includes('CARR')) return 'FOND_CARRE';
    if (v === 'FOND V' || v === 'V') return 'FOND_V';
    return v === 'FOND_V' ? 'FOND_V' : 'FOND_V'; // défaut
  }

  ngOnInit(): void {
    this.commandeId = this.route.snapshot.paramMap.get('id'); 
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!id) { 
      this.notFound = true; 
      this.loading = false; 
      return; 
    } 

    this.getUser() ; 
    this.getAllClients() ; 

    // Get the 'from' query parameter to know where we came from
    this.fromRoute = this.route.snapshot.queryParamMap.get('from');

    const initialView = this.route.snapshot.queryParamMap.get('view');
    if (initialView === 'production') this.viewMode = 'production';
      
    // Récupérer la commande
    this.svc.getById(id).subscribe({
      next: (cmd) => {
        this.commande = cmd;

        // ⬇️ normaliser le type venant du back
        (this.commande as any).typeSac = this.normalizeTypeSac((cmd as any).typeSac);
        
        // Debug: log what we receive from backend on page load
        console.log('ngOnInit - Received from backend - poidsPoigner:', cmd.poidsPoigner, 'type:', typeof cmd.poidsPoigner);
        
        // 🔧 WORKAROUND: Restore price values from localStorage if backend returned 0
        const storageKey = `commande_${id}_price_values`;
        const storedValues = localStorage.getItem(storageKey);
        
        if (storedValues) {
          try {
            const preserved = JSON.parse(storedValues);
            console.log('🔧 WORKAROUND: Found preserved price values:', preserved);
            
            // Check if backend returned 0 values (indicating they weren't persisted)
            if ((preserved.prixKilo && preserved.prixKilo > 0 && (cmd.prixKilo === 0 || cmd.prixKilo === null)) ||
                (preserved.marge && preserved.marge > 0 && (cmd.marge === 0 || cmd.marge === null)) ||
                (preserved.tauxPerte && preserved.tauxPerte > 0 && (cmd.tauxPerte === 0 || cmd.tauxPerte === null)) ||
                (preserved.prixCarton && preserved.prixCarton > 0 && (cmd.prixCarton === 0 || cmd.prixCarton === null)) ||
                (preserved.prixTransport && preserved.prixTransport > 0 && (cmd.prixTransport === 0 || cmd.prixTransport === null))) {
              
              console.log('⚠️ Backend returned 0 values, restoring from localStorage...');
              
              // Restore values from localStorage
              this.commande.prixKilo = preserved.prixKilo ?? this.commande.prixKilo;
              this.commande.marge = preserved.marge ?? this.commande.marge;
              this.commande.tauxPerte = preserved.tauxPerte ?? this.commande.tauxPerte;
              this.commande.prixCarton = preserved.prixCarton ?? this.commande.prixCarton;
              this.commande.prixTransport = preserved.prixTransport ?? this.commande.prixTransport;
              this.commande.margeColis = preserved.margeColis ?? this.commande.margeColis;
              
              console.log('✅ Restored values:', {
                prixKilo: this.commande.prixKilo,
                marge: this.commande.marge,
                tauxPerte: this.commande.tauxPerte,
                prixCarton: this.commande.prixCarton,
                prixTransport: this.commande.prixTransport
              });
            }
          } catch (e) {
            console.error('Error parsing stored price values:', e);
          }
        }
        
        this.syncOptionsFromCommande(cmd);

        this.qrValue = `${location.origin}/pages/detail-commande/${id}`;

        // Initialiser les dimensions (plis, etc.)
        this.pliLTmp = (cmd as any).plilongueur ?? 1;
        this.pliWTmp = (cmd as any).plilargeur  ?? 0;

        // Always recalculate all prices based on loaded data
        // This ensures calculated values are consistent with current inputs
        // and handles cases where backend didn't return calculated values
        setTimeout(() => this.recalculatePrices(), 0);

        // Récupérer les produits associés à la commande
        this.loadProduits(id);

        // Récupérer les rouleaux compatibles
        this.getRouleaux();

        // Allocations (serveur + locales)
        this.localAllocs = this.loadLocalAllocations(id);
        this.reloadAllocations();

        this.loading = false;

        // Si en mode production, faire défiler la page vers le bas
        if (this.viewMode === 'production') {
          setTimeout(() => {
            document.getElementById('productionTop')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          });
        }
      },
      error: () => { 
        this.notFound = true; 
        this.loading = false; 
      }
    });
  }
  client: Client = new Client();
    clientDialogCreate: boolean = false;
    clients: Client[] = [];
    selectedClients: Client[] = [];
       submittedClient: boolean = false;
    filteredClient: Client[] = [];
        /// marques
    marque: Marque = new Marque();
    marqueDialogCreate: boolean = false;
    marqueDialogUpdate: boolean = false;
    deleteMarqueDialog: boolean = false;
    deleteMarquesDialog: boolean = false;
    marques: Marque[] = [];
    selectedMarques: Marque[] = [];
    filteredMarques: Marque[] = [];
    submittedMarque: boolean = false;
      getAllClients() {
        this.apiService.getAllClients().subscribe((res) => {
            this.clients = res;
        });
    }
    saveClient() {
        this.submittedClient = true;

        if (this.client.name?.trim()) {
            // Create new client
            this.clients.push(this.client);
            this.client.createdBy =
                this.user?.firstname + ' ' + this.user?.lastname;
            this.apiService.addClient(this.client).subscribe(
                (res) => {
                    this.toast.add({
                        severity: 'success',
                        summary: 'Successful',
                        detail: 'Client Created',
                        life: 3000,
                    });
                    this.getAllClients();
                    this.commande.client=res ; 
                    this.clientDialogCreate = false;
                    this.resetClient();
                },
                (error) => {
                    alert(error.message);
                }
            );
            this.clients = [...this.clients];
        }
    }
    // saveMarque() {
    //     this.submittedMarque = true;

    //     if (this.marque.nom?.trim()) {
    //         // Create new client
    //         if (this.commande.client) {
    //             this.commande?.client.marques.push(this.marque);
    //             // this.marque.createdBy= this.user?.firstname + ' '+this.user?.lastname ;
    //             this.apiService
    //                 .addMarqueToClient(this.marque, this.commande?.client.id)
    //                 .subscribe(
    //                     (res) => {
    //                         this.toast.add({
    //                             severity: 'success',
    //                             summary: 'Successful',
    //                             detail: 'Marque Created',
    //                             life: 3000,
    //                         });
    //                         this.getMarquesByClient(this.commande?.client.id);
    //                         this.marqueDialogCreate = false;
    //                         this.resetMarque();
    //                     },
    //                     (error) => {
    //                         alert(error.message);
    //                     }
    //                 );
    //             this.commande.client.marques = [
    //                 ...this.commande.client.marques,
    //             ];
    //         }
    //     }
    // }

    resetClient() {
        this.client = {
            id: 0,
            name: '',
            matFiscale: '',
            createdBy: '',
            dateCreation: new Date(),
        };
    }
    resetMarque() {
        this.marque = {
            id: 0,
            nom: '',
        };
    }

    filterClient(event: AutoCompleteCompleteEvent) {
        let filtered: any[] = [];
        let query = event.query;
        this.getClients();
        for (let i = 0; i < (this.clients as any[]).length; i++) {
            let client = (this.clients as any[])[i];
            if (client.name.toLowerCase().indexOf(query.toLowerCase()) == 0) {
                filtered.push(client);
            }
        }

        this.filteredClient = filtered;
    }
        getClients() {
        this.apiService.getAllClients().subscribe((res) => {
            this.clients = res;

            // //console.log(this.clients);
        });
    }
    filterMarque(event: AutoCompleteCompleteEvent, clientId: number) {
        let filtered: any[] = [];
        let query = event.query;

        for (
            let i = 0;
            i < (this.commande?.client?.marques as any[]).length;
            i++
        ) {
            let marque = (this.commande?.client?.marques as any[])[i];
            if (marque?.nom.toLowerCase().indexOf(query.toLowerCase()) == 0) {
                filtered.push(marque);
            }
        }

        this.filteredMarques = filtered;
    }

   hideDialogClient() {
        this.clientDialogCreate = false;
        this.submittedClient = false;
    }
        openNewClient() {
        this.client = {
            id: 0,
            name: '',
            matFiscale: '',
            createdBy: '',
            dateCreation: new Date(),
        };
        this.submittedClient = false;
        this.clientDialogCreate = true;
    }
    getUser(){
      this.authService.getProfile().subscribe(res=>{
        this.user = res ; 
      })
    }
    openNewMarque() {
        this.marque = {
            id: 0,
            nom: '',
        };
        this.submittedMarque = false;
        this.marqueDialogCreate = true;
    }
  // Méthode pour charger les produits associés à la commande
loadProduits(commandeId: number): void {
  this.produitService.getProduitsByCommande(commandeId).subscribe({
    next: (produits) => {
      // Tri alphabétique par nom
      this.produits = produits.sort((a, b) => {
        const nameA = a.nom.toUpperCase(); // pour ignorer la casse
        const nameB = b.nom.toUpperCase();
        if (nameA < nameB) return -1;
        if (nameA > nameB) return 1;
        return 0;
      });
    },
    error: (err) => {
      console.error('Erreur lors de la récupération des produits', err);
    }
  });
}

confirmDeleteProduit(produitId: number): void {
  this.confirmationService.confirm({
    message: 'Voulez-vous vraiment supprimer ce produit ?',
    header: 'Confirmation',
    icon: 'pi pi-exclamation-triangle',
    accept: () => {
      this.deleteProduit(produitId);  // appelle ta méthode de suppression réelle
    },
    reject: (type) => {
      if (type === ConfirmEventType.REJECT) {
        this.toast.add({ severity: 'info', summary: 'Annulé', detail: 'La suppression a été annulée' });
      }
    }
  });
}

  getCommandeById(): void {
    this.svc.getById(this.commandeId).subscribe({
      next: (cmd) => {
        this.commande = cmd;

        // ⬇️ normaliser le type venant du back
        (this.commande as any).typeSac = this.normalizeTypeSac((cmd as any).typeSac);
        
        // Debug: log what we receive from backend in getCommandeById
        console.log('getCommandeById - Received from backend - poidsPoigner:', cmd.poidsPoigner, 'type:', typeof cmd.poidsPoigner);
        
        // 🔧 WORKAROUND: Restore price values from localStorage if backend returned 0
        const storageKey = `commande_${this.commandeId}_price_values`;
        const storedValues = localStorage.getItem(storageKey);
        
        if (storedValues) {
          try {
            const preserved = JSON.parse(storedValues);
            if ((preserved.prixKilo && preserved.prixKilo > 0 && (cmd.prixKilo === 0 || cmd.prixKilo === null)) ||
                (preserved.marge && preserved.marge > 0 && (cmd.marge === 0 || cmd.marge === null)) ||
                (preserved.tauxPerte && preserved.tauxPerte > 0 && (cmd.tauxPerte === 0 || cmd.tauxPerte === null)) ||
                (preserved.prixCarton && preserved.prixCarton > 0 && (cmd.prixCarton === 0 || cmd.prixCarton === null)) ||
                (preserved.prixTransport && preserved.prixTransport > 0 && (cmd.prixTransport === 0 || cmd.prixTransport === null))) {
              
              // Restore values
              this.commande.prixKilo = preserved.prixKilo ?? this.commande.prixKilo;
              this.commande.marge = preserved.marge ?? this.commande.marge;
              this.commande.tauxPerte = preserved.tauxPerte ?? this.commande.tauxPerte;
              this.commande.prixCarton = preserved.prixCarton ?? this.commande.prixCarton;
              this.commande.prixTransport = preserved.prixTransport ?? this.commande.prixTransport;
              this.commande.margeColis = preserved.margeColis ?? this.commande.margeColis;
            }
          } catch (e) {
            console.error('Error parsing stored price values in getCommandeById:', e);
          }
        }
        
        this.syncOptionsFromCommande(cmd);
        this.qrValue = `${location.origin}/pages/detail-commande/${this.commandeId}`;

        // init plis (on lit directement les champs du back)
        this.pliLTmp = (cmd as any).plilongueur ?? 1;
        this.pliWTmp = (cmd as any).plilargeur  ?? 0;

        // copies temporaires
        this.poidsPoignerTmp = Number(cmd.poidsPoigner) || 0;
        this.souffletTmp     = Number(cmd.soufflet)     || 0;

        // Always recalculate all prices based on loaded data
        // This ensures calculated values are consistent with current inputs
        setTimeout(() => this.recalculatePrices(), 0);

        // Rouleaux compatibles
        this.getRouleaux();

        // Allocations (serveur + locales)
        this.localAllocs = this.loadLocalAllocations(this.commandeId);
        console.log(this.localAllocs)
        this.reloadAllocations();

        // Récupérer les produits associés à cette commande
        this.loadProduits(this.commandeId);

        this.loading = false;
        if (this.viewMode === 'production') {
          setTimeout(() => {
            document.getElementById('productionTop')
              ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          });
        }
      },
      error: () => { this.notFound = true; this.loading = false; }
    });
  }

 

  // =================== Image (upload + cache-bust) ===================
  onPickImage(evt: Event, commandeId: number): void {
    const input = evt.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    const maxMb = 10;
    if (file.size > maxMb * 1024 * 1024) {
      this.toast.add({ severity: 'warn', summary: 'Fichier trop volumineux', detail: `Max ${maxMb} Mo` });
      input.value = '';
      return;
    }

    this.uploading = true;
    this.svc.uploadImage(commandeId, file).subscribe({
      next: () => {
        this.toast.add({ severity: 'success', summary: 'Image', detail: 'Image téléversée' });
        this.cacheBust = Date.now();
        this.uploading = false;
        this.reload();
        input.value = '';
      },
      error: () => {
        this.toast.add({ severity: 'error', summary: 'Échec', detail: 'Upload échoué' });
        this.uploading = false;
        input.value = '';
      }
    });
  }
  onPickImage2(evt: Event, commandeId: number): void {
    const input = evt.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    const maxMb = 10;
    if (file.size > maxMb * 1024 * 1024) {
      this.toast.add({ severity: 'warn', summary: 'Fichier trop volumineux', detail: `Max ${maxMb} Mo` });
      input.value = '';
      return;
    }

    this.uploading2 = true;
    this.svc.uploadImage2(commandeId, file).subscribe({
      next: () => {
        this.toast.add({ severity: 'success', summary: 'Image', detail: 'Image téléversée' });
        this.cacheBust = Date.now();
        this.uploading2 = false;
        this.reload();
        input.value = '';
      },
      error: () => {
        this.toast.add({ severity: 'error', summary: 'Échec', detail: 'Upload échoué' });
        this.uploading2 = false;
        input.value = '';
      }
    });
  }
  onPickImage3(evt: Event, commandeId: number): void {
    const input = evt.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    const maxMb = 10;
    if (file.size > maxMb * 1024 * 1024) {
      this.toast.add({ severity: 'warn', summary: 'Fichier trop volumineux', detail: `Max ${maxMb} Mo` });
      input.value = '';
      return;
    }

    this.uploading3 = true;
    this.svc.uploadImage3(commandeId, file).subscribe({
      next: () => {
        this.toast.add({ severity: 'success', summary: 'Image', detail: 'Image téléversée' });
        this.cacheBust = Date.now();
        this.uploading3 = false;
        this.reload();
        input.value = '';
      },
      error: () => {
        this.toast.add({ severity: 'error', summary: 'Échec', detail: 'Upload échoué' });
        this.uploading3 = false;
        input.value = '';
      }
    });
  }
  onPickImage4(evt: Event, commandeId: number): void {
    const input = evt.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    const maxMb = 10;
    if (file.size > maxMb * 1024 * 1024) {
      this.toast.add({ severity: 'warn', summary: 'Fichier trop volumineux', detail: `Max ${maxMb} Mo` });
      input.value = '';
      return;
    }

    this.uploading4 = true;
    this.svc.uploadImage4(commandeId, file).subscribe({
      next: () => {
        this.toast.add({ severity: 'success', summary: 'Image', detail: 'Image téléversée' });
        this.cacheBust = Date.now();
        this.uploading4 = false;
        this.reload();
        input.value = '';
      },
      error: () => {
        this.toast.add({ severity: 'error', summary: 'Échec', detail: 'Upload échoué' });
        this.uploading4 = false;
        input.value = '';
      }
    });
  }
  // =================== Options (Poignée / Soufflet) ===================
  togglePoigner(): void {}
  toggleSoufflet(): void {}

  onPoignerChange(checked: boolean): void {
  this.hasPoigner = checked;

  if (!checked) {
    // Clear the temporary weight
    this.poidsPoignerTmp = 0;

    // Also clear it in the commande object
    if (this.commande) {
      this.commande.poidsPoigner = 0;
      this.commande.colle2Quantite = 0;
      this.commande.colle2PrixTotal = 0;
    }
  } else {
    // When checking, initialize with a default value if needed
    if (this.poidsPoignerTmp === 0 && this.commande) {
      this.poidsPoignerTmp = this.commande.poidsPoigner || 0;
    }
  }
  
  // Recalculate prices when poignée state changes
  this.recalculatePrices();
}

  validateLargeurPli(val: number | null | undefined): void {
    const v = val ?? 0;
    this.pliError = null;
    if (v < 0) { this.pliLTmp = 0; this.pliError = 'Le pli ne peut pas être négatif.'; return; }
    const max = 5;
    if (v > max) { this.pliLTmp = max; this.pliError = `Le pli ne doit pas dépasser ${max.toFixed(2)} cm.`; }
  }

  onSouffletChange(checked: boolean): void { this.hasSoufflet = checked; }

  // =================== Sauvegardes ===================
  private toNum(v: any, fallback = 0): number {
    // Handle null and undefined explicitly
    if (v === null || v === undefined) return fallback;
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  }
  
  // Helper to preserve null values for optional fields (don't convert to 0 if user didn't enter anything)
  private toNumOrNull(v: any): number | null {
    if (v === null || v === undefined || v === '') return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  }
  private toClientDTO(client ?: Client):any{
    if ( client?.id){
      return client; 
    }else{
      return null; 
    }
  }
 private viewToApiPayload(view: CommandeDTO): CommandeDTO {
  // Normalize typeSac from view or current commande
  const typeSac = this.normalizeTypeSac(
    ((view as any)?.typeSac) || ((this.commande as any)?.typeSac)
  );

  // Source of truth for poignée
  const hasPoignee = this.hasPoigner === true;
  
  // Debug: log what we're about to send
  console.log('viewToApiPayload - hasPoigner:', this.hasPoigner, 'hasPoignee:', hasPoignee, 'view.poidsPoigner:', view.poidsPoigner);

  return {
    id: view.id,

    numeroCommande: (view.numeroCommande || '').trim(),

    // ==========================
    // Quantités & dimensions
    // ==========================
    quantite: this.toNum(view.quantite, 0),
    largeur: this.toNum(view.largeur, 0),
    longueur: this.toNum(view.longueur, 0),
    grammage: this.toNum(view.grammage, 0),

    // Soufflet (cleared if unchecked)
    soufflet: this.hasSoufflet
      ? this.toNum(view.soufflet, 0)
      : 0,

    // ==========================
    // Poignée (🔥 FIXED)
    // ==========================
    poidsPoigner: hasPoignee
      ? this.toNum(view.poidsPoigner, 0)
      : 0,

    // ==========================
    // Prix matière & marges
    // ==========================
    // For price fields, preserve the actual number value or convert to number
    // Use 0 as fallback only if the value is truly missing
    prixKilo: (view.prixKilo !== null && view.prixKilo !== undefined) 
      ? (typeof view.prixKilo === 'number' ? view.prixKilo : this.toNum(view.prixKilo, 0))
      : 0,
    marge: (view.marge !== null && view.marge !== undefined) 
      ? (typeof view.marge === 'number' ? view.marge : this.toNum(view.marge, 0))
      : 0,
    tauxPerte: (view.tauxPerte !== null && view.tauxPerte !== undefined) 
      ? (typeof view.tauxPerte === 'number' ? view.tauxPerte : this.toNum(view.tauxPerte, 0))
      : 0,

    // ==========================
    // Colisage
    // ==========================
    colisageParkilo: view.colisageParkilo,
    kiloParColis: this.toNum(view.kiloParColis, 0),
    nombreDePieceParColis: this.toNum(view.nombreDePieceParColis, 0),

    prixCarton: (view.prixCarton !== null && view.prixCarton !== undefined) 
      ? (typeof view.prixCarton === 'number' ? view.prixCarton : this.toNum(view.prixCarton, 0))
      : 0,
    prixTransport: (view.prixTransport !== null && view.prixTransport !== undefined) 
      ? (typeof view.prixTransport === 'number' ? view.prixTransport : this.toNum(view.prixTransport, 0))
      : 0,
    margeColis: (view.margeColis !== null && view.margeColis !== undefined) 
      ? (typeof view.margeColis === 'number' ? view.margeColis : this.toNum(view.margeColis, 0))
      : 0,

    // ==========================
    // Colles
    // ==========================
    colle1Quantite: this.toNum(view.colle1Quantite, 0),
    colle1PrixTotal: this.toNum(view.colle1PrixTotal, 0),

    // 🔥 CRITICAL FIX: Colle 2 cleared when no poignée
    colle2Quantite: hasPoignee
      ? this.toNum(view.colle2Quantite, 0)
      : 0,

    colle2PrixTotal: hasPoignee
      ? this.toNum(view.colle2PrixTotal, 0)
      : 0,

    // ==========================
    // Vente
    // ==========================
    prixColisClient: this.toNum(view.prixColisClient, 0),
    prixVente: this.toNum(view.prixVente, 0),
    nbPieceColisClient: this.toNum(view.nbPieceColisClient, 0),

    // ==========================
    // Type & plis
    // ==========================
    typeSac,
    plilongueur: this.toNum(this.pliLTmp, 0),
    plilargeur: this.toNum(this.pliWTmp, 0),

    // ==========================
    // Meta
    // ==========================
    description: (view.description ?? '').trim(),
    client: this.toClientDTO(view.client),

    // ==========================
    // Stock (passed through)
    // ==========================
    poidsNecessaire: view.poidsNecessaire,
    poidsReserve: view.poidsReserve,
    poidsConsomme: view.poidsConsomme,

    imageSac: view.imageSac
  };
}

  saveDimensions(): void {
    if (!this.commande?.id) return;
    const payload = this.viewToApiPayload(this.commande);
    this.svc.update(payload).subscribe({
      next: () => this.toast.add({ severity: 'success', summary: 'Enregistré', detail: 'Dimensions mises à jour' }),
      error: () => this.toast.add({ severity: 'error', summary: 'Erreur', detail: 'Échec de la mise à jour' })
    });
  }


kiloToPiece(c: CommandeDTO) {
  if (!c) return;

  const poidsUnitaire = this.calculPoidsTotal(c); // en grammes ou kg selon ton calcul

  if ((c.kiloParColis ?? 0) > 0 && poidsUnitaire > 0) {
    // nombre de pièces par colis = poids total du colis / poids unitaire d’une pièce
    c.nombreDePieceParColis = (c.kiloParColis*1000) / poidsUnitaire;
  } else {
    c.nombreDePieceParColis = 0;
  }
}



  updateProduit(prod: any) {
    // On envoie seulement les champs à jour
    const updated = { id : prod.id , nom: prod.nom, prix: prod.prix };
    this.produitService.updateProduit(this.commandeId, updated).subscribe({
      next: () => {
        console.log('Produit mis à jour avec succès');
      },
      error: (err) => {
        console.error('Erreur lors de la mise à jour du produit', err);
      }
    });
  }

  saveCommande(): void {
  if (!this.commande?.id) return;

  if (!this.commande.numeroCommande?.trim()) {
    this.toast.add({ severity: 'warn', summary: 'Champs requis', detail: 'N° commande obligatoire' });
    return;
  }
  if ((this.commande.quantite ?? 0) <= 0 ||
      (this.commande.largeur  ?? 0) <= 0 ||
      (this.commande.longueur ?? 0) <= 0 ||
      (this.commande.grammage ?? 0) <= 0) {
    this.toast.add({ severity: 'warn', summary: 'Vérifier', detail: 'Quantité et dimensions' });
    return;
  }

  // Recalculate all prices before saving to ensure they're up to date
  this.recalculatePrices();

  // Debug: Log the commande values before creating payload
  console.log('=== BEFORE SAVE - COMMANDE VALUES ===');
  console.log('Raw this.commande object:', this.commande);
  console.log('  prixKilo:', this.commande.prixKilo, 'type:', typeof this.commande.prixKilo, 'isNaN:', isNaN(Number(this.commande.prixKilo)));
  console.log('  marge:', this.commande.marge, 'type:', typeof this.commande.marge, 'isNaN:', isNaN(Number(this.commande.marge)));
  console.log('  tauxPerte:', this.commande.tauxPerte, 'type:', typeof this.commande.tauxPerte, 'isNaN:', isNaN(Number(this.commande.tauxPerte)));
  console.log('  prixCarton:', this.commande.prixCarton, 'type:', typeof this.commande.prixCarton, 'isNaN:', isNaN(Number(this.commande.prixCarton)));
  console.log('  prixTransport:', this.commande.prixTransport, 'type:', typeof this.commande.prixTransport, 'isNaN:', isNaN(Number(this.commande.prixTransport)));
  
  // Check if values are actually numbers (not null/undefined/empty)
  const hasValidPrixKilo = this.commande.prixKilo !== null && this.commande.prixKilo !== undefined && !isNaN(Number(this.commande.prixKilo));
  const hasValidMarge = this.commande.marge !== null && this.commande.marge !== undefined && !isNaN(Number(this.commande.marge));
  const hasValidTauxPerte = this.commande.tauxPerte !== null && this.commande.tauxPerte !== undefined && !isNaN(Number(this.commande.tauxPerte));
  const hasValidPrixCarton = this.commande.prixCarton !== null && this.commande.prixCarton !== undefined && !isNaN(Number(this.commande.prixCarton));
  const hasValidPrixTransport = this.commande.prixTransport !== null && this.commande.prixTransport !== undefined && !isNaN(Number(this.commande.prixTransport));
  
  console.log('Validation check:');
  console.log('  prixKilo valid:', hasValidPrixKilo, 'value:', this.commande.prixKilo);
  console.log('  marge valid:', hasValidMarge, 'value:', this.commande.marge);
  console.log('  tauxPerte valid:', hasValidTauxPerte, 'value:', this.commande.tauxPerte);
  console.log('  prixCarton valid:', hasValidPrixCarton, 'value:', this.commande.prixCarton);
  console.log('  prixTransport valid:', hasValidPrixTransport, 'value:', this.commande.prixTransport);

  // Create payload - spread operator preserves all fields from commande
  // We explicitly set only the fields that need special handling
  const commandeAEnvoyer: CommandeDTO = {
    ...this.commande,
    poidsPoigner: this.hasPoigner ? this.toNum(this.poidsPoignerTmp, 0) : 0,
    soufflet:     this.hasSoufflet ? this.toNum(this.souffletTmp, 0)     : 0,
    // Price fields should already be in this.commande from the form binding
    // Just ensure they're explicitly included (don't override with ?? 0 here)
    prixKilo: this.commande.prixKilo,
    marge: this.commande.marge,
    tauxPerte: this.commande.tauxPerte,
    prixCarton: this.commande.prixCarton,
    prixTransport: this.commande.prixTransport,
    margeColis: this.commande.margeColis,
    nombreDePieceParColis: this.commande.nombreDePieceParColis
  };

  const payload = this.viewToApiPayload(commandeAEnvoyer);
  
  // 🔍 DETAILED DEBUG LOGGING
  console.log('=== PAYLOAD DEBUG ===');
  console.log('Raw commandeAEnvoyer:', JSON.stringify(commandeAEnvoyer, null, 2));
  console.log('Payload prixKilo:', payload.prixKilo, 'type:', typeof payload.prixKilo);
  console.log('Payload marge:', payload.marge, 'type:', typeof payload.marge);
  console.log('Payload tauxPerte:', payload.tauxPerte, 'type:', typeof payload.tauxPerte);
  console.log('Payload prixCarton:', payload.prixCarton, 'type:', typeof payload.prixCarton);
  console.log('Payload prixTransport:', payload.prixTransport, 'type:', typeof payload.prixTransport);
  console.log('Payload margeColis:', payload.margeColis, 'type:', typeof payload.margeColis);
  console.log('Full payload to send:', JSON.stringify(payload, null, 2));

  // 🔧 WORKAROUND: Store price values in localStorage before save
  // This allows us to restore them if backend doesn't persist them
  const priceValuesToPreserve = {
    prixKilo: this.commande.prixKilo,
    marge: this.commande.marge,
    tauxPerte: this.commande.tauxPerte,
    prixCarton: this.commande.prixCarton,
    prixTransport: this.commande.prixTransport,
    margeColis: this.commande.margeColis
  };
  
  if (this.commande?.id) {
    const storageKey = `commande_${this.commande.id}_price_values`;
    localStorage.setItem(storageKey, JSON.stringify(priceValuesToPreserve));
  }

  this.svc.update(payload).subscribe({
    next: (savedCmd) => {
      console.log('=== BACKEND RESPONSE ===');
      console.log('Saved commande from backend:', JSON.stringify(savedCmd, null, 2));
      console.log('Backend returned prixKilo:', savedCmd.prixKilo, 'type:', typeof savedCmd.prixKilo);
      console.log('Backend returned marge:', savedCmd.marge, 'type:', typeof savedCmd.marge);
      console.log('Backend returned tauxPerte:', savedCmd.tauxPerte, 'type:', typeof savedCmd.tauxPerte);
      console.log('Backend returned prixCarton:', savedCmd.prixCarton, 'type:', typeof savedCmd.prixCarton);
      console.log('Backend returned prixTransport:', savedCmd.prixTransport, 'type:', typeof savedCmd.prixTransport);
      console.log('Backend returned prixColis:', savedCmd.prixColis, 'type:', typeof savedCmd.prixColis);
      
      // Check if backend returned 0 values when we sent non-zero values
      const backendResetValues = (payload.prixKilo && payload.prixKilo > 0 && savedCmd.prixKilo === 0) ||
          (payload.marge && payload.marge > 0 && savedCmd.marge === 0) ||
          (payload.tauxPerte && payload.tauxPerte > 0 && savedCmd.tauxPerte === 0) ||
          (payload.prixCarton && payload.prixCarton > 0 && savedCmd.prixCarton === 0) ||
          (payload.prixTransport && payload.prixTransport > 0 && savedCmd.prixTransport === 0);
      
      if (backendResetValues) {
        console.error('⚠️ WARNING: Backend returned 0 values for fields that were sent with non-zero values!');
        console.error('This indicates a backend issue - the values are not being persisted.');
        console.error('⚠️ APPLYING WORKAROUND: Restoring values from localStorage...');
        
        // 🔧 WORKAROUND: Restore values from what we sent, not what backend returned
        savedCmd.prixKilo = payload.prixKilo ?? 0;
        savedCmd.marge = payload.marge ?? 0;
        savedCmd.tauxPerte = payload.tauxPerte ?? 0;
        savedCmd.prixCarton = payload.prixCarton ?? 0;
        savedCmd.prixTransport = payload.prixTransport ?? 0;
        savedCmd.margeColis = payload.margeColis ?? 0;
        
        console.log('✅ Restored values:', {
          prixKilo: savedCmd.prixKilo,
          marge: savedCmd.marge,
          tauxPerte: savedCmd.tauxPerte,
          prixCarton: savedCmd.prixCarton,
          prixTransport: savedCmd.prixTransport
        });
        
        this.toast.add({ 
          severity: 'warn', 
          summary: 'Attention Backend', 
          detail: 'Les valeurs de prix ont été restaurées localement. Le backend ne persiste pas ces champs. Contactez le développeur backend.',
          life: 8000
        });
      } else {
        this.toast.add({ severity: 'success', summary: 'Mis à jour', detail: 'Commande modifiée' });
      }
      
      // Reload the commande from backend to get all calculated values
      // The backend will recalculate everything using @PreUpdate hooks
      this.svc.getById(this.commande!.id!).subscribe({
        next: (cmd) => {
          console.log('=== AFTER RELOAD ===');
          console.log('Reloaded prixKilo:', cmd.prixKilo, 'marge:', cmd.marge, 'tauxPerte:', cmd.tauxPerte);
          console.log('Reloaded prixCarton:', cmd.prixCarton, 'prixTransport:', cmd.prixTransport);
          
          this.commande = cmd;
          
          // Normalize type
          (this.commande as any).typeSac = this.normalizeTypeSac((cmd as any).typeSac);
          
          // Sync options from commande
          this.syncOptionsFromCommande(cmd);
          
          // Update plis
          this.pliLTmp = (cmd as any).plilongueur ?? 1;
          this.pliWTmp = (cmd as any).plilargeur  ?? 0;
          
          // Recalculate prices on frontend to ensure they're correct
          // Even if backend calculated them, we recalculate to ensure consistency
          this.recalculatePrices();
        },
        error: (err) => {
          console.error('Error reloading commande:', err);
          // If reload fails, just recalculate locally
          this.recalculatePrices();
        }
      });

      // Reload other data
      this.getRouleaux();
      this.reloadAllocations();
    },
    error: (err) => {
      console.error('=== SAVE ERROR ===');
      console.error('Error saving commande:', err);
      console.error('Error details:', JSON.stringify(err, null, 2));
      this.toast.add({ severity: 'error', summary: 'Erreur', detail: 'Mise à jour échouée: ' + (err.error?.message || err.message || 'Erreur inconnue') })
    }
  });
}

  // =================== Calculs poids / surface ===================
  calculPoidsTotal(c?: CommandeDTO): number {
    if (!c) return 0;
    const surfaceCm2 = this.surfaceUnitaire(c);
    const grammage   = Number(c.grammage ?? 0);
    const poidsPoigner = Math.max(Number(this.poidsPoignerTmp ?? c?.poidsPoigner ?? 0) || 0, 0);
    if (!(surfaceCm2 > 0) || !(grammage > 0)) return poidsPoigner;
    const unitG = (surfaceCm2 * grammage) / 10_000;
    return unitG + poidsPoigner;
  }

  // =================== Calculs prix (mirroring backend logic) ===================
  /**
   * Calculate prix unitaire from prixKilo and poids unitaire
   * Mirrors backend calculPrixUnitaire()
   */
  private calculPrixUnitaire(c?: CommandeDTO): number {
    if (!c) return 0;
    const prixKilo = Number(c.prixKilo ?? 0);
    const poidsUnitaire = this.calculPoidsTotal(c); // in grams
    
    if (prixKilo > 0 && poidsUnitaire > 0) {
      return (prixKilo / 1000.0) * poidsUnitaire;
    }
    return 0.0;
  }

  /**
   * Calculate prix unitaire avec marge
   * Mirrors backend calculPrixUnitaireAvecMarge()
   */
  private calculPrixUnitaireAvecMarge(c?: CommandeDTO): number {
    if (!c) return 0;
    const prixUnitaire = this.calculPrixUnitaire(c);
    const marge = Number(c.marge ?? 0);
    
    if (prixUnitaire > 0 && marge > 0) {
      return prixUnitaire * (1 + marge / 100);
    }
    return prixUnitaire > 0 ? prixUnitaire : 0.0;
  }

  /**
   * Calculate prix unitaire avec perte
   * Mirrors backend calculPrixUnitaireAvecPerte()
   */
  private calculPrixUnitaireAvecPerte(c?: CommandeDTO): number {
    if (!c) return 0;
    const prixUnitaire = this.calculPrixUnitaire(c);
    const tauxPerte = Number(c.tauxPerte ?? 0);
    
    if (prixUnitaire > 0 && tauxPerte > 0) {
      return prixUnitaire * (1 + tauxPerte / 100);
    }
    return prixUnitaire > 0 ? prixUnitaire : 0.0;
  }

  /**
   * Calculate prix unitaire avec marge et perte
   * Mirrors backend calculPrixUnitaireAvecMargeEtPerte()
   */
  private calculPrixUnitaireAvecMargeEtPerte(c?: CommandeDTO): number {
    if (!c) return 0;
    const prixUnitaire = this.calculPrixUnitaire(c);
    const marge = Number(c.marge ?? 0);
    const tauxPerte = Number(c.tauxPerte ?? 0);
    
    if (prixUnitaire > 0 && marge > 0 && tauxPerte > 0) {
      const prixAvecMarge = prixUnitaire * (1 + marge / 100);
      return prixAvecMarge * (1 + tauxPerte / 100);
    }
    return 0.0;
  }

  /**
   * Calculate prix total for the commande
   * Mirrors backend calculPrixTotal()
   */
  private calculPrixTotal(c?: CommandeDTO): number {
    if (!c) return 0;
    const prixUnitaire = this.calculPrixUnitaire(c);
    const quantite = Number(c.quantite ?? 0);
    const marge = Number(c.marge ?? 0);
    
    if (prixUnitaire > 0 && quantite > 0) {
      const coefMarge = marge ? (1 + marge / 100) : 1.0;
      return prixUnitaire * coefMarge * quantite;
    }
    return 0.0;
  }

  /**
   * Calculate prix colis including colles, carton, and transport
   * Mirrors backend updatePoidsUnitaire() logic for prixColis
   */
  private calculPrixColis(c?: CommandeDTO): number {
    if (!c) return 0;
    
    const prixUnitaireAvecMargeEtPerte = this.calculPrixUnitaireAvecMargeEtPerte(c);
    const nombreDePieceParColis = Number(c.nombreDePieceParColis ?? 0);
    
    if (nombreDePieceParColis > 0 && prixUnitaireAvecMargeEtPerte > 0) {
      // Calculate colles per piece
      let colle1ParPiece = 0.0;
      if (c.colle1PrixTotal && c.colle1Quantite && c.colle1Quantite > 0) {
        colle1ParPiece = c.colle1PrixTotal / c.colle1Quantite;
      }
      
      let colle2ParPiece = 0.0;
      // colle2 is only used if the bag has a handle (hasPoigner or poidsPoigner > 0)
      const poidsPoigner = Math.max(Number(this.poidsPoignerTmp ?? c?.poidsPoigner ?? 0) || 0, 0);
      if ((this.hasPoigner || poidsPoigner > 0) && c.colle2PrixTotal && c.colle2Quantite && c.colle2Quantite > 0) {
        colle2ParPiece = c.colle2PrixTotal / c.colle2Quantite;
      }
      
      // Calculate prix colis: unit price + colles + carton + transport
      const prixColisBase = prixUnitaireAvecMargeEtPerte * nombreDePieceParColis;
      const prixColles = (colle1ParPiece + colle2ParPiece) * nombreDePieceParColis;
      const prixCarton = Number(c.prixCarton ?? 0);
      const prixTransport = Number(c.prixTransport ?? 0);
      
      return prixColisBase + prixColles + prixCarton + prixTransport;
    }
    return 0.0;
  }

  /**
   * Calculate prix colis avec marge
   * Mirrors backend updatePoidsUnitaire() logic for prixColisAvecMarge
   */
  private calculPrixColisAvecMarge(c?: CommandeDTO): number {
    if (!c) return 0;
    
    const prixColisSansMarge = this.calculPrixColis(c);
    const margeColis = Number(c.margeColis ?? 0);
    
    if (prixColisSansMarge > 0) {
      return prixColisSansMarge * (1 + (margeColis / 100));
    }
    return 0.0;
  }

  /**
   * Recalculate all price fields when inputs change
   * This method updates the commande object with calculated values
   */
  recalculatePrices(): void {
    if (!this.commande) return;
    
    // Calculate poids unitaire (update the commande object)
    this.commande.poidsUnitaire = this.calculPoidsTotal(this.commande);
    
    // Calculate prix unitaire
    this.commande.prixUnitaire = this.calculPrixUnitaire(this.commande);
    
    // Calculate prix unitaire avec marge
    this.commande.prixUnitaireAvecMarge = this.calculPrixUnitaireAvecMarge(this.commande);
    
    // Calculate prix unitaire avec perte
    this.commande.prixUnitaireAvecPerte = this.calculPrixUnitaireAvecPerte(this.commande);
    
    // Calculate prix unitaire avec marge et perte
    this.commande.prixUnitaireAvecMargeEtPerte = this.calculPrixUnitaireAvecMargeEtPerte(this.commande);
    
    // Calculate prix total
    this.commande.prixTotal = this.calculPrixTotal(this.commande);
    
    // Calculate prix colis
    this.commande.prixColis = this.calculPrixColis(this.commande);
    
    // Calculate prix colis avec marge (if margeColis exists in DTO)
    // Note: prixColisAvecMarge might not be in CommandeDTO, but we'll calculate it anyway
    const prixColisAvecMarge = this.calculPrixColisAvecMarge(this.commande);
    (this.commande as any).prixColisAvecMarge = prixColisAvecMarge;
  }

  calculPoidsTotalCommande(c?: CommandeDTO): number {
    if (!c) return 0;
    const unitG = this.calculPoidsTotal(c);
    const qty   = Number(c.quantite ?? 0);
    if (!(unitG >= 0) || !(qty > 0)) return 0;
    return (unitG * qty) / 1000;
  }

calculPoidsTotalCommandeAvecMarge(c?: CommandeDTO, marge?: number): number {
  if (!c) return 0;

  const unitG = this.calculPoidsTotal(c); // poids unitaire en grammes
  const qty   = Number(c.quantite ?? 0);

  if (!(unitG >= 0) || !(qty > 0)) return 0;

  // Appliquer la marge : poids total × (1 + marge/100)
  const poidsAvecMarge = (unitG * qty) * (1 + (marge || 0) / 100);

  return poidsAvecMarge / 1000; // conversion en kg
}


  // Surface par unité (en cm²)
  surfaceUnitaire(c: any): number {
    const L = Number(c?.longueur ?? 0);
    const W = Number(c?.largeur ?? 0);
    const v = Math.max(Number(this.souffletTmp ?? c?.soufflet ?? 0), 0);

    const typeSac = ((this.commande as any)?.typeSac) || 'FOND_V';
    const isCarre = typeSac === 'FOND_CARRE';

    const pliL = Number(this.pliLTmp ?? 0);
    const pliW = Number(this.pliWTmp ?? 0);

    // ⬇️ L_eff selon le type
    const L_eff = isCarre ? (L + v / 2 + pliL) : (L + pliL);
    // ⬇️ largeur effective (nouvelle formule, identique pour les deux types)
    const W_eff = (W + v) * 2 + pliW;

    return L_eff * W_eff;
  }
  // Laize effective (W_eff) en cm
  laizeEffective(c: any): number {
    const W = Number(c?.largeur ?? 0);
    const v = Math.max(Number(this.souffletTmp ?? c?.soufflet ?? 0), 0);
    const pliW = Number(this.pliWTmp ?? 0);
    // même formule que dans surfaceUnitaire()
    const W_eff = (W + v) * 2 + pliW;
    return W_eff; // cm
  }



  // =================== Rouleaux : recherche + réservation ===================
  private getRouleaux(): void {
    if (!this.commande) return;
    const laize = this.commande.largeur;
    const besoinKg = this.calculPoidsTotalCommande(this.commande);
    console.log(this.laizeEffective(this.commande)*10)
    this.importService.searchRouleauxByLaizeAndPoidsMin(this.laizeEffective(this.commande)*10, besoinKg).subscribe({
      next: (rows) => {
        this.rouleaux = (rows || []).map(r => ({
          ...r,
          reference: `${r.numero} | ${r.laize} | Poids Dispo : ${r.poidsRestant}Kg`
        }));
      },
      error: (err) => console.error('Erreur de recherche rouleaux', err)
    });
  }

  getNombreDeColis(qte : number , nbPiece : number){
    if ( qte > 0 && nbPiece > 0){
      return Math.round(qte / nbPiece); 
    }else {
      return 0 ; 
    }
  }
  reserver(rouleauId: number | null, poids: number | null): void {
    if (!this.commande?.id) return;
    if (!rouleauId || !poids || poids <= 0) {
      this.toast.add({ severity: 'warn', summary: 'Info', detail: 'Sélectionne un rouleau et un poids > 0' });
      return;
    }

    this.svc.reserver(this.commande.id, rouleauId, poids).subscribe({
      next: () => {
        this.reloadAllocations();
        this.toast.add({ severity: 'success', summary: 'Réservé', detail: `Rouleau réservé (${poids} kg)` });
        this.formAlloc = { rouleauId: null, poids: null };
      },
      error: () => this.toast.add({ severity: 'error', summary: 'Erreur', detail: 'Impossible de réserver' })
    });
  }

  // =================== Allocations (tableau & actions) ===================
  get displayedAllocations(): Allocation[] {
    return (this.allocations || []).filter(a => a.etat !== 'CANCELED');
  }

  formatAllocDate(a: Allocation): string {
    const v = a.dateConsommation || a.dateAllocation;
    return v ? new Date(v).toLocaleString() : '—';
  }

  addRouleauUtilise(): void {
    if (!this.commande?.id) return;

    const ridRaw = (this.formAlloc.rouleauId ?? '').toString().trim();
    const poids = Number(this.formAlloc.poids);
    if (!ridRaw || poids <= 0) return;

    const svcAny = this.svc as any;
    if (svcAny.addAllocation && svcAny.consumeAllocation) {
      svcAny.addAllocation(this.commande.id, { rouleauId: ridRaw, poidsReserve: poids }).subscribe({
        next: (alloc: Allocation) => {
          svcAny.consumeAllocation(this.commande!.id!, alloc.id).subscribe({
            next: () => { this.formAlloc = { rouleauId: null, poids: null }; this.reloadAllocations(); }
          });
        }
      });
      return;
    }

    // Fallback local
    const alloc: Allocation = {
      id: -Date.now(),
      rouleauId: /^\d+$/.test(ridRaw) ? Number(ridRaw) : ridRaw,
      poidsReserve: poids,
      etat: 'CONSUMED',
      dateAllocation: new Date().toISOString(),
      dateConsommation: new Date().toISOString()
    };
    this.localAllocs.push(alloc);
    this.allocations = [...this.allocations, alloc];
    this.saveLocalAllocations(this.commande.id);
    this.formAlloc = { rouleauId: null, poids: null };
  }

  removeAllocation(a: Allocation): void {
    if (!this.commande?.id) return;

    const svcAny = this.svc as any;

    if (a.id < 0) {
      this.localAllocs = this.localAllocs.filter(x => x.id !== a.id);
      this.allocations = this.allocations.filter(x => x.id !== a.id);
      this.saveLocalAllocations(this.commande.id);
      return;
    }

    if (svcAny.deleteAllocation) {
      svcAny.deleteAllocation(this.commande.id, a.id).subscribe({
        next: () => {
          this.reloadAllocations();
          this.toast.add({ severity: 'success', summary: 'Supprimé', detail: 'Allocation supprimée' });
        },
        error: () => this.toast.add({ severity: 'error', summary: 'Erreur', detail: 'Suppression échouée' })
      });
    }
  }

  // =================== Pièces jointes (UI only) ===================
  onUploadPieces(event: any): void {
    const files: File[] = event.files || [];
    for (const f of files) {
      const url = URL.createObjectURL(f);
      this.pieces.push({ name: f.name, size: f.size, type: f.type, url });
    }
    if (event.options?.clear) event.options.clear();
  }

  downloadPiece(p: PieceJointe): void {
    const a = document.createElement('a');
    a.href = p.url;
    a.download = p.name;
    a.click();
  }

  removePiece(i: number): void {
    URL.revokeObjectURL(this.pieces[i].url);
    this.pieces.splice(i, 1);
  }

  // =================== Helpers ===================
  backToList(): void { 
    // Navigate back based on where we came from
    if (this.fromRoute === 'offres-de-prix') {
      this.router.navigate(['/pages/offres-de-prix']);
    } else {
      // Default to commandes module
      this.router.navigate(['/pages/commandes']);
    }
  }

  async copyNumero(): Promise<void> {
    if (!this.commande?.numeroCommande) return;
    try { await navigator.clipboard.writeText(this.commande.numeroCommande); } catch {}
  }

  private reload(): void {
    if (!this.commande?.id) return;
    this.svc.getById(this.commande.id).subscribe({
      next: (cmd) => {
        this.commande = cmd;

        // ⬇️ normaliser le type à chaque reload
        (this.commande as any).typeSac = this.normalizeTypeSac((cmd as any).typeSac);
        
        // 🔧 WORKAROUND: Restore price values from localStorage if backend returned 0
        const storageKey = `commande_${this.commande.id}_price_values`;
        const storedValues = localStorage.getItem(storageKey);
        
        if (storedValues) {
          try {
            const preserved = JSON.parse(storedValues);
            if ((preserved.prixKilo && preserved.prixKilo > 0 && (cmd.prixKilo === 0 || cmd.prixKilo === null)) ||
                (preserved.marge && preserved.marge > 0 && (cmd.marge === 0 || cmd.marge === null)) ||
                (preserved.tauxPerte && preserved.tauxPerte > 0 && (cmd.tauxPerte === 0 || cmd.tauxPerte === null)) ||
                (preserved.prixCarton && preserved.prixCarton > 0 && (cmd.prixCarton === 0 || cmd.prixCarton === null)) ||
                (preserved.prixTransport && preserved.prixTransport > 0 && (cmd.prixTransport === 0 || cmd.prixTransport === null))) {
              
              // Restore values
              this.commande.prixKilo = preserved.prixKilo ?? this.commande.prixKilo;
              this.commande.marge = preserved.marge ?? this.commande.marge;
              this.commande.tauxPerte = preserved.tauxPerte ?? this.commande.tauxPerte;
              this.commande.prixCarton = preserved.prixCarton ?? this.commande.prixCarton;
              this.commande.prixTransport = preserved.prixTransport ?? this.commande.prixTransport;
              this.commande.margeColis = preserved.margeColis ?? this.commande.margeColis;
            }
          } catch (e) {
            console.error('Error parsing stored price values in reload:', e);
          }
        }
        
        this.syncOptionsFromCommande(cmd);

        // lire les bons noms de champs depuis le back
        this.pliLTmp = (cmd as any).plilongueur ?? 1;
        this.pliWTmp = (cmd as any).plilargeur  ?? 0;

        // Always recalculate prices after reload to ensure consistency
        setTimeout(() => this.recalculatePrices(), 0);
      }
    });
  }

  private reloadAllocations(): void {
    if (!this.commande?.id) return;
    this.svc.getAllocations(this.commande.id).subscribe({
      next: rows => {(this.allocations = [...(rows as any), ...this.localAllocs]  ); console.log(this.allocations) },
      error: () => { this.allocations = [...this.localAllocs]; }
    });
  }

  private localKey(id: number) { return `alloc_local_${id}`; }

  private loadLocalAllocations(id: number): Allocation[] {
    try {
      const raw = localStorage.getItem(this.localKey(id));
      return raw ? (JSON.parse(raw) as Allocation[]) : [];
    } catch { return []; }
  }

  private saveLocalAllocations(id: number): void {
    try { localStorage.setItem(this.localKey(id), JSON.stringify(this.localAllocs)); } catch {}
  }

  formatNoGroup(value: number | null | undefined, unit: string): string {
    const v = value ?? 0;
    return v.toLocaleString('en-US', { useGrouping: false, minimumFractionDigits: 2, maximumFractionDigits: 3 }) + ' ' + unit;
  }

  private trunc(v: number, d: number) {
    const f = Math.pow(10, d);
    return Math.trunc(v * f) / f;
  }

  formatWeightSmart(kg: number | null | undefined, decG = 3, decKg = 3): string {
    const v = kg ?? 0;
    if (v < 1) return (v * 1000).toFixed(decG) + ' g';
    return v.toFixed(decKg) + ' Kg';
  }

  formatQtyNoGroup(value: number | null | undefined): string {
    const v = value ?? 0;
    return v.toLocaleString('en-US', { useGrouping: false, minimumFractionDigits: 0, maximumFractionDigits: 0 });
  }

  isFondCarre(): boolean {
    return (((this.commande as any)?.typeSac) || 'FOND_V') === 'FOND_CARRE';
  }

  addProduit() {
    if (this.nouveauProduit.nom && this.nouveauProduit.prix != null && this.commande?.id) {
      this.produitService.addProduitToCommande(this.commande.id, this.nouveauProduit).subscribe({
        next: () => {
          this.loadProduits(this.commande.id); // recharge la liste depuis le backend
          this.nouveauProduit = { nom: '', prix: null };
        },
        error: (err) => {
          console.error('Erreur lors de l\'ajout du produit', err);
        }
      });
    }
  }

deleteProduit(produitId: number): void {
  const commandeId = this.commande?.id;
  if (!commandeId) {
    this.toast.add({ severity: 'warn', summary: 'Commande non trouvée', detail: 'Impossible de supprimer le produit.' });
    return;
  }

  this.produitService.deleteProduit(commandeId, produitId).subscribe({
    next: () => {
      this.toast.add({ severity: 'success', summary: 'Produit supprimé', detail: 'Le produit a été supprimé de la commande.' });
      this.loadProduits(commandeId);  // Recharger les produits pour mettre à jour l'affichage
    },
    error: (err) => {
      console.error('Erreur lors de la suppression du produit', err);
      this.toast.add({ severity: 'error', summary: 'Erreur', detail: 'Impossible de supprimer le produit.' });
    }
  });
}
private syncOptionsFromCommande(cmd: CommandeDTO): void {
  // Convert to number and handle null/undefined/empty string/NaN
  const poidsPoignerNum = this.toNum(cmd.poidsPoigner, 0);
  const souffletNum = this.toNum(cmd.soufflet, 0);
  
  // Debug: log what we're receiving from backend
  console.log('syncOptionsFromCommande - poidsPoigner:', cmd.poidsPoigner, 'converted:', poidsPoignerNum);
  console.log('syncOptionsFromCommande - soufflet:', cmd.soufflet, 'converted:', souffletNum);
  
  // Check if user previously saved with 0 (workaround for backend issue)
  // If user intentionally saved with 0, respect that even if backend returns wrong value
  let poidsPoignerFinal = poidsPoignerNum;
  let souffletFinal = souffletNum;
  
  if (cmd.id) {
    const poidsPoignerIntentKey = `commande_${cmd.id}_poidsPoigner_intent`;
    const poidsPoignerIntent = localStorage.getItem(poidsPoignerIntentKey);
    
    if (poidsPoignerIntent === '0' && poidsPoignerNum > 0) {
      // Backend returned wrong value, but user saved with 0 - use user's intent
      console.log('Backend inconsistency detected: returned', poidsPoignerNum, 'but user saved with 0. Using user intent.');
      poidsPoignerFinal = 0;
    }
    
    const souffletIntentKey = `commande_${cmd.id}_soufflet_intent`;
    const souffletIntent = localStorage.getItem(souffletIntentKey);
    
    if (souffletIntent === '0' && souffletNum > 0) {
      // Backend returned wrong value, but user saved with 0 - use user's intent
      console.log('Backend inconsistency detected: returned', souffletNum, 'but user saved with 0. Using user intent.');
      souffletFinal = 0;
    }
  }
  
  // Only set to true if the value is strictly greater than 0
  this.hasPoigner = poidsPoignerFinal > 0;
  this.hasSoufflet = souffletFinal > 0;

  // Set temporary values
  this.poidsPoignerTmp = poidsPoignerFinal;
  this.souffletTmp = souffletFinal;
  
  // Also ensure the commande object reflects the correct values
  if (this.commande) {
    this.commande.poidsPoigner = poidsPoignerFinal;
    this.commande.soufflet = souffletFinal;
  }
  
  // Debug: log final checkbox states
  console.log('syncOptionsFromCommande - hasPoigner:', this.hasPoigner, 'hasSoufflet:', this.hasSoufflet);
  console.log('syncOptionsFromCommande - Final poidsPoignerTmp:', this.poidsPoignerTmp, 'souffletTmp:', this.souffletTmp);
}
}