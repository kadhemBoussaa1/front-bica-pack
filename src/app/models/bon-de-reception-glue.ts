import { StatutReception } from './statut-reception';

export interface LigneBonDeReceptionGlueDTO {
  id?: number;
  designation?: string;
  receivedQuantity?: number; // Quantité reçue pour cette ligne
  ligneBonDeCommandeGlueId?: number; // Référence à la ligne du BC correspondante
  quantiteOrdered?: number; // Quantité commandée depuis la ligne du BC correspondante (pour PDF)
  remainingQuantity?: number; // Quantité restante (calculée)
  observation?: string;
}

export interface BonDeReceptionGlueDTO {
  id?: number;
  numeroBonReception?: string;
  date?: string | Date; // Date de création
  receptionDate?: string | Date; // Date de réception réelle
  receivedQuantity?: number; // Quantité totale reçue (calculée automatiquement)
  status?: StatutReception; // EN_ATTENTE, PARTIELLEMENT_RECU, TOTALEMENT_RECU
  remainingQuantity?: number; // Quantité restante (calculée)
  bonDeCommandeGlueId?: number; // Le BR est toujours lié à un BC
  bonDeCommandeGlueNumeroBon?: string; // Numéro du BC lié (pour le PDF)
  bonDeCommandeGlueTotalQuantityOrdered?: number; // Quantité totale commandée dans le BC (pour le PDF)
  // Informations fournisseur (copiées depuis le BC)
  fournisseurId?: number;
  fournisseurNom?: string;
  fournisseurAdresse?: string;
  fournisseurEmail?: string;
  fournisseurPhone1?: string;
  observation?: string;
  updatedBy?: string; // Nom de l'utilisateur qui a mis à jour le GR
  validationStatus?: string; // "NON_VALIDE" ou "VALIDE" (enum backend)
  lignes?: LigneBonDeReceptionGlueDTO[];
}
