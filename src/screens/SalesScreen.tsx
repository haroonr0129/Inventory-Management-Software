import React, { useState, useMemo, useEffect } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, TouchableOpacity, Alert, FlatList } from 'react-native';
import { useAppContext } from '../context/AppContext';
import { AppButton } from '../components/AppButton';
import { Card } from '../components/Card';
import Ionicons from '@expo/vector-icons/Ionicons';

const SalesScreen = () => {
    const { inventory = [], sales = [], recordSale, deleteSaleRecord, categories = [] } = useAppContext();
  
    const [selectedItemId, setSelectedItemId] = useState<number | null>(null);
    const [selectedCategory, setSelectedCategory] = useState<string>('All');
    const [saleMethod, setSaleMethod] = useState<'quantity' | 'price'>('quantity');
    const [inputValue, setInputValue] = useState('');

    const selectedItem = useMemo(() => inventory.find(i => i.id === selectedItemId) || null, [inventory, selectedItemId]);

    const filteredInventory = useMemo(() => {
        if (!inventory) return [];
        if (selectedCategory === 'All') return inventory;
        return inventory.filter(i => i.category === selectedCategory);
    }, [inventory, selectedCategory]);

    useEffect(() => {
        setInputValue('');
        setSaleMethod('quantity');
    }, [selectedItemId]);

    const handleMethodChange = (method: 'quantity' | 'price') => {
        setSaleMethod(method);
        setInputValue('');
    };

    // STRICT SANITIZATION: Remove anything that is not a digit (0-9)
    const handleInputSanitization = (text: string) => {
        const sanitized = text.replace(/[^0-9]/g, '');
        setInputValue(sanitized);
    };

    const saleCalculations = useMemo(() => {
        if (!selectedItem) {
            return { finalQty: 0, finalPrice: 0, isValid: false, errorMessage: 'Select an item to begin.' };
        }

        // Treat input strictly as an Integer
        const val = parseInt(inputValue, 10);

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
    }, [inputValue, saleMethod, selectedItem]);

    const handleSale = async () => {
        if (!selectedItem || !saleCalculations.isValid) return;

        try {
            await recordSale({
                itemId: selectedItem.id,
                itemName: selectedItem.name,
                quantitySold: saleCalculations.finalQty,
                totalPrice: saleCalculations.finalPrice,
                date: new Date().toISOString(),
            }, selectedItem.quantity);
            
            Alert.alert("Success", "Sale recorded successfully!");
            setInputValue('');
        } catch (e) {
            Alert.alert("Error", "Could not record the sale.");
        }
    };

    const handleDeleteSale = (sale: any) => {
        Alert.alert(
            "Delete Sale", 
            `Restore ${sale.quantitySold.toFixed(3)} stock?`, 
            [
                { text: "Cancel", style: "cancel" },
                { text: "Delete & Restore", style: "destructive", onPress: () => deleteSaleRecord(sale) }
            ]
        );
    };

    return (
        <View style={styles.container}>
            <View style={styles.topSection}>
                <Text style={styles.header}>New Sale</Text>
                
                <View style={{height: 40, marginBottom: 10}}>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                        <TouchableOpacity onPress={() => { setSelectedCategory('All'); setSelectedItemId(null); }} style={[styles.catChip, selectedCategory === 'All' && styles.activeCatChip]}>
                            <Text style={selectedCategory === 'All' ? styles.activeText : styles.text}>All</Text>
                        </TouchableOpacity>
                        {(categories || []).map(cat => (
                            <TouchableOpacity key={cat} onPress={() => { setSelectedCategory(cat); setSelectedItemId(null); }} style={[styles.catChip, selectedCategory === cat && styles.activeCatChip]}>
                                <Text style={selectedCategory === cat ? styles.activeText : styles.text}>{cat}</Text>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>
                </View>

                <View style={{height: 50, marginBottom: 10}}>
                    {filteredInventory.length > 0 ? (
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.selector}>
                            {filteredInventory.map((item) => (
                                <TouchableOpacity key={item.id} onPress={() => setSelectedItemId(item.id)} style={[styles.itemChip, selectedItemId === item.id && styles.activeChip]}>
                                    <Text style={selectedItemId === item.id ? styles.activeText : styles.text}>{item.name}</Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    ) : (
                        <Text style={styles.placeholder}>No items in this category.</Text>
                    )}
                </View>

                {selectedItem ? (
                    <Card style={styles.formCard}>
                        <View style={styles.infoBox}>
                            <Text style={styles.infoText}>Available: {selectedItem.quantity.toFixed(2)} {selectedItem.unit}</Text>
                            <Text style={styles.infoText}>Price: {Math.round(selectedItem.sellingPrice)} / {selectedItem.unit}</Text>
                        </View>

                        <View style={styles.methodRow}>
                            <TouchableOpacity onPress={() => handleMethodChange('quantity')} style={[styles.methodBtn, saleMethod === 'quantity' && styles.activeMethod]}>
                                <Text style={saleMethod === 'quantity' ? styles.activeMethodText : styles.methodText}>By Quantity (Whole {selectedItem.unit}s)</Text>
                            </TouchableOpacity>

                            {selectedItem.allowSaleByPrice === 1 && (
                                <TouchableOpacity onPress={() => handleMethodChange('price')} style={[styles.methodBtn, saleMethod === 'price' && styles.activeMethod]}>
                                    <Text style={saleMethod === 'price' ? styles.activeMethodText : styles.methodText}>By Total Price</Text>
                                </TouchableOpacity>
                            )}
                        </View>

                        <View style={styles.inputRow}>
                            <View style={{flex: 1}}>
                                <Text style={styles.inputLabel}>
                                    {saleMethod === 'quantity' ? `Quantity (Whole Numbers)` : 'Total Received'}
                                </Text>
                                <TextInput 
                                    style={styles.input} 
                                    keyboardType="number-pad" 
                                    value={inputValue} 
                                    onChangeText={handleInputSanitization} 
                                    placeholder="0"
                                    placeholderTextColor="#999"
                                />
                            </View>
                            
                            <View style={styles.resultBox}>
                                <Text style={styles.resultLabel}>
                                    {saleMethod === 'quantity' ? 'To Charge:' : 'To Give (Auto):'}
                                </Text>
                                <Text style={styles.resultValue}>
                                    {saleMethod === 'quantity' 
                                        ? Math.round(saleCalculations.finalPrice) 
                                        : `≈ ${saleCalculations.finalQty.toFixed(3)} ${selectedItem.unit}`
                                    }
                                </Text>
                            </View>
                        </View>

                        {!saleCalculations.isValid && inputValue !== '' && (
                            <Text style={styles.errorText}>{saleCalculations.errorMessage}</Text>
                        )}

                        <AppButton 
                            title="CONFIRM SALE" 
                            onPress={handleSale} 
                            style={{marginTop: 10, opacity: saleCalculations.isValid ? 1 : 0.5}} 
                            disabled={!saleCalculations.isValid}
                        />
                    </Card>
                ) : (
                    <Text style={styles.placeholder}>Select a product to begin selling.</Text>
                )}
            </View>

            <Text style={styles.sectionHeader}>Recent Sales</Text>
            <FlatList
                data={sales}
                keyExtractor={(item) => item.id.toString()}
                renderItem={({ item }) => (
                    <Card style={styles.saleItem}>
                        <View style={styles.saleRow}>
                            <View>
                                <Text style={styles.saleTitle}>{item.itemName}</Text>
                                <Text style={styles.saleDate}>{new Date(item.date).toLocaleString()}</Text>
                                <Text style={styles.saleDetail}>
                                    Qty: {item.quantitySold % 1 === 0 ? item.quantitySold : item.quantitySold.toFixed(3)} | Total: {Math.round(item.totalPrice)}
                                </Text>
                            </View>
                            <TouchableOpacity onPress={() => handleDeleteSale(item)} style={styles.deleteBtn}>
                                <Ionicons name="trash-outline" size={20} color="red" />
                            </TouchableOpacity>
                        </View>
                    </Card>
                )}
                ListEmptyComponent={<Text style={styles.placeholder}>No sales history yet.</Text>}
            />
        </View>
    );
};

// ... keep existing StyleSheet
const styles = StyleSheet.create({
    container: { flex: 1, padding: 15, backgroundColor: '#f4f4f4' },
    topSection: { marginBottom: 10 },
    header: { fontSize: 24, fontWeight: 'bold', marginBottom: 10 },
    catChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 15, backgroundColor: '#ddd', marginRight: 8, justifyContent:'center' },
    activeCatChip: { backgroundColor: '#007bff' },
    selector: { flexDirection: 'row' },
    itemChip: { paddingHorizontal: 15, paddingVertical: 8, borderRadius: 20, backgroundColor: '#e0e0e0', marginRight: 8, justifyContent:'center' },
    activeChip: { backgroundColor: '#333' },
    text: { color: '#000' },
    activeText: { color: '#fff' },
    formCard: { padding: 15 },
    infoBox: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15, backgroundColor: '#e3f2fd', padding: 8, borderRadius: 5 },
    infoText: { color: '#1565c0', fontWeight: 'bold' },
    methodRow: { flexDirection: 'row', marginBottom: 15, backgroundColor: '#f0f0f0', borderRadius: 8, padding: 2 },
    methodBtn: { flex: 1, padding: 10, alignItems: 'center', borderRadius: 6 },
    activeMethod: { backgroundColor: '#fff', elevation: 2, shadowColor: '#000', shadowOffset: {width: 0, height: 1}, shadowOpacity: 0.1 },
    methodText: { color: '#666', fontSize: 13, fontWeight: '500' },
    activeMethodText: { color: '#000', fontWeight: 'bold', fontSize: 13 },
    inputRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    inputLabel: { fontSize: 12, color: '#555', marginBottom: 5, fontWeight: '600' },
    input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12, fontSize: 18, backgroundColor: '#fff', color: '#000' },
    resultBox: { alignItems: 'flex-end', flex: 1, justifyContent: 'center' },
    resultLabel: { fontSize: 12, color: '#666', marginBottom: 2 },
    resultValue: { fontSize: 24, fontWeight: 'bold', color: '#2e7d32' },
    errorText: { color: '#d32f2f', fontSize: 12, marginTop: 8, fontWeight: '500', textAlign: 'center' },
    sectionHeader: { fontSize: 18, fontWeight: 'bold', marginTop: 10, marginBottom: 5, color: '#444' },
    saleItem: { padding: 12, marginVertical: 4 },
    saleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    saleTitle: { fontSize: 16, fontWeight: 'bold', color: '#333' },
    saleDate: { fontSize: 10, color: '#888', marginTop: 2, marginBottom: 4 },
    saleDetail: { fontSize: 14, color: '#2e7d32', fontWeight: '500' },
    deleteBtn: { padding: 10, backgroundColor: '#ffebee', borderRadius: 20 },
    placeholder: { color: '#888', fontStyle: 'italic', textAlign: 'center', marginTop: 20 }
});

export default SalesScreen;