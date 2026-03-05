import React, { useState, useEffect } from 'react';
import { View, FlatList, Text, StyleSheet, Modal, TouchableOpacity, TextInput, Switch, KeyboardAvoidingView, ScrollView, Platform, Alert, ActivityIndicator } from 'react-native';
import { useAppContext } from '../context/AppContext';
import { Card } from '../components/Card';
import { AppButton } from '../components/AppButton';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Formik } from 'formik';
import * as Yup from 'yup';

const InventoryScreen = () => {
  const { isDBLoading, inventory = [], addNewItem, updateInventoryItem, restockItem, deleteItem } = useAppContext();
  
  const [modalVisible, setModalVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  
  const [isRestockMode, setIsRestockMode] = useState(false);
  const [selectedItemForEdit, setSelectedItemForEdit] = useState<any>(null);

  // --- STRICT DUPLICATE VALIDATION LOGIC ---
  const getAddValidationSchema = () => Yup.object().shape({
      name: Yup.string().trim().required('Required').test('is-unique', 'Product name already exists', (value) => {
          if (!value) return true;
          return !inventory.some(i => i.name.trim().toLowerCase() === value.trim().toLowerCase());
      }),
      costPrice: Yup.number().required('Required').min(0, 'Must be >= 0').integer('Whole numbers only'),
      sellingPrice: Yup.number().required('Required').positive('Must be > 0').integer('Whole numbers only'),
      quantity: Yup.number().required('Required').min(1, 'Must be > 0').integer('Whole numbers only'),
      unit: Yup.string().trim().required('Required'),
      category: Yup.string().trim().required('Required'),
  });

  const getEditValidationSchema = () => Yup.object().shape({
      name: Yup.string().trim().required('Required').test('is-unique', 'Product name already exists', (value) => {
          if (!value) return true;
          // Ignore the current item being edited
          return !inventory.some(i => i.name.trim().toLowerCase() === value.trim().toLowerCase() && i.id !== selectedItemForEdit?.id);
      }),
      category: Yup.string().trim().required('Required'),
      costPrice: Yup.number().required('Required').min(0, 'Must be >= 0').integer('Whole numbers only'),
      sellingPrice: Yup.number().required('Required').positive('Must be > 0').integer('Whole numbers only'),
  });

  const restockValidationSchema = Yup.object().shape({
      quantity: Yup.number().required('Required').min(1, 'Must add at least 1').integer('Whole numbers only')
  });

  if (isDBLoading) {
      return <View style={styles.center}><ActivityIndicator size="large" color="#007bff" /></View>;
  }

  return (
    <View style={styles.container}>
      <AppButton 
        title="+ Add / Restock Item" 
        onPress={() => {
            setIsRestockMode(false); // ALWAYS default to Add when opened
            setModalVisible(true);
        }} 
        color="#007bff" 
      />

      <FlatList
        data={inventory || []}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <Card>
            <View style={styles.cardRow}>
                <View style={{flex: 1}}>
                    <Text style={styles.title}>{item.name}</Text>
                    <Text style={styles.category}>{item.category || 'General'}</Text>
                    <Text style={styles.subtitle}>Stock: {item.quantity % 1 === 0 ? item.quantity : item.quantity.toFixed(3)} {item.unit}</Text>
                    <Text style={styles.costText}>Avg Cost: {Math.round(item.costPrice)}</Text>
                </View>
                <View style={{alignItems: 'flex-end'}}>
                    <Text style={styles.price}>{Math.round(item.sellingPrice)}</Text>
                    {item.allowSaleByPrice === 1 && <Text style={styles.tag}>Flexible</Text>}
                    
                    <View style={styles.actionRow}>
                        {/* EDIT BUTTON */}
                        <TouchableOpacity 
                            onPress={() => {
                                setSelectedItemForEdit(item);
                                setEditModalVisible(true);
                            }}
                            style={styles.iconBtn}
                        >
                            <Ionicons name="pencil-outline" size={20} color="#007bff" />
                        </TouchableOpacity>

                        {/* DELETE BUTTON */}
                        <TouchableOpacity 
                            onPress={() => {
                                Alert.alert("Delete Item","Remove from list? (History kept)",[
                                        { text: "Cancel", style: "cancel" },
                                        { text: "Delete", style: "destructive", onPress: () => deleteItem(item.id) }
                                    ]
                                );
                            }}
                            style={styles.iconBtn}
                        >
                            <Ionicons name="trash-outline" size={20} color="red" />
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
          </Card>
        )}
        ListEmptyComponent={<Text style={styles.placeholder}>No inventory items yet.</Text>}
      />

      {/* --- FULL EDIT MODAL --- */}
      <Modal visible={editModalVisible} animationType="fade" transparent>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.modalOverlay}>
            <View style={styles.modalContent}>
                <Text style={styles.header}>Edit Product Details</Text>
                <Text style={styles.warningText}>Note: Past sales history will remain unchanged.</Text>

                <ScrollView showsVerticalScrollIndicator={false}>
                    <Formik
                        enableReinitialize
                        initialValues={{ 
                            name: selectedItemForEdit?.name || '',
                            category: selectedItemForEdit?.category || '',
                            sellingPrice: selectedItemForEdit ? Math.round(selectedItemForEdit.sellingPrice).toString() : '', 
                            costPrice: selectedItemForEdit ? Math.round(selectedItemForEdit.costPrice).toString() : '',
                            allowSaleByPrice: selectedItemForEdit?.allowSaleByPrice === 1
                        }}
                        validationSchema={getEditValidationSchema()}
                        onSubmit={async (values) => {
                            await updateInventoryItem(
                                selectedItemForEdit.id, 
                                values.name,
                                values.category,
                                parseInt(values.sellingPrice, 10), 
                                parseInt(values.costPrice, 10),
                                values.allowSaleByPrice ? 1 : 0
                            );
                            setEditModalVisible(false);
                        }}
                    >
                        {({ handleChange, handleSubmit, values, setFieldValue, errors, touched }) => (
                            <View>
                                <Text style={styles.label}>Product Name</Text>
                                <TextInput style={styles.input} value={values.name} onChangeText={handleChange('name')} />
                                {touched.name && errors.name && <Text style={styles.errorText}>{String(errors.name)}</Text>}

                                <Text style={styles.label}>Category</Text>
                                <TextInput style={styles.input} value={values.category} onChangeText={handleChange('category')} />
                                {touched.category && errors.category && <Text style={styles.errorText}>{String(errors.category)}</Text>}

                                <View style={styles.row}>
                                    <View style={{flex: 1, marginRight: 5}}>
                                        <Text style={styles.label}>Cost Price</Text>
                                        <TextInput keyboardType="number-pad" style={styles.input} onChangeText={(val) => setFieldValue('costPrice', val.replace(/[^0-9]/g, ''))} value={values.costPrice} />
                                    </View>
                                    <View style={{flex: 1, marginLeft: 5}}>
                                        <Text style={styles.label}>Selling Price</Text>
                                        <TextInput keyboardType="number-pad" style={styles.input} onChangeText={(val) => setFieldValue('sellingPrice', val.replace(/[^0-9]/g, ''))} value={values.sellingPrice} />
                                    </View>
                                </View>
                                {(touched.costPrice && errors.costPrice) || (touched.sellingPrice && errors.sellingPrice) ? (
                                    <Text style={styles.errorText}>Check price fields (Whole numbers only)</Text>
                                ) : null}

                                <View style={styles.switchRow}>
                                    <Text style={styles.label}>Flexible Sale (By Price)?</Text>
                                    <Switch value={Boolean(values.allowSaleByPrice)} onValueChange={(val) => { setFieldValue('allowSaleByPrice', val); }} />                                    
                                </View>

                                <AppButton title="Save Changes" onPress={() => handleSubmit()} color="#28a745" />
                                <TouchableOpacity style={styles.cancelBtn} onPress={() => setEditModalVisible(false)}>
                                    <Text style={styles.cancelText}>Cancel</Text>
                                </TouchableOpacity>
                            </View>
                        )}
                    </Formik>
                </ScrollView>
            </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* --- ADD / RESTOCK MODAL --- */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.modalOverlay}>
            <View style={styles.modalContent}>
                <Text style={styles.header}>{isRestockMode ? "Restock Inventory" : "Add New Product"}</Text>
                
                <View style={styles.switchRow}>
                    <Text style={styles.label}>Restock Existing Product?</Text>
                    <Switch value={isRestockMode} onValueChange={setIsRestockMode} />
                </View>

                <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                    
                    {/* RESTOCK MODE UI */}
                    {isRestockMode ? (
                        <Formik
                            initialValues={{ selectedId: '', quantity: '' }}
                            validationSchema={restockValidationSchema}
                            onSubmit={async (values, { resetForm }) => {
                                if (!values.selectedId) {
                                    Alert.alert("Error", "Please select a product to restock.");
                                    return;
                                }
                                await restockItem(parseInt(values.selectedId, 10), parseInt(values.quantity, 10));
                                resetForm();
                                setModalVisible(false);
                            }}
                        >
                            {({ handleSubmit, values, setFieldValue, errors, touched }) => (
                                <View>
                                    <Text style={styles.label}>Select Product to Restock</Text>
                                    <View style={{height: 200, borderWidth: 1, borderColor: '#ccc', borderRadius: 8, marginBottom: 15}}>
                                        <ScrollView nestedScrollEnabled>
                                            {inventory.map(i => (
                                                <TouchableOpacity 
                                                    key={i.id} 
                                                    style={{padding: 12, borderBottomWidth: 1, borderBottomColor: '#eee', backgroundColor: values.selectedId === i.id.toString() ? '#e3f2fd' : 'white'}}
                                                    onPress={() => setFieldValue('selectedId', i.id.toString())}
                                                >
                                                    <Text style={{fontWeight: values.selectedId === i.id.toString() ? 'bold' : 'normal'}}>{i.name}</Text>
                                                    <Text style={{fontSize: 10, color: '#666'}}>Current Stock: {i.quantity}</Text>
                                                </TouchableOpacity>
                                            ))}
                                        </ScrollView>
                                    </View>

                                    {values.selectedId ? (
                                        <>
                                            <Text style={styles.label}>Quantity to Add (Strictly Increases Stock)</Text>
                                            <TextInput 
                                                placeholder="e.g. 50" 
                                                keyboardType="number-pad" 
                                                style={styles.input} 
                                                onChangeText={(val) => setFieldValue('quantity', val.replace(/[^0-9]/g, ''))} 
                                                value={values.quantity} 
                                            />
                                            {touched.quantity && errors.quantity && <Text style={styles.errorText}>{String(errors.quantity)}</Text>}
                                        </>
                                    ) : (
                                        <Text style={{color: '#999', fontStyle: 'italic', marginBottom: 15}}>Select an item from the list above.</Text>
                                    )}

                                    <AppButton title="Add to Stock" onPress={() => handleSubmit()} disabled={!values.selectedId} style={{opacity: values.selectedId ? 1 : 0.5}} />
                                    <TouchableOpacity style={styles.cancelBtn} onPress={() => setModalVisible(false)}><Text style={styles.cancelText}>Cancel</Text></TouchableOpacity>
                                </View>
                            )}
                        </Formik>

                    // ADD NEW PRODUCT UI
                    ) : (
                        <Formik
                            initialValues={{ name: '', costPrice: '', sellingPrice: '', quantity: '', unit: 'kg', category: 'General', allowSaleByPrice: false }}
                            validationSchema={getAddValidationSchema()}
                            onSubmit={async (values, { resetForm }) => {
                                await addNewItem({
                                    name: values.name,
                                    costPrice: parseInt(values.costPrice, 10),
                                    sellingPrice: parseInt(values.sellingPrice, 10),
                                    quantity: parseInt(values.quantity, 10),
                                    unit: values.unit,
                                    category: values.category,
                                    allowSaleByPrice: values.allowSaleByPrice ? 1 : 0
                                });
                                resetForm();
                                setModalVisible(false);
                            }}
                        >
                            {({ handleChange, handleSubmit, values, setFieldValue, errors, touched }) => (
                            <View>
                                <Text style={styles.label}>Item Name</Text>
                                <TextInput placeholder="Item Name" placeholderTextColor="#666" style={styles.input} onChangeText={handleChange('name')} value={values.name} />
                                {touched.name && errors.name && <Text style={styles.errorText}>{String(errors.name)}</Text>}

                                <View style={styles.row}>
                                    <View style={{flex: 1, marginRight: 5}}>
                                        <Text style={styles.label}>Cost Price</Text>
                                        <TextInput placeholder="0" placeholderTextColor="#666" keyboardType="number-pad" style={styles.input} onChangeText={(val) => setFieldValue('costPrice', val.replace(/[^0-9]/g, ''))} value={values.costPrice} />
                                        {touched.costPrice && errors.costPrice && <Text style={styles.errorText}>{String(errors.costPrice)}</Text>}
                                    </View>
                                    <View style={{flex: 1, marginLeft: 5}}>
                                        <Text style={styles.label}>Selling Price</Text>
                                        <TextInput placeholder="0" placeholderTextColor="#666" keyboardType="number-pad" style={styles.input} onChangeText={(val) => setFieldValue('sellingPrice', val.replace(/[^0-9]/g, ''))} value={values.sellingPrice} />
                                        {touched.sellingPrice && errors.sellingPrice && <Text style={styles.errorText}>{String(errors.sellingPrice)}</Text>}
                                    </View>
                                </View>

                                <Text style={styles.label}>Initial Stock Quantity (Whole Number)</Text>
                                <TextInput placeholder="e.g. 50" placeholderTextColor="#666" keyboardType="number-pad" style={styles.input} onChangeText={(val) => setFieldValue('quantity', val.replace(/[^0-9]/g, ''))} value={values.quantity} />
                                {touched.quantity && errors.quantity && <Text style={styles.errorText}>{String(errors.quantity)}</Text>}

                                <View style={styles.row}>
                                    <View style={{flex: 1, marginRight: 5}}>
                                        <Text style={styles.label}>Unit</Text>
                                        <TextInput placeholder="kg, pcs" placeholderTextColor="#666" style={styles.input} onChangeText={handleChange('unit')} value={values.unit} />
                                    </View>
                                    <View style={{flex: 1, marginLeft: 5}}>
                                        <Text style={styles.label}>Category</Text>
                                        <TextInput placeholder="General" placeholderTextColor="#666" style={styles.input} onChangeText={handleChange('category')} value={values.category} />
                                    </View>
                                </View>

                                <View style={styles.switchRow}>
                                    <Text style={styles.label}>Flexible Sale (By Price)?</Text>
                                    <Switch value={Boolean(values.allowSaleByPrice)} onValueChange={(val) => { setFieldValue('allowSaleByPrice', val); }} />                                    
                                </View>

                                <AppButton title="Save New Item" onPress={() => handleSubmit()} />
                                <TouchableOpacity style={styles.cancelBtn} onPress={() => setModalVisible(false)}>
                                    <Text style={styles.cancelText}>Cancel</Text>
                                </TouchableOpacity>
                            </View>
                            )}
                        </Formik>
                    )}
                </ScrollView>
            </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
};

// ... keep existing StyleSheet
const styles = StyleSheet.create({
  container: { flex: 1, padding: 15, backgroundColor: '#f5f5f5' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between' },
  title: { fontSize: 18, fontWeight: 'bold' },
  category: { fontSize: 12, color: '#007bff', marginBottom: 2 },
  subtitle: { color: '#666', marginTop: 4 },
  costText: { fontSize: 12, color: '#888', marginTop: 2, fontStyle: 'italic' },
  price: { fontSize: 16, color: 'green', fontWeight: 'bold' },
  tag: { fontSize: 10, backgroundColor: '#e3f2fd', padding: 4, borderRadius: 4, color: '#1976d2', marginTop: 4 },
  actionRow: { flexDirection: 'row', marginTop: 12 },
  iconBtn: { marginLeft: 15, padding: 6, backgroundColor: '#f0f0f0', borderRadius: 20 },
  warningText: { color: '#d32f2f', fontSize: 12, marginBottom: 20, textAlign: 'center', fontStyle: 'italic' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: '#fff', padding: 20, borderRadius: 10, maxHeight: '95%' },
  input: { borderWidth: 1, borderColor: '#ccc', padding: 12, marginBottom: 10, borderRadius: 8, fontSize: 16, color: '#000' },
  label: { fontWeight: '600', marginBottom: 5, color: '#333' },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  errorText: { color: 'red', fontSize: 12, marginBottom: 5 },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  cancelBtn: { marginTop: 15, alignItems: 'center', padding: 10 },
  header: { fontSize: 22, fontWeight: 'bold', marginBottom: 5, textAlign: 'center' },
  subHeader: { fontSize: 14, color: '#666', marginBottom: 5, textAlign: 'center', fontWeight: 'bold' },
  cancelText: { color: 'red', fontSize: 16 },
  placeholder: { textAlign: 'center', color: '#888', marginTop: 20, fontStyle: 'italic' }
});

export default InventoryScreen;