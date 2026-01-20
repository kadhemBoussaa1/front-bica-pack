export enum TypeMouvement {
    ENTREE = 'ENTREE',
    SORTIE = 'SORTIE',
    ADJUSTMENT = 'ADJUSTMENT'
}

export interface MouvementStock {
    id?: number;
    type: TypeMouvement;
    designation: string;
    quantite: number;
    grammage?: number;
    laize?: number;
    poids?: number;
    date: string;
    reference?: string;
    observation?: string;
}

