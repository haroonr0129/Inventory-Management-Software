import { device, element, by, expect } from 'detox';

describe('E2E: Full Sales & Dashboard Journey', () => {
  beforeAll(async () => {
    await device.launchApp({ newInstance: true });
  });

  // ... rest of your code

  it('should add a product, make a sale, and verify dashboard revenue', async () => {
    // 1. Add Product
    await element(by.id('nav-inventory')).tap();
    await element(by.text('+ Add / Restock Item')).tap();
    await element(by.id('input-name')).typeText('Premium Coffee');
    await element(by.id('input-cost')).typeText('500');
    await element(by.id('input-sell')).typeText('800');
    await element(by.id('input-qty')).typeText('10');
    await element(by.text('Save New Item')).tap();

    // 2. Make a Sale
    await element(by.id('nav-sales')).tap();
    await element(by.text('Premium Coffee')).tap();
    await element(by.id('input-sale-qty')).typeText('2');
    await element(by.text('CONFIRM SALE')).tap();

    // 3. Verify Historical Snapshot is untouched by future price updates
    await element(by.id('nav-inventory')).tap();
    await element(by.id('edit-coffee-btn')).tap();
    await element(by.id('input-sell')).replaceText('1000'); // Price increased to 1000
    await element(by.text('Update Price')).tap();

    // 4. Check Dashboard
    await element(by.id('nav-dashboard')).tap();
    // Revenue should be 1600 (2 * 800), NOT 2000 (2 * 1000)
    await expect(element(by.text('1600'))).toBeVisible(); 
  });
});