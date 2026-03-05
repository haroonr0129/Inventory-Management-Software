export interface InventoryItem {
  id: number;
  name: string;
  costPrice: number;
  sellingPrice: number;
  quantity: number;
  unit: string;
  category: string;
  allowSaleByPrice: number; 
  isDeleted?: number;
  createdAt: string; // NEW: Track when product was added
  updatedAt: string; // NEW: Track when stock/price was last changed
}

export interface Sale {
  id: number;
  itemId: number;
  itemName: string;
  quantitySold: number;
  unitPriceAtSale: number; 
  totalPrice: number;      
  costPriceAtSale: number; 
  date: string;            // Exists: Used for Monthly tracking
  category?: string;
}

export interface Expense {
  id: number;
  title: string;
  amount: number;
  date: string;            // Exists: Used for Monthly tracking
  notes?: string;
}