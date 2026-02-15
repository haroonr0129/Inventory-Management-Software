import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useAppContext } from '../context/AppContext';
import { AppButton } from '../components/AppButton';
import { Card } from '../components/Card';

const SalesScreen = () => {
  const { inventory, recordSale } = useAppContext();
  
  const [selectedItemId, setSelectedItemId] = useState<number | null>(null);
  const [saleMethod, setSaleMethod] = useState<'quantity' | 'price'>('quantity');
  const [inputValue, setInputValue] = useState('');
  
  const selectedItem = inventory.find(i => i.id === selectedItemId);

  const calculatedResult = () => {
    if (!selectedItem || !inputValue) return 0;
    const val = parseFloat(inputValue);
    if (isNaN(val)) return 0;

    // UPDATED: Use sellingPrice instead of price
    if (saleMethod === 'quantity') {
        return val * selectedItem.sellingPrice;
    } else {
        return val / selectedItem.sellingPrice;
    }
  };

  const handleSale = async () => {
      if (!selectedItem) return;
      const result = calculatedResult();
      const inputVal = parseFloat(inputValue);

      let finalQty = 0;
      let finalPrice = 0;

      if (saleMethod === 'quantity') {
          finalQty = inputVal;
          finalPrice = result;
      } else {
          finalQty = result;
          finalPrice = inputVal;
      }

      if (finalQty > selectedItem.quantity) {
          Alert.alert("Stock Error", `Insufficient stock! Only ${selectedItem.quantity.toFixed(2)} ${selectedItem.unit} available.`);
          return;
      }

      try {
          await recordSale({
              itemId: selectedItem.id,
              itemName: selectedItem.name,
              quantitySold: finalQty,
              totalPrice: finalPrice,
              date: new Date().toISOString(),
              costPriceAtSale: 0 // Placeholder: The DB service calculates the real cost automatically
          }, selectedItem.quantity);
          
          Alert.alert("Success", "Sale recorded successfully!");
          setInputValue('');
      } catch (e) {
          Alert.alert("Error", "Could not record sale");
          console.error(e);
      }
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.header}>New Sale</Text>
      
      <Text style={styles.label}>Select Item:</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.selector}>
        {inventory.map((item) => (
            <TouchableOpacity 
                key={item.id} 
                onPress={() => { setSelectedItemId(item.id); setInputValue(''); }} 
                style={[styles.itemChip, selectedItemId === item.id && styles.activeChip]}>
                <Text style={selectedItemId === item.id ? styles.activeText : styles.text}>{item.name}</Text>
            </TouchableOpacity>
        ))}
      </ScrollView>

      {selectedItem && (
        <Card style={styles.formContainer}>
            <View style={styles.infoBox}>
                <Text style={styles.infoText}>Stock Available: {selectedItem.quantity.toFixed(2)} {selectedItem.unit}</Text>
                {/* UPDATED: Display Selling Price */}
                <Text style={styles.infoText}>Unit Price: {selectedItem.sellingPrice.toFixed(2)}/{selectedItem.unit}</Text>
            </View>

            <View style={styles.methodRow}>
                <TouchableOpacity onPress={() => setSaleMethod('quantity')} style={[styles.methodBtn, saleMethod === 'quantity' && styles.activeMethod]}>
                    <Text>By Quantity ({selectedItem.unit})</Text>
                </TouchableOpacity>
                
                {selectedItem.allowSaleByPrice === 1 && (
                    <TouchableOpacity onPress={() => setSaleMethod('price')} style={[styles.methodBtn, saleMethod === 'price' && styles.activeMethod]}>
                        <Text>By Total Price</Text>
                    </TouchableOpacity>
                )}
            </View>

            <Text style={styles.label}>{saleMethod === 'quantity' ? `Enter Quantity to Sell (${selectedItem.unit})` : 'Enter Amount Received'}</Text>
            <TextInput 
                style={styles.input} 
                keyboardType="numeric" 
                value={inputValue} 
                onChangeText={setInputValue} 
                placeholder="0.00"
            />

            <View style={styles.resultBox}>
                <Text style={styles.resultLabel}>
                    {saleMethod === 'quantity' ? 'Total to Charge:' : 'Quantity to Give:'}
                </Text>
                <Text style={styles.resultValue}>
                    {calculatedResult().toFixed(2)} {saleMethod === 'price' ? selectedItem.unit : ''}
                </Text>
            </View>

            <AppButton title="CONFIRM SALE" onPress={handleSale} />
        </Card>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
    container: { flex: 1, padding: 20, backgroundColor: '#f4f4f4' },
    header: { fontSize: 24, fontWeight: 'bold', marginBottom: 20 },
    label: { fontSize: 16, fontWeight: '600', marginBottom: 10, color: '#333' },
    selector: { flexDirection: 'row', marginBottom: 20, height: 60 },
    itemChip: { paddingHorizontal: 15, paddingVertical: 10, borderRadius: 20, backgroundColor: '#ddd', marginRight: 10, height: 40, justifyContent:'center' },
    activeChip: { backgroundColor: '#333' },
    text: { color: '#000' },
    activeText: { color: '#fff' },
    formContainer: { padding: 20 },
    infoBox: { backgroundColor: '#e3f2fd', padding: 10, borderRadius: 5, marginBottom: 15 },
    infoText: { color: '#1565c0', fontWeight: '500' },
    methodRow: { flexDirection: 'row', marginBottom: 20 },
    methodBtn: { flex: 1, padding: 12, alignItems: 'center', borderWidth: 1, borderColor: '#ddd', borderRadius: 4 },
    activeMethod: { backgroundColor: '#e0e0e0', borderColor: '#bbb' },
    input: { borderWidth: 1, padding: 15, borderRadius: 8, fontSize: 18, borderColor: '#ccc', marginBottom: 20 },
    resultBox: { alignItems: 'center', marginBottom: 20 },
    resultLabel: { fontSize: 16, color: '#666' },
    resultValue: { fontSize: 28, fontWeight: 'bold', color: '#2e7d32' }
});

export default SalesScreen;
