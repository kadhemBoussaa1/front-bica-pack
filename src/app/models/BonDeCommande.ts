export interface BonDeCommandeModel {
    id?: number;
    numeroBon?: string;
    totalHt?: number;
    totalQuantityOrdered?: number;
    estimatedReceivingDate?: Date;
    addresse?: string;
    date?: Date | string;
    bonDeReceptionId?: number; // Référence au BR auto-généré
    fournisseurId?: number;
    fournisseurNom?: string;
    fournisseurMatFisc?: string;
    fournisseurAdresse?: string;
    fournisseurEmail?: string;
    fournisseurPhone1?: string;
    invoiceUrl?: string;
    createdBy?: string; // Nom de l'utilisateur qui a créé le PO
}