import React, { createContext, useState, useEffect, useContext } from 'react';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import * as XLSX from 'xlsx';

import * as FileSystem from 'expo-file-system';

// --- FILE SYSTEM RESOLUTION FIX (EXPO SDK 52+) ---
let FS: any = FileSystem;
try {
    // @ts-ignore
    const LegacyFS = require('expo-file-system/legacy');
    if (LegacyFS && LegacyFS.documentDirectory) {
        FS = LegacyFS;
    }
} catch (e) {
    console.log("Using standard FileSystem");
}

import { 
    createTables, getInventoryItems, getSales, getExpenses, 
    addInventoryItem, addSale, updateStock, addExpense,
    softDeleteInventoryItem, deleteSale as deleteSaleDB, deleteExpense as deleteExpenseDB,
    restoreDatabaseFromJson, updateInventoryItem, restockInventoryItem
} from '../database/db-service';
import { InventoryItem, Sale, Expense } from '../types';

interface AppContextType {
  isDBLoading: boolean; 
  shopName: string;
  setShopName: (name: string) => void;
  inventory: InventoryItem[];
  sales: Sale[];
  expenses: Expense[];
  categories: string[];
  lastBackupDate: string | null;
  backupStatus: string;         
  addNewItem: (item: Omit<InventoryItem, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateInventoryItem: (id: number, name: string, category: string, sellingPrice: number, costPrice: number, allowSaleByPrice: number) => Promise<void>;
  restockItem: (id: number, addedQuantity: number) => Promise<void>;
  deleteItem: (id: number) => Promise<void>;
  recordSale: (sale: Omit<Sale, 'id' | 'costPriceAtSale' | 'unitPriceAtSale'>, currentStock: number) => Promise<void>;
  deleteSaleRecord: (sale: Sale) => Promise<void>;
  recordExpense: (expense: Omit<Expense, 'id'>) => Promise<void>;
  deleteExpenseRecord: (id: number) => Promise<void>;
  exportData: () => Promise<void>;
  createLocalBackup: () => Promise<void>;
  importBackup: () => Promise<void>;     
  restoreAutoBackup: () => Promise<void>;
  reloadData: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

// --- NEW HELPER: Forces Title Case (e.g., "rice" -> "Rice", "dairy products" -> "Dairy Products") ---
const toTitleCase = (str: string) => {
    if (!str) return 'General';
    return str.trim().split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(' ');
};

export const AppProvider: React.FC<{children: React.ReactNode}> = ({ children }) => {
  const [isDBLoading, setIsDBLoading] = useState(true);
  const [shopName, setShopNameState] = useState('My Shop');
  const [lastBackupDate, setLastBackupDate] = useState<string | null>(null);
  const [backupStatus, setBackupStatus] = useState<string>('Pending');
  
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<string[]>([]);

  const BACKUP_FILE_NAME = 'inventory_auto_backup.json';

  const loadData = async () => {
    try {
      setIsDBLoading(true);
      await createTables();
      const rawInv = await getInventoryItems() || [];
      const sls = await getSales() || [];
      const exp = await getExpenses() || [];
      
      // FIX: Sanitize existing database categories on the fly so "rice" and "Rice" merge instantly
      const inv = rawInv.map(item => ({
          ...item,
          category: toTitleCase(item.category)
      }));

      setInventory(inv);
      setSales(sls);
      setExpenses(exp);

      const uniqueCats = Array.from(new Set(inv.map(i => i.category)));
      setCategories(uniqueCats);

      const savedName = await AsyncStorage.getItem('shopName');
      if (savedName) setShopNameState(savedName);

      const savedBackupDate = await AsyncStorage.getItem('lastBackupDate');
      if (savedBackupDate) setLastBackupDate(new Date(parseInt(savedBackupDate)).toLocaleString());

      await handleAutoBackup(inv, sls, exp, savedName || 'My Shop', savedBackupDate);

    } catch (e) {
      console.error("Database Error:", e);
    } finally {
      setIsDBLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const handleAutoBackup = async (inv: any[], sls: any[], exp: any[], name: string, lastBackupStr: string | null) => {
      const ONE_DAY_MS = 24 * 60 * 60 * 1000;
      const now = Date.now();
      
      if (!lastBackupStr || (now - parseInt(lastBackupStr)) > ONE_DAY_MS) {
          await createLocalBackup(inv, sls, exp, name, true);
      }
  };

  const createLocalBackup = async (inv = inventory, sls = sales, exp = expenses, name = shopName, isAuto = false) => {
      try {
          setBackupStatus('Backing up...');
          const backupData = {
              appId: "InventoryManagerReact",
              timestamp: new Date().toISOString(),
              shopName: name,
              inventory: inv,
              sales: sls,
              expenses: exp
          };

          const fileDir = FS.documentDirectory || FS.cacheDirectory;
          if (!fileDir) throw new Error("File system directory not accessible on this device.");

          const uri = fileDir + BACKUP_FILE_NAME;
          
          await FS.writeAsStringAsync(uri, JSON.stringify(backupData));
          
          const now = Date.now();
          await AsyncStorage.setItem('lastBackupDate', now.toString());
          setLastBackupDate(new Date(now).toLocaleString());
          setBackupStatus('Success');
          
          if (!isAuto) {
              Alert.alert("Backup Successful", "Your data has been securely backed up locally.\n\nYou can also share this file to Google Drive for cloud safety.", [
                  { text: "OK", style: "cancel" },
                  { text: "Share to Drive", onPress: () => Sharing.shareAsync(uri) }
              ]);
          }
      } catch (error: any) {
          setBackupStatus('Failed');
          if (!isAuto) Alert.alert("Backup Error", error.message || "Failed to create backup.");
      }
  };

  const importBackup = async () => {
      try {
          const result = await DocumentPicker.getDocumentAsync({
              type: ['application/json', '*/*'],
              copyToCacheDirectory: true
          });

          if (result.canceled || !result.assets || result.assets.length === 0) return;

          const fileUri = result.assets[0].uri;
          const fileContents = await FS.readAsStringAsync(fileUri);
          const parsedData = JSON.parse(fileContents);

          if (parsedData.appId !== "InventoryManagerReact") {
              Alert.alert("Invalid File", "This file is not a valid backup for this app.");
              return;
          }

          Alert.alert(
              "Restore Data",
              "WARNING: This will replace ALL current inventory, sales, and expenses with the backup data. This cannot be undone.",
              [
                  { text: "Cancel", style: "cancel" },
                  { text: "Yes, Replace Data", style: "destructive", onPress: async () => {
                      setIsDBLoading(true);
                      try {
                          await restoreDatabaseFromJson(parsedData);
                          if (parsedData.shopName) await setShopName(parsedData.shopName);
                          await loadData(); 
                          Alert.alert("Success", "Data restored successfully!");
                      } catch (error) {
                          Alert.alert("Restore Failed", "Could not restore database. The file may be corrupted.");
                      } finally {
                          setIsDBLoading(false);
                      }
                  }}
              ]
          );

      } catch (error: any) {
          Alert.alert("Error", error.message || "Could not read the backup file.");
      }
  };

  const restoreAutoBackup = async () => {
      try {
          const fileDir = FS.documentDirectory || FS.cacheDirectory;
          const uri = fileDir + BACKUP_FILE_NAME;
          
          const fileInfo = await FS.getInfoAsync(uri);
          if (!fileInfo.exists) {
              Alert.alert("No Backup Found", "There is no automatic backup available yet.");
              return;
          }

          Alert.alert(
              "Restore Auto-Backup",
              "This will replace your current data with the last automatic daily backup. Are you sure?",
              [
                  { text: "Cancel", style: "cancel" },
                  { text: "Yes, Restore", style: "destructive", onPress: async () => {
                      setIsDBLoading(true);
                      try {
                          const fileContents = await FS.readAsStringAsync(uri);
                          const parsedData = JSON.parse(fileContents);
                          
                          await restoreDatabaseFromJson(parsedData);
                          if (parsedData.shopName) await setShopName(parsedData.shopName);
                          await loadData(); 
                          Alert.alert("Success", "Auto-backup restored successfully!");
                      } catch (error) {
                          Alert.alert("Restore Failed", "The auto-backup file may be corrupted.");
                      } finally {
                          setIsDBLoading(false);
                      }
                  }}
              ]
          );
      } catch (error) {
          Alert.alert("Error", "Could not access the auto-backup.");
      }
  };

  const setShopName = async (name: string) => {
      setShopNameState(name);
      await AsyncStorage.setItem('shopName', name);
  };
  
  // FIX: Force Category to Title Case before saving
  const addNewItem = async (item: Omit<InventoryItem, 'id' | 'createdAt' | 'updatedAt'>) => { 
      const cleanItem = {
          ...item,
          name: item.name.trim(),
          category: toTitleCase(item.category) // Forces 'rice', 'RICE', 'riCe' to become 'Rice'
      };
      await addInventoryItem(cleanItem); 
      loadData(); 
  };
  
  // FIX: Force Category to Title Case during edits
  const updateInventoryItemFunc = async (id: number, name: string, category: string, sellingPrice: number, costPrice: number, allowSaleByPrice: number) => { 
      await updateInventoryItem(id, name.trim(), toTitleCase(category), sellingPrice, costPrice, allowSaleByPrice); 
      loadData(); 
  };
  
  const restockItemFunc = async (id: number, addedQuantity: number) => {
      await restockInventoryItem(id, addedQuantity);
      loadData();
  };
  
  const deleteItem = async (id: number) => { await softDeleteInventoryItem(id); loadData(); };
  
  const recordSale = async (sale: Omit<Sale, 'id' | 'costPriceAtSale' | 'unitPriceAtSale'>, currentStock: number) => {
      const newStock = currentStock - sale.quantitySold;
      const unitPriceAtSale = sale.totalPrice / sale.quantitySold;
      await addSale({ ...sale, unitPriceAtSale, costPriceAtSale: 0 });
      await updateStock(sale.itemId, newStock);
      loadData();
  };
  
  const deleteSaleRecord = async (sale: Sale) => { await deleteSaleDB(sale.id, sale.itemId, sale.quantitySold); loadData(); };
  const recordExpense = async (expense: Omit<Expense, 'id'>) => { await addExpense(expense); loadData(); };
  const deleteExpenseRecord = async (id: number) => { await deleteExpenseDB(id); loadData(); };
  
  const exportData = async () => {
      try {
        const wb = XLSX.utils.book_new();
        const formattedInv = inventory.map(i => ({ ...i, Added_Date: new Date(i.createdAt).toLocaleDateString(), Last_Updated: new Date(i.updatedAt).toLocaleDateString() }));
        const formattedSales = sales.map(s => ({ ...s, Date: new Date(s.date).toLocaleDateString(), Time: new Date(s.date).toLocaleTimeString() }));
        const formattedExp = expenses.map(e => ({ ...e, Date: new Date(e.date).toLocaleDateString() }));
        
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(formattedInv), "Inventory");
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(formattedSales), "Sales");
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(formattedExp), "Expenses");
        
        const wbout = XLSX.write(wb, { type: 'base64', bookType: 'xlsx' });
        const fileDir = FS.documentDirectory || FS.cacheDirectory;
        const uri = fileDir + 'shop_data.xlsx';
        
        await FS.writeAsStringAsync(uri, wbout, { encoding: "base64" });
        await Sharing.shareAsync(uri);
      } catch (error) { 
          Alert.alert("Export Error", "Could not export data."); 
      }
  };

  return (
    <AppContext.Provider value={{ 
        isDBLoading, shopName, setShopName,
        inventory, sales, expenses, categories,
        lastBackupDate, backupStatus,
        addNewItem, updateInventoryItem: updateInventoryItemFunc, restockItem: restockItemFunc, deleteItem, 
        recordSale, deleteSaleRecord, 
        recordExpense, deleteExpenseRecord,
        exportData, createLocalBackup, importBackup, restoreAutoBackup, reloadData: loadData 
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
    const context = useContext(AppContext);
    if(!context) throw new Error("useAppContext must be used within AppProvider");
    return context;
};