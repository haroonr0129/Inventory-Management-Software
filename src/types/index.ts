export interface InventoryItem {
  id: number;
  name: string;
  costPrice: number;    // New: Buying price (Weighted Average)
  sellingPrice: number; // New: Selling price
  quantity: number;
  unit: string;
  allowSaleByPrice: number; // 0 or 1
}

export interface Sale {
  id: number;
  itemId: number;
  itemName: string;
  quantitySold: number;
  totalPrice: number;     // Total Revenue for this sale
  costPriceAtSale: number;// New: Cost of the item at the moment of sale (for accurate profit)
  date: string;
}

export interface Expense {
  id: number;
  title: string;
  amount: number;
  date: string;
  notes?: string;
}