import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import SalesScreen from '../../src/screens/SalesScreen';
import * as AppContextModule from '../../src/context/AppContext';

// 1. Locally mock the icons as simple text nodes to prevent UI crashes
jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');

// 2. Mock the Context
jest.mock('../../src/context/AppContext', () => ({
  useAppContext: jest.fn(),
}));

describe('UI: Sales Screen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should disable confirm button and show error for 0 quantity', () => {
    (AppContextModule.useAppContext as jest.Mock).mockReturnValue({
      inventory: [{ id: 1, name: 'Milk', quantity: 5, sellingPrice: 100, allowSaleByPrice: 0, unit: 'L' }],
      categories: ['General'],
      sales: [],
      recordSale: jest.fn(), 
    });

    const { getByText, getByPlaceholderText } = render(<SalesScreen />);

    // Select the item
    fireEvent.press(getByText('Milk'));
    
    // Enter 0 quantity
    const input = getByPlaceholderText('0');
    fireEvent.changeText(input, '0');

    // Assertions
    expect(getByText('Enter a whole number greater than 0.')).toBeTruthy();
    
    const confirmBtnText = getByText('CONFIRM SALE');
    expect(confirmBtnText.parent!.props.accessibilityState.disabled).toBe(true);
  });
});