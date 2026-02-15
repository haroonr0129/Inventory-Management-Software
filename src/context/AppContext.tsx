import React, { createContext, useState, useEffect, useContext } from 'react';
// 1. Remove getDBConnection from imports
import { createTables, getInventoryItems, getSales, getExpenses, addInventoryItem, addSale, updateStock, addExpense } from '../database/db-service';
import { InventoryItem, Sale, Expense } from '../types';

interface AppContextType {
  inventory: InventoryItem[];
  sales: Sale[];
  expenses: Expense[];
  addNewItem: (item: Omit<InventoryItem, 'id'>) => Promise<void>;
  recordSale: (sale: Omit<Sale, 'id'>, currentStock: number) => Promise<void>;
  recordExpense: (expense: Omit<Expense, 'id'>) => Promise<void>;
  reloadData: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{children: React.ReactNode}> = ({ children }) => {
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);

  const loadData = async () => {
    try {
      await createTables();
      setInventory(await getInventoryItems());
      setSales(await getSales());
      setExpenses(await getExpenses());
    } catch (e) {
      console.error("Database Error:", e);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const addNewItem = async (item: Omit<InventoryItem, 'id'>) => {
    // 2. No need to pass 'db' anymore
    await addInventoryItem(item);
    loadData(); 
  };

  const recordSale = async (sale: Omit<Sale, 'id'>, currentStock: number) => {
    const newStock = currentStock - sale.quantitySold;
    
    // 3. We simply await the operations sequentially
    // The new db-service handles the connection internally
    await addSale(sale);
    await updateStock(sale.itemId, newStock);
    
    loadData();
  };

  const recordExpense = async (expense: Omit<Expense, 'id'>) => {
      // 4. No need to pass 'db' here either
      await addExpense(expense);
      loadData();
  }

  return (
    <AppContext.Provider value={{ inventory, sales, expenses, addNewItem, recordSale, recordExpense, reloadData: loadData }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
    const context = useContext(AppContext);
    if(!context) throw new Error("useAppContext must be used within AppProvider");
    return context;
};