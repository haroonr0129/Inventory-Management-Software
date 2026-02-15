import * as SQLite from 'expo-sqlite';
import { InventoryItem, Sale, Expense } from '../types';

let db: SQLite.SQLiteDatabase | null = null;

const getDB = async () => {
  if (!db) {
    db = await SQLite.openDatabaseAsync('inventory.db');
  }
  return db;
};

export const createTables = async () => {
  const database = await getDB();
  await database.execAsync(`
    PRAGMA journal_mode = WAL;
    
    -- Updated Inventory Table with costPrice and sellingPrice
    CREATE TABLE IF NOT EXISTS inventory (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      costPrice REAL DEFAULT 0,
      sellingPrice REAL DEFAULT 0,
      quantity REAL NOT NULL,
      unit TEXT NOT NULL,
      allowSaleByPrice INTEGER DEFAULT 0
    );

    -- Updated Sales Table with costPriceAtSale for historical accuracy
    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      itemId INTEGER,
      itemName TEXT,
      quantitySold REAL,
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
};

// --- Inventory Operations (Weighted Average Logic) ---

export const addInventoryItem = async (newItem: Omit<InventoryItem, 'id'>) => {
  const database = await getDB();

  // 1. Check if item exists (Case Insensitive)
  const existingItems = await database.getAllAsync<InventoryItem>(
    `SELECT * FROM inventory WHERE LOWER(name) = LOWER(?)`,
    [newItem.name]
  );

  if (existingItems.length > 0) {
    // UPDATE EXISTING ITEM
    const oldItem = existingItems[0];
    
    // Calculate new total quantity
    const totalQty = oldItem.quantity + newItem.quantity;

    // Calculate Weighted Average Cost
    // Formula: ((OldQty * OldCost) + (NewQty * NewCost)) / TotalQty
    const totalValue = (oldItem.quantity * oldItem.costPrice) + (newItem.quantity * newItem.costPrice);
    const newWeightedCost = totalQty > 0 ? totalValue / totalQty : newItem.costPrice;

    await database.runAsync(
      `UPDATE inventory SET quantity = ?, costPrice = ?, sellingPrice = ?, unit = ?, allowSaleByPrice = ? WHERE id = ?`,
      [
        totalQty, 
        newWeightedCost, 
        newItem.sellingPrice, // Always update to latest selling price
        newItem.unit, 
        newItem.allowSaleByPrice, 
        oldItem.id
      ]
    );
  } else {
    // INSERT NEW ITEM
    await database.runAsync(
      `INSERT INTO inventory (name, costPrice, sellingPrice, quantity, unit, allowSaleByPrice) VALUES (?, ?, ?, ?, ?, ?)`,
      [newItem.name, newItem.costPrice, newItem.sellingPrice, newItem.quantity, newItem.unit, newItem.allowSaleByPrice]
    );
  }
};

export const getInventoryItems = async (): Promise<InventoryItem[]> => {
  const database = await getDB();
  return await database.getAllAsync<InventoryItem>(
    `SELECT * FROM inventory ORDER BY name ASC`
  );
};

export const updateStock = async (id: number, newQuantity: number) => {
  const database = await getDB();
  await database.runAsync(
    `UPDATE inventory SET quantity = ? WHERE id = ?`,
    [newQuantity, id]
  );
};

// --- Sales Operations (With Cost Snapshot) ---

export const addSale = async (sale: Omit<Sale, 'id'>) => {
  const database = await getDB();
  
  // We fetch the current cost price to snapshot it
  const itemResult = await database.getAllAsync<InventoryItem>(
    `SELECT costPrice FROM inventory WHERE id = ?`, 
    [sale.itemId]
  );
  
  const currentCost = itemResult.length > 0 ? itemResult[0].costPrice : 0;

  await database.runAsync(
    `INSERT INTO sales (itemId, itemName, quantitySold, totalPrice, costPriceAtSale, date) VALUES (?, ?, ?, ?, ?, ?)`,
    [sale.itemId, sale.itemName, sale.quantitySold, sale.totalPrice, currentCost, sale.date]
  );
};

export const getSales = async (): Promise<Sale[]> => {
  const database = await getDB();
  return await database.getAllAsync<Sale>(
    `SELECT * FROM sales ORDER BY date DESC`
  );
};

// --- Expenses ---
export const addExpense = async (expense: Omit<Expense, 'id'>) => {
  const database = await getDB();
  await database.runAsync(
    `INSERT INTO expenses (title, amount, date, notes) VALUES (?, ?, ?, ?)`,
    [expense.title, expense.amount, expense.date, expense.notes ?? null]
  );
};

export const getExpenses = async (): Promise<Expense[]> => {
  const database = await getDB();
  return await database.getAllAsync<Expense>(
    `SELECT * FROM expenses ORDER BY date DESC`
  );
};