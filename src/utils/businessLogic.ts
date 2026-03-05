import { InventoryItem } from '../types';

/**
 * Validates if a product name already exists in the inventory (Case & Space insensitive)
 */
export const isDuplicateProduct = (name: string, inventory: InventoryItem[], currentItemId?: number): boolean => {
    if (!name || !inventory) return false;
    
    const cleanName = name.trim().toLowerCase();
    
    return inventory.some(i => 
        i.name.trim().toLowerCase() === cleanName && 
        i.id !== currentItemId // Ignore the item itself if we are in Edit Mode
    );
};

/**
 * Calculates the final quantity and price for a sale, strictly handling decimal limits and stock availability.
 */
export const calculateSale = (inputValue: string | number, saleMethod: 'quantity' | 'price', selectedItem: InventoryItem) => {
    if (!selectedItem) {
        return { finalQty: 0, finalPrice: 0, isValid: false, errorMessage: 'Select an item to begin.' };
    }

    // Treat input strictly as a Number
    const val = typeof inputValue === 'string' ? parseInt(inputValue, 10) : inputValue;

    if (!inputValue || isNaN(val) || val <= 0) {
        return { finalQty: 0, finalPrice: 0, isValid: false, errorMessage: 'Enter a whole number greater than 0.' };
    }

    if (selectedItem.sellingPrice <= 0) {
        return { finalQty: 0, finalPrice: 0, isValid: false, errorMessage: 'This item has an invalid selling price.' };
    }

    let finalQty = 0;
    let finalPrice = 0;

    if (saleMethod === 'quantity') {
        finalQty = val; // Strictly Integer
        finalPrice = val * selectedItem.sellingPrice;
    } else {
        finalPrice = val; // Strictly Integer
        // Calculate Float, strictly round to 4 decimal places to prevent floating-point drift
        const rawQty = val / selectedItem.sellingPrice;
        finalQty = Math.round(rawQty * 10000) / 10000; 
    }

    // Add 0.0001 epsilon to prevent floating point rejection for exact max quantities
    if (finalQty > selectedItem.quantity + 0.0001) {
        return { 
            finalQty, 
            finalPrice, 
            isValid: false, 
            errorMessage: `Insufficient stock. Only ${selectedItem.quantity.toFixed(2)} ${selectedItem.unit} available.` 
        };
    }

    return { finalQty, finalPrice, isValid: true, errorMessage: null };
};