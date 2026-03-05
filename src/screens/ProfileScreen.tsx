import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, Alert, ScrollView, TouchableOpacity } from 'react-native';
import { useAppContext } from '../context/AppContext';
import { AppButton } from '../components/AppButton';
import { Card } from '../components/Card';
import Ionicons from '@expo/vector-icons/Ionicons';

const ProfileScreen = () => {
    // FIX: Added restoreAutoBackup to the destructured context here
    const { 
        shopName, setShopName, 
        inventory, sales, expenses,
        createLocalBackup, importBackup, restoreAutoBackup,
        lastBackupDate, backupStatus 
    } = useAppContext();
    
    // Toggle state for Editing Shop Name
    const [isEditingName, setIsEditingName] = useState(false);
    const [nameInput, setNameInput] = useState(shopName);

    const handleSaveName = () => {
        if (!nameInput.trim()) {
            Alert.alert("Error", "Shop name cannot be empty");
            return;
        }
        setShopName(nameInput);
        setIsEditingName(false);
        Alert.alert("Success", "Shop Name Updated!");
    };

    return (
        <ScrollView style={styles.container}>
            <Text style={styles.header}>Shop Settings</Text>

            <Card style={styles.card}>
                <Text style={styles.label}>Shop Name</Text>
                
                {isEditingName ? (
                    <View style={styles.editRow}>
                        <TextInput 
                            style={[styles.input, { flex: 1, marginBottom: 0 }]} 
                            value={nameInput} 
                            onChangeText={setNameInput} 
                            placeholderTextColor="#666"
                            autoFocus
                        />
                        <TouchableOpacity onPress={handleSaveName} style={styles.saveIcon}>
                            <Ionicons name="checkmark-circle" size={32} color="#28a745" />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => { setIsEditingName(false); setNameInput(shopName); }} style={styles.cancelIcon}>
                            <Ionicons name="close-circle" size={32} color="#d32f2f" />
                        </TouchableOpacity>
                    </View>
                ) : (
                    <View style={styles.readOnlyRow}>
                        <Text style={styles.shopNameDisplay}>{shopName}</Text>
                        <TouchableOpacity onPress={() => setIsEditingName(true)} style={styles.editBtn}>
                            <Ionicons name="pencil" size={16} color="#007bff" />
                            <Text style={styles.editText}> Edit</Text>
                        </TouchableOpacity>
                    </View>
                )}
            </Card>

            <Text style={styles.header}>Data & Backup Management</Text>
            
            <Card style={styles.card}>
                {/* Statistics */}
                <View style={styles.statsRow}>
                    <View style={styles.stat}>
                        <Text style={styles.statVal}>{inventory.length}</Text>
                        <Text style={styles.statLabel}>Products</Text>
                    </View>
                    <View style={styles.stat}>
                        <Text style={styles.statVal}>{sales.length}</Text>
                        <Text style={styles.statLabel}>Sales</Text>
                    </View>
                    <View style={styles.stat}>
                        <Text style={styles.statVal}>{expenses.length}</Text>
                        <Text style={styles.statLabel}>Expenses</Text>
                    </View>
                </View>

                {/* Backup Metadata */}
                <View style={styles.backupInfoBox}>
                    <Text style={styles.backupText}>
                        <Text style={{fontWeight: 'bold'}}>Last Auto-Backup: </Text>
                        {lastBackupDate ? lastBackupDate : 'Never'}
                    </Text>
                    <Text style={styles.backupText}>
                        <Text style={{fontWeight: 'bold'}}>Status: </Text>
                        <Text style={{ color: backupStatus === 'Failed' ? 'red' : '#28a745' }}>{backupStatus}</Text>
                    </Text>
                    <Text style={styles.note}>Backups are created automatically once a day.</Text>
                </View>

                <View style={{ marginTop: 15 }}>
                    <AppButton 
                        title="Create & Share Manual Backup" 
                        onPress={() => createLocalBackup()} 
                        color="#2e7d32" 
                    />
                    
                    <View style={{height: 10}} />

                    {/* FIX: Ensure onPress has the valid function reference without empty brackets */}
                    <AppButton 
                        title="Restore Last Auto-Backup" 
                        onPress={restoreAutoBackup} 
                        color="#ff9800" 
                    />
                    
                    <View style={{height: 10}} />
                    
                    <AppButton 
                        title="Restore from File (Drive/Downloads)" 
                        onPress={importBackup} 
                        color="#d32f2f" 
                    />
                </View>
            </Card>
            
            <View style={{height: 40}}/>
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, padding: 20, backgroundColor: '#f8f9fa' },
    header: { fontSize: 20, fontWeight: 'bold', marginBottom: 15, marginTop: 10, color: '#333' },
    card: { padding: 20, marginBottom: 15 },
    label: { fontWeight: 'bold', marginBottom: 10, color: '#555' },
    
    // Shop Name Edit Styles
    readOnlyRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#f0f0f0', padding: 15, borderRadius: 8 },
    shopNameDisplay: { fontSize: 18, fontWeight: '600', color: '#333' },
    editBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#e3f2fd', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 15 },
    editText: { color: '#007bff', fontWeight: 'bold' },
    editRow: { flexDirection: 'row', alignItems: 'center' },
    input: { borderWidth: 1, borderColor: '#007bff', borderRadius: 8, padding: 10, fontSize: 16, backgroundColor: '#fff', color: '#000' },
    saveIcon: { marginLeft: 10 },
    cancelIcon: { marginLeft: 5 },

    // Stats Styles
    statsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20, borderBottomWidth: 1, borderBottomColor: '#eee', paddingBottom: 15 },
    stat: { alignItems: 'center', flex: 1 },
    statVal: { fontSize: 22, fontWeight: 'bold', color: '#007bff' },
    statLabel: { color: '#666', fontSize: 12, marginTop: 4 },
    
    // Backup Info Styles
    backupInfoBox: { backgroundColor: '#e8f5e9', padding: 15, borderRadius: 8 },
    backupText: { fontSize: 13, color: '#333', marginBottom: 5 },
    note: { fontSize: 11, color: '#666', fontStyle: 'italic', marginTop: 5 }
});

export default ProfileScreen;