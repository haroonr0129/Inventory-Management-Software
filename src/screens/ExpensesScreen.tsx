import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, FlatList, Modal, TouchableOpacity, Alert } from 'react-native';
import { useAppContext } from '../context/AppContext';
import { Card } from '../components/Card';       
import { AppButton } from '../components/AppButton'; 
import Ionicons from 'react-native-vector-icons/Ionicons';
import { Formik } from 'formik';
import * as Yup from 'yup';

const ExpensesScreen = () => {
  const { expenses, recordExpense } = useAppContext();
  const [modalVisible, setModalVisible] = useState(false);

  const validationSchema = Yup.object().shape({
    title: Yup.string().required('Title is required'),
    amount: Yup.number().required('Amount is required').positive(),
    notes: Yup.string().optional(),
  });

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.headerTitle}>Shop Expenses</Text>
        <TouchableOpacity onPress={() => setModalVisible(true)}>
            <Ionicons name="add-circle" size={40} color="#d32f2f" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={expenses}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <Card> 
            <View style={styles.expenseRow}>
                <View>
                    <Text style={styles.expenseTitle}>{item.title}</Text>
                    <Text style={styles.date}>{new Date(item.date).toLocaleDateString()}</Text>
                    {item.notes ? <Text style={styles.notes}>{item.notes}</Text> : null}
                </View>
                <Text style={styles.amount}>-{item.amount.toFixed(2)}</Text>
            </View>
          </Card>
        )}
      />

      {/* Modal for Adding Expense */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
                <Text style={styles.modalHeader}>Add New Expense</Text>
                
                <Formik
                    initialValues={{ title: '', amount: '', notes: '' }}
                    validationSchema={validationSchema}
                    onSubmit={async (values, { resetForm }) => {
                        try {
                            // recordExpense automatically handles the DB connection now
                            await recordExpense({
                                title: values.title,
                                amount: parseFloat(values.amount),
                                date: new Date().toISOString(),
                                notes: values.notes
                            });
                            Alert.alert("Success", "Expense added!");
                            resetForm();
                            setModalVisible(false);
                        } catch (error) {
                            Alert.alert("Error", "Could not save expense");
                        }
                    }}
                >
                    {({ handleChange, handleSubmit, values, errors, touched }) => (
                        <View>
                            <TextInput 
                                placeholder="Expense Title (e.g. Electricity)" 
                                style={styles.input} 
                                onChangeText={handleChange('title')} 
                                value={values.title} 
                            />
                            {touched.title && errors.title && <Text style={styles.errorText}>{errors.title}</Text>}

                            <TextInput 
                                placeholder="Amount " 
                                keyboardType="numeric" 
                                style={styles.input} 
                                onChangeText={handleChange('amount')} 
                                value={values.amount} 
                            />
                            {touched.amount && errors.amount && <Text style={styles.errorText}>{errors.amount}</Text>}

                            <TextInput 
                                placeholder="Notes (Optional)" 
                                style={styles.input} 
                                onChangeText={handleChange('notes')} 
                                value={values.notes} 
                            />

                            <AppButton title="Save Expense" onPress={() => handleSubmit()} color="#d32f2f" />
                            
                            <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.cancelBtn}>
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
  container: { flex: 1, padding: 20, backgroundColor: '#f8f9fa' },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  headerTitle: { fontSize: 24, fontWeight: 'bold', color: '#333' },
  expenseRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  expenseTitle: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  date: { fontSize: 12, color: '#666', marginTop: 2 },
  notes: { fontSize: 12, color: '#888', marginTop: 2, fontStyle: 'italic' },
  amount: { fontSize: 18, fontWeight: 'bold', color: '#d32f2f' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: '#fff', padding: 20, borderRadius: 10 },
  modalHeader: { fontSize: 20, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
  input: { borderWidth: 1, borderColor: '#ddd', padding: 12, borderRadius: 8, marginBottom: 10, fontSize: 16 },
  errorText: { color: 'red', fontSize: 12, marginBottom: 5 },
  cancelBtn: { marginTop: 10, alignItems: 'center' },
  cancelText: { color: '#666' }
});

export default ExpensesScreen;

