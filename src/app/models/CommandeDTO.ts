import { Client } from "./client";

export interface CommandeDTO {
  id?: number;
  numeroCommande: string;
  quantite: number;
  largeur: number;  
  longueur: number;  
  grammage: number; 
  offreDePrix ?: boolean;
  margeColis ?: number ; 
  soufflet : number ; 
  plilongueur?: number;  // cm
  plilargeur?: number;   // cm
  typeSac?: 'FOND_V' | 'FOND_CARRE' | string;
  poidsPoigner : number ; 
  description: string;
    imageSac ?: string ; 
    imageSac2 ?: string ; 
    imageSac3 ?: string ; 
    imageSac4 ?: string ; 
    imageFaceAvant ?: string ;
    imageFaceArriere ?: string ;
  // Champs optionnels exposés par l’API (si présents)
  poidsNecessaire?: number;
  poidsReserve?: number;
  colisageParkilo ?: boolean; 
  poidsConsomme?: number;
  okExport ?: boolean ; 
  okFacturation ?: boolean ; 
  exportStatus ?: string ; 
  prixColisClient ?: number ; 
  nbPieceColisClient ?: number; 
  poidsUnitaire ?: number ; 
  prixUnitaire?: number ; 
  prixVente ?: number ; 
  prixTransport ?: number ; 
  kiloParColis ?: number ; 
  prixUnitaireAvecMarge ?: number ; 
  nombreCouleurs ?: number ; 
  prixUnitaireAvecPerte ?: number ; 
  prixUnitaireAvecMargeEtPerte ?: number ; 
   colle1PrixTotal ?: number ; 
  colle1Quantite ?: number ; 
  colle2PrixTotal ?: number ; 
  colle2Quantite ?: number ; 
  nombreDePieceParColis ?: number ; 
  prixColis ?: number ; 
  prixColisAvecMarge ?: number ; 
  prixCarton ?: number ; 
  tauxPerte ?: number ; 
  prixKilo ?: number ; 
  prixTotal ?: number ; 
  marge ?: number ; 
  client ?: Client; 
}
