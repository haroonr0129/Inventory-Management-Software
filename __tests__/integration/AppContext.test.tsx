import React from 'react';
// 1. Changed the import to use the modern react-native testing library directly
import { renderHook, act } from '@testing-library/react-native';
import { AppProvider, useAppContext } from '../../src/context/AppContext';
import * as dbService from '../../src/database/db-service';

jest.mock('../../src/database/db-service');

describe('Integration: Sales & Inventory Context', () => {
  it('should deduct stock and record sale snapshot when sale is processed', async () => {
    
    // 2. Added explicit TypeScript typing for the { children } prop
    const wrapper = ({ children }: { children: React.ReactNode }) => (
        <AppProvider>{children}</AppProvider>
    );
    
    const { result } = renderHook(() => useAppContext(), { wrapper });

    // Wait for initial DB load to finish setting state to false
    // Since we mocked the DB, we can just force the state change or wait for promises to resolve.
    await act(async () => {
        // give the async useEffect time to resolve the mock DB calls
        await new Promise(resolve => setTimeout(resolve, 0));
    });

    const mockSale = { itemId: 1, itemName: 'Test Item', quantitySold: 2, totalPrice: 400, date: new Date().toISOString() };
    
    await act(async () => {
      // simulate current stock of 10
      await result.current.recordSale(mockSale, 10); 
    });

    // Verify DB function was called with the calculated unitPriceSnapshot
    expect(dbService.addSale).toHaveBeenCalledWith(expect.objectContaining({
      itemId: 1,
      unitPriceAtSale: 200, // 400 total / 2 qty
      costPriceAtSale: 0 
    }));
    
    // Verify stock deduction math
    expect(dbService.updateStock).toHaveBeenCalledWith(1, 8); // 10 original - 2 sold
  });
});