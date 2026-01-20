import { MachineType } from './machine-type.enum';

export interface Machine {
  id?: number;
  name: string;
  code: string;
  price: number;
  imageUrl?: string;
  
  // New required fields
  machineType: MachineType;
  purchaseDate?: string; // Format: "yyyy-MM-dd"
  
  // Type-specific fields (nullable)
  laizeMin?: number;
  laizeMax?: number;
  laize?: number;
  grammage?: number;
  grammageMinWithoutHandle?: number;
  grammageMaxWithoutHandle?: number;
  grammageMinWithHandle?: number;
  grammageMaxWithHandle?: number;
}