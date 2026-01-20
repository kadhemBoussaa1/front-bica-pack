export interface LigneBonDeCommandeGlueDTO {
  id?: number;
  designation?: string;
  prixUnit?: number;
  quantite?: number;
  totalHt?: number;
  bonDeCommandeGlueId?: number;
}

export interface BonDeCommandeGlueDTO {
  id?: number;
  numeroBon?: string;
  totalHt?: number;
  totalQuantityOrdered?: number;
  date?: string | Date;
  estimatedReceivingDate?: string | Date;
  addresse?: string;
  fournisseurId?: number;
  fournisseurNom?: string;
  fournisseurMatFisc?: string;
  fournisseurAdresse?: string;
  fournisseurEmail?: string;
  fournisseurPhone1?: string;
  invoiceUrl?: string;
  createdBy?: string;
  observation?: string;
  bonDeReceptionGlueId?: number; // Référence au BR auto-généré
  lignes?: LigneBonDeCommandeGlueDTO[];
}
