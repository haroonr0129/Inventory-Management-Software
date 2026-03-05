import * as SQLite from 'expo-sqlite';
import { InventoryItem, Sale, Expense } from '../types';

let db: SQLite.SQLiteDatabase | null = null;

const getDB = async () => {
  if (!db) { db = await SQLite.openDatabaseAsync('inventory.db'); }
  return db;
};

export const createTables = async () => {
  const database = await getDB();
  
  await database.execAsync(`
    PRAGMA journal_mode = WAL;
    
    CREATE TABLE IF NOT EXISTS inventory (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      costPrice REAL DEFAULT 0,
      sellingPrice REAL DEFAULT 0,
      quantity REAL NOT NULL,
      unit TEXT NOT NULL,
      category TEXT DEFAULT 'General',
      allowSaleByPrice INTEGER DEFAULT 0,
      isDeleted INTEGER DEFAULT 0,
      createdAt TEXT,
      updatedAt TEXT
    );

    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      itemId INTEGER,
      itemName TEXT,
      quantitySold REAL,
      unitPriceAtSale REAL DEFAULT 0,
      totalPrice REAL,
      costPriceAtSale REAL DEFAULT 0,
      date TEXT,
      FOREIGN KEY(itemId) REFERENCES inventory(id)
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT,
      amount REAL,
      date TEXT,
      notes TEXT
    );
  `);

  // Migrations for backward compatibility
  try { await database.execAsync(`ALTER TABLE inventory ADD COLUMN isDeleted INTEGER DEFAULT 0;`); } catch (e) {}
  try { await database.execAsync(`ALTER TABLE inventory ADD COLUMN category TEXT DEFAULT 'General';`); } catch (e) {}
  try { await database.execAsync(`ALTER TABLE sales ADD COLUMN unitPriceAtSale REAL DEFAULT 0;`); } catch (e) {}
  try { await database.execAsync(`ALTER TABLE inventory ADD COLUMN createdAt TEXT;`); } catch (e) {}
  try { await database.execAsync(`ALTER TABLE inventory ADD COLUMN updatedAt TEXT;`); } catch (e) {}
};

// --- INVENTORY OPERATIONS ---

export const addInventoryItem = async (newItem: Omit<InventoryItem, 'id' | 'createdAt' | 'updatedAt'>) => {
  const database = await getDB();
  const now = new Date().toISOString();
  
  const existingItems = await database.getAllAsync<InventoryItem>(
    `SELECT * FROM inventory WHERE LOWER(name) = LOWER(?)`, [newItem.name]
  );

  if (existingItems.length > 0) {
    const oldItem = existingItems[0];
    const isReviving = oldItem.isDeleted === 1;

    const totalQty = (isReviving ? 0 : oldItem.quantity) + newItem.quantity;
    const totalValue = ((isReviving ? 0 : oldItem.quantity) * oldItem.costPrice) + (newItem.quantity * newItem.costPrice);
    const newWeightedCost = totalQty > 0 ? totalValue / totalQty : newItem.costPrice;

    await database.runAsync(
      `UPDATE inventory SET quantity = ?, costPrice = ?, sellingPrice = ?, unit = ?, category = ?, allowSaleByPrice = ?, isDeleted = 0, updatedAt = ? WHERE id = ?`,
      [totalQty, newWeightedCost, newItem.sellingPrice, newItem.unit, newItem.category, newItem.allowSaleByPrice, now, oldItem.id]
    );
  } else {
    await database.runAsync(
      `INSERT INTO inventory (name, costPrice, sellingPrice, quantity, unit, category, allowSaleByPrice, isDeleted, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
      [newItem.name, newItem.costPrice, newItem.sellingPrice, newItem.quantity, newItem.unit, newItem.category, newItem.allowSaleByPrice, now, now]
    );
  }
};

// FULL EDIT: Updates name, category, prices, and flex-sale flag
export const updateInventoryItem = async (id: number, name: string, category: string, sellingPrice: number, costPrice: number, allowSaleByPrice: number) => {
    const database = await getDB();
    const now = new Date().toISOString();
    await database.runAsync(
        `UPDATE inventory SET name = ?, category = ?, sellingPrice = ?, costPrice = ?, allowSaleByPrice = ?, updatedAt = ? WHERE id = ?`,
        [name, category, sellingPrice, costPrice, allowSaleByPrice, now, id]
    );
};

// RESTOCK ONLY: Strictly adds to quantity, protecting all other properties
export const restockInventoryItem = async (id: number, addedQuantity: number) => {
    const database = await getDB();
    const now = new Date().toISOString();
    await database.runAsync(
        `UPDATE inventory SET quantity = quantity + ?, updatedAt = ? WHERE id = ?`,
        [addedQuantity, now, id]
    );
};

export const getInventoryItems = async (): Promise<InventoryItem[]> => {
  const database = await getDB();
  return await database.getAllAsync<InventoryItem>(`SELECT * FROM inventory WHERE isDeleted = 0 ORDER BY name ASC`);
};

export const softDeleteInventoryItem = async (id: number) => {
  const database = await getDB();
  const now = new Date().toISOString();
  await database.runAsync(`UPDATE inventory SET isDeleted = 1, updatedAt = ? WHERE id = ?`, [now, id]);
};

// --- SALES OPERATIONS ---

export const getSales = async (): Promise<Sale[]> => {
    const database = await getDB();
    return await database.getAllAsync<Sale>(`SELECT sales.*, inventory.category FROM sales LEFT JOIN inventory ON sales.itemId = inventory.id ORDER BY date DESC`);
};

export const addSale = async (sale: Omit<Sale, 'id'>) => {
    const database = await getDB();
    const itemResult = await database.getAllAsync<InventoryItem>(`SELECT costPrice FROM inventory WHERE id = ?`, [sale.itemId]);
    const currentCost = itemResult.length > 0 ? itemResult[0].costPrice : 0;
    await database.runAsync(
        `INSERT INTO sales (itemId, itemName, quantitySold, unitPriceAtSale, totalPrice, costPriceAtSale, date) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [sale.itemId, sale.itemName, sale.quantitySold, sale.unitPriceAtSale, sale.totalPrice, currentCost, sale.date]
    );
};

export const deleteSale = async (saleId: number, itemId: number, quantitySold: number) => {
    const database = await getDB();
    await database.runAsync(`UPDATE inventory SET quantity = quantity + ? WHERE id = ?`, [quantitySold, itemId]);
    await database.runAsync(`DELETE FROM sales WHERE id = ?`, [saleId]);
};

// --- EXPENSES & STOCK ---

export const addExpense = async (expense: Omit<Expense, 'id'>) => {
    const database = await getDB();
    await database.runAsync(
        `INSERT INTO expenses (title, amount, date, notes) VALUES (?, ?, ?, ?)`,
        [expense.title, expense.amount, expense.date, expense.notes ?? null]
    );
};

export const getExpenses = async (): Promise<Expense[]> => {
    const database = await getDB();
    return await database.getAllAsync<Expense>(`SELECT * FROM expenses ORDER BY date DESC`);
};

export const deleteExpense = async (id: number) => {
    const database = await getDB();
    await database.runAsync(`DELETE FROM expenses WHERE id = ?`, [id]);
};

export const updateStock = async (id: number, newQuantity: number) => {
    const database = await getDB();
    const now = new Date().toISOString();
    await database.runAsync(`UPDATE inventory SET quantity = ?, updatedAt = ? WHERE id = ?`, [newQuantity, now, id]);
};

// --- BACKUP RESTORE (TRANSACTIONAL) ---

export const restoreDatabaseFromJson = async (parsedData: any) => {
    const db = await getDB();
    
    // Use a transaction. If any insert fails, the whole process rolls back safely.
    await db.execAsync('BEGIN TRANSACTION;');
    try {
        await db.execAsync(`
            DELETE FROM sales;
            DELETE FROM expenses;
            DELETE FROM inventory;
        `);

        if (parsedData.inventory && Array.isArray(parsedData.inventory)) {
            for (const item of parsedData.inventory) {
                await db.runAsync(
                    `INSERT INTO inventory (id, name, costPrice, sellingPrice, quantity, unit, category, allowSaleByPrice, isDeleted, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    [item.id, item.name, item.costPrice, item.sellingPrice, item.quantity, item.unit, item.category, item.allowSaleByPrice, item.isDeleted || 0, item.createdAt, item.updatedAt]
                );
            }
        }

        if (parsedData.sales && Array.isArray(parsedData.sales)) {
            for (const sale of parsedData.sales) {
                await db.runAsync(
                    `INSERT INTO sales (id, itemId, itemName, quantitySold, unitPriceAtSale, totalPrice, costPriceAtSale, date) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                    [sale.id, sale.itemId, sale.itemName, sale.quantitySold, sale.unitPriceAtSale, sale.totalPrice, sale.costPriceAtSale, sale.date]
                );
            }
        }

        if (parsedData.expenses && Array.isArray(parsedData.expenses)) {
            for (const exp of parsedData.expenses) {
                await db.runAsync(
                    `INSERT INTO expenses (id, title, amount, date, notes) VALUES (?, ?, ?, ?, ?)`,
                    [exp.id, exp.title, exp.amount, exp.date, exp.notes || null]
                );
            }
        }

        await db.execAsync('COMMIT;');
    } catch (error) {
        await db.execAsync('ROLLBACK;');
        console.error("Restore failed, rolling back:", error);
        throw error;
    }
};