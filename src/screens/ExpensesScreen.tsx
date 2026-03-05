import React, { useState } from 'react';
import { View, FlatList, Text, StyleSheet, Modal, TouchableOpacity, TextInput, Alert, ActivityIndicator } from 'react-native';
import { useAppContext } from '../context/AppContext';
import { Card } from '../components/Card';
import { AppButton } from '../components/AppButton';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Formik } from 'formik';
import * as Yup from 'yup';

const ExpensesScreen = () => {
  const { isDBLoading, expenses = [], recordExpense, deleteExpenseRecord } = useAppContext();
  const [modalVisible, setModalVisible] = useState(false);

  const validationSchema = Yup.object().shape({
    title: Yup.string().required('Required'),
    amount: Yup.number().required('Required').positive('Must be > 0').integer('Whole numbers only'),
    notes: Yup.string()
  });

  const handleDelete = (id: number) => {
      Alert.alert("Delete", "Are you sure?", [
          { text: "Cancel", style: "cancel" },
          { text: "Delete", style: "destructive", onPress: () => deleteExpenseRecord(id) }
      ]);
  };

  if (isDBLoading) {
      return <View style={styles.center}><ActivityIndicator size="large" color="#f44336" /></View>;
  }

  return (
    <View style={styles.container}>
      <AppButton title="+ Add Expense" onPress={() => setModalVisible(true)} color="#f44336" />

      <FlatList
        data={expenses || []}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <Card>
            <View style={styles.cardRow}>
                <View style={{flex: 1}}>
                    <Text style={styles.title}>{item.title}</Text>
                    <Text style={styles.date}>{new Date(item.date).toLocaleDateString()}</Text>
                    {item.notes ? <Text style={styles.notes}>{item.notes}</Text> : null}
                </View>
                <View style={{alignItems: 'flex-end'}}>
                    <Text style={styles.amount}>{Math.round(item.amount)}</Text>
                    <TouchableOpacity onPress={() => handleDelete(item.id)} style={{marginTop: 5, padding: 5}}>
                        <Ionicons name="trash-outline" size={20} color="red" />
                    </TouchableOpacity>
                </View>
            </View>
          </Card>
        )}
        ListEmptyComponent={<Text style={styles.placeholder}>No expenses recorded yet.</Text>}
      />

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
                <Text style={styles.header}>Add Expense</Text>
                <Formik
                    initialValues={{ title: '', amount: '', notes: '' }}
                    validationSchema={validationSchema}
                    onSubmit={async (values, { resetForm }) => {
                        await recordExpense({
                            title: values.title,
                            // Ensure parsing to an integer before saving
                            amount: parseInt(values.amount, 10), 
                            date: new Date().toISOString(),
                            notes: values.notes
                        });
                        resetForm();
                        setModalVisible(false);
                    }}
                >
                    {({ handleChange, handleSubmit, values, setFieldValue, errors, touched }) => (
                        <View>
                            <TextInput 
                                placeholder="Title" 
                                placeholderTextColor="#999" 
                                style={styles.input} 
                                onChangeText={handleChange('title')} 
                                value={values.title} 
                            />
                            {touched.title && errors.title && <Text style={styles.errorText}>{String(errors.title)}</Text>}

                            <TextInput 
                                placeholder="Amount (Whole Number)" 
                                placeholderTextColor="#999" 
                                keyboardType="number-pad" 
                                style={styles.input} 
                                // Auto-strip decimals and non-numeric characters
                                onChangeText={(val) => setFieldValue('amount', val.replace(/[^0-9]/g, ''))} 
                                value={values.amount} 
                            />
                            {touched.amount && errors.amount && <Text style={styles.errorText}>{String(errors.amount)}</Text>}

                            <TextInput 
                                placeholder="Notes (Optional)" 
                                placeholderTextColor="#999" 
                                style={styles.input} 
                                onChangeText={handleChange('notes')} 
                                value={values.notes} 
                            />

                            <AppButton title="Save Expense" onPress={() => handleSubmit()} color="#f44336" />
                            <TouchableOpacity style={styles.cancelBtn} onPress={() => setModalVisible(false)}>
                                <Text style={styles.cancelText}>Cancel</Text>
                            </TouchableOpacity>
                        </View>
                    )}
                </Formik>
            </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 15, backgroundColor: '#f5f5f5' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between' },
  title: { fontSize: 18, fontWeight: 'bold' },
  date: { color: '#888', fontSize: 12, marginTop: 2 },
  notes: { color: '#666', fontSize: 14, marginTop: 4, fontStyle: 'italic' },
  amount: { fontSize: 18, color: '#d32f2f', fontWeight: 'bold' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: '#fff', padding: 20, borderRadius: 10 },
  input: { borderWidth: 1, borderColor: '#ccc', padding: 12, marginBottom: 10, borderRadius: 8, fontSize: 16, color: '#000' },
  errorText: { color: 'red', fontSize: 12, marginBottom: 5 },
  cancelBtn: { marginTop: 15, alignItems: 'center', padding: 10 },
  header: { fontSize: 22, fontWeight: 'bold', marginBottom: 15, textAlign: 'center' },
  cancelText: { color: 'red', fontSize: 16 },
  placeholder: { textAlign: 'center', color: '#888', marginTop: 20, fontStyle: 'italic' }
});

export default ExpensesScreen;