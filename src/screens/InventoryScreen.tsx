import React, { useState } from 'react';
import { View, FlatList, Text, StyleSheet, Modal, TouchableOpacity, TextInput, Switch, KeyboardAvoidingView, ScrollView, Platform } from 'react-native';
import { useAppContext } from '../context/AppContext';
import { Card } from '../components/Card';
import { AppButton } from '../components/AppButton';
import { Formik } from 'formik';
import * as Yup from 'yup';

const InventoryScreen = () => {
  const { inventory, addNewItem } = useAppContext();
  const [modalVisible, setModalVisible] = useState(false);

  const validationSchema = Yup.object().shape({
    name: Yup.string().required('Required'),
    costPrice: Yup.number().required('Required').positive(),
    sellingPrice: Yup.number().required('Required').positive(),
    quantity: Yup.number().required('Required').min(0),
    unit: Yup.string().required('Required'),
  });

  return (
    <View style={styles.container}>
      <AppButton title="+ Add / Restock Item" onPress={() => setModalVisible(true)} color="#007bff" />

      <FlatList
        data={inventory}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <Card>
            <View style={styles.cardRow}>
                <View>
                    <Text style={styles.title}>{item.name}</Text>
                    <Text style={styles.subtitle}>Stock: {item.quantity.toFixed(2)} {item.unit}</Text>
                    <Text style={styles.costText}>Avg Cost: {item.costPrice.toFixed(2)}</Text>
                </View>
                <View style={{alignItems: 'flex-end'}}>
                    <Text style={styles.price}>{item.sellingPrice.toFixed(2)}</Text>
                    {item.allowSaleByPrice === 1 && <Text style={styles.tag}>Flexible Sale</Text>}
                </View>
            </View>
          </Card>
        )}
      />

      {/* Add / Update Item Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <KeyboardAvoidingView 
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={styles.modalOverlay}
        >
            <View style={styles.modalContent}>
                <Text style={styles.header}>Add / Restock Item</Text>
                <Text style={styles.subHeader}>If item exists, stock will be added & cost averaged.</Text>
                
                <ScrollView showsVerticalScrollIndicator={false}>
                    <Formik
                        initialValues={{ name: '', costPrice: '', sellingPrice: '', quantity: '', unit: 'kg', allowSaleByPrice: false }}
                        validationSchema={validationSchema}
                        onSubmit={async (values, { resetForm }) => {
                            await addNewItem({
                                name: values.name,
                                costPrice: parseFloat(values.costPrice),
                                sellingPrice: parseFloat(values.sellingPrice),
                                quantity: parseFloat(values.quantity),
                                unit: values.unit,
                                allowSaleByPrice: values.allowSaleByPrice ? 1 : 0
                            });
                            resetForm();
                            setModalVisible(false);
                        }}
                    >
                        {({ handleChange, handleSubmit, values, setFieldValue, errors, touched }) => (
                        <View>
                            <Text style={styles.label}>Item Name</Text>
                            <TextInput placeholder="e.g. Rice" style={styles.input} onChangeText={handleChange('name')} value={values.name} />
                            {touched.name && errors.name && <Text style={styles.errorText}>{errors.name}</Text>}

                            <View style={styles.row}>
                                <View style={{flex: 1, marginRight: 5}}>
                                    <Text style={styles.label}>Cost Price (Buy)</Text>
                                    <TextInput placeholder="0.00" keyboardType="numeric" style={styles.input} onChangeText={handleChange('costPrice')} value={values.costPrice} />
                                </View>
                                <View style={{flex: 1, marginLeft: 5}}>
                                    <Text style={styles.label}>Selling Price</Text>
                                    <TextInput placeholder="0.00" keyboardType="numeric" style={styles.input} onChangeText={handleChange('sellingPrice')} value={values.sellingPrice} />
                                </View>
                            </View>

                            <Text style={styles.label}>Quantity to Add</Text>
                            <TextInput placeholder="e.g. 50" keyboardType="numeric" style={styles.input} onChangeText={handleChange('quantity')} value={values.quantity} />

                            <Text style={styles.label}>Unit Type</Text>
                            <TextInput placeholder="e.g. kg, liter, pcs" style={styles.input} onChangeText={handleChange('unit')} value={values.unit} />
                            
                            <View style={styles.switchRow}>
                                <Text style={styles.label}>Allow Sale by Price?</Text>
                            <Switch   value={Boolean(values.allowSaleByPrice)} 
                                onValueChange={(val) => { 
                                    setFieldValue('allowSaleByPrice', val); 
                                }} 
                            />
                            </View>

                            <AppButton title="Save / Restock" onPress={() => handleSubmit()} />
                            <TouchableOpacity style={styles.cancelBtn} onPress={() => setModalVisible(false)}>
                                <Text style={styles.cancelText}>Cancel</Text>
                            </TouchableOpacity>
                        </View>
                        )}
                    </Formik>
                </ScrollView>
            </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 15, backgroundColor: '#f5f5f5' },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between' },
  title: { fontSize: 18, fontWeight: 'bold' },
  subtitle: { color: '#666', marginTop: 4 },
  costText: { fontSize: 12, color: '#888', marginTop: 2, fontStyle: 'italic' },
  price: { fontSize: 16, color: 'green', fontWeight: 'bold' },
  tag: { fontSize: 10, backgroundColor: '#e3f2fd', padding: 4, borderRadius: 4, color: '#1976d2', marginTop: 4 },
  
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: '#fff', padding: 20, borderRadius: 10, maxHeight: '90%' },
  
  input: { borderWidth: 1, borderColor: '#ccc', padding: 12, marginBottom: 10, borderRadius: 8, fontSize: 16 },
  label: { fontWeight: '600', marginBottom: 5, color: '#333' },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  errorText: { color: 'red', fontSize: 12, marginBottom: 5 },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, marginTop: 10 },
  cancelBtn: { marginTop: 15, alignItems: 'center', padding: 10 },
  header: { fontSize: 22, fontWeight: 'bold', marginBottom: 5, textAlign: 'center' },
  subHeader: { fontSize: 12, color: '#666', marginBottom: 20, textAlign: 'center' },
  cancelText: { color: 'red', fontSize: 16 }
});

export default InventoryScreen;
