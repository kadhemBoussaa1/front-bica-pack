import { StatutReception } from './statut-reception';

export interface LigneBonDeReceptionDTO {
  id?: number;
  designation?: string;
  grammage?: number;
  laize?: number;
  receivedQuantity?: number; // Quantité reçue pour cette ligne (remplace poids)
  ligneBonDeCommandeId?: number; // Référence à la ligne du BC correspondante
  quantiteOrdered?: number; // Quantité commandée depuis la ligne du BC correspondante (pour PDF)
  remainingQuantity?: number; // Quantité restante (calculée)
  observation?: string;
}

export interface BonDeReceptionDTO {
  id?: number;
  date?: string | Date; // Date de création
  receptionDate?: string | Date; // Date de réception réelle
  numeroBonReception?: string;
  receivedQuantity?: number; // Quantité totale reçue (calculée automatiquement)
  status?: StatutReception; // EN_ATTENTE, PARTIELLEMENT_RECU, TOTALEMENT_RECU
  remainingQuantity?: number; // Quantité restante (calculée)
  bonDeCommandeId?: number; // Le BR est toujours lié à un BC
  bonDeCommandeNumero?: string; // Numéro du bon de commande associé (pour affichage)
  bonDeCommandeNumeroBon?: string; // Numéro du BC lié (pour le PDF)
  bonDeCommandeTotalQuantityOrdered?: number; // Quantité totale commandée dans le BC (pour le PDF)
  // Informations fournisseur (copiées depuis le BC)
  fournisseurId?: number;
  fournisseurNom?: string;
  fournisseurAdresse?: string;
  fournisseurEmail?: string;
    fournisseurPhone1?: string;
    observation?: string;
    updatedBy?: string; // Nom de l'utilisateur qui a mis à jour le GR
    validationStatus?: string; // "NON_VALIDE" ou "VALIDE" (enum backend)
    lignes?: LigneBonDeReceptionDTO[];
}


