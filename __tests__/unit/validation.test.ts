import { isDuplicateProduct, calculateSale } from '../../src/utils/businessLogic';
import { InventoryItem } from '../../src/types';

describe('Business Logic: Product Duplication', () => {
  // Use "as InventoryItem[]" to bypass strict type checking for irrelevant fields
  const inventory = [
    { id: 1, name: 'Rice', category: 'General' }
  ] as InventoryItem[];

  it('should detect exact duplicates ignoring case and trailing spaces', () => {
    expect(isDuplicateProduct(' RICE ', inventory)).toBe(true);
    expect(isDuplicateProduct('rice', inventory)).toBe(true);
  });

  it('should allow unique product names', () => {
    expect(isDuplicateProduct('Sugar', inventory)).toBe(false);
  });
});

describe('Business Logic: Sales Calculation & Decimals', () => {
  // Use "as InventoryItem" here as well
  const mockItem = { 
      sellingPrice: 30, 
      quantity: 10, 
      allowSaleByPrice: 1,
      unit: 'kg' 
  } as InventoryItem;

  it('should calculate quantity to 4 decimal places when selling By Price', () => {
    const result = calculateSale(10, 'price', mockItem);
    expect(result.finalQty).toBe(0.3333);
    expect(result.isValid).toBe(true);
  });

  it('should reject sale if calculated quantity exceeds stock', () => {
    const result = calculateSale(400, 'price', mockItem); 
    expect(result.isValid).toBe(false);
    expect(result.errorMessage).toContain('Insufficient stock');
  });
});