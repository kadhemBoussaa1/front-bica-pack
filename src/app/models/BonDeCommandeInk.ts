export interface LigneBonDeCommandeInkDTO {
  id?: number;
  designation?: string;
  prixUnit?: number;
  quantite?: number;
  totalHt?: number;
  bonDeCommandeInkId?: number;
}

export interface BonDeCommandeInkDTO {
  id?: number;
  totalHt?: number;
  totalQuantityOrdered?: number;
  estimatedReceivingDate?: string | Date; // Date estimée de réception
  addresse?: string;
  numeroBon?: string;
  date?: string | Date; 
  bonDeReceptionInkId?: number; // Référence au BR auto-généré
  fournisseurId?: number;  
  fournisseurNom?: string;
  fournisseurMatFisc?: string;
  fournisseurAdresse?: string;
  fournisseurEmail?: string;
  fournisseurPhone1?: string;
  invoiceUrl?: string;
  createdBy?: string;
  observation?: string;
  lignes?: LigneBonDeCommandeInkDTO[];
}
