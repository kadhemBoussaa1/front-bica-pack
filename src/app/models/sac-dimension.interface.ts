export interface BagDimensions {
  largeur: number;      
  longueur: number;     
  soufflet: number;     
  pliL: number;        
  pliW: number;         
  grammage: number;    
  typeSac: 'FOND_V' | 'FOND_CARRE'; 
  nombreCouleurs?: number;  
  imageUrl?: string;        
}

export interface BagViewerConfig {
  showDimensions: boolean;    
  showGrid: boolean;          
  autoRotate: boolean;        
  backgroundColor: string;    
  enableControls: boolean;    
}

export const DEFAULT_VIEWER_CONFIG: BagViewerConfig = {
  showDimensions: true,
  showGrid: true,
  autoRotate: false,
  backgroundColor: '#f5f5f5',
  enableControls: true
};

export const DEFAULT_BAG_DIMENSIONS: BagDimensions = {
  largeur: 20,
  longueur: 30,
  soufflet: 10,
  pliL: 2,
  pliW: 2,
  grammage: 80,
  typeSac: 'FOND_V',
  nombreCouleurs: 0
};