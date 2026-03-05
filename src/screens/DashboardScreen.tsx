import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator, Platform } from 'react-native';
import { useAppContext } from '../context/AppContext';
import { Card } from '../components/Card';
import { isSameDay, isSameWeek, isSameMonth, parseISO } from 'date-fns';
import Ionicons from '@expo/vector-icons/Ionicons';
import DateTimePicker from '@react-native-community/datetimepicker';

const DashboardScreen = () => {
    const { isDBLoading, sales = [], expenses = [], inventory = [], exportData } = useAppContext();

    // const [filter, setFilter] = useState<'day' | 'week' | 'month' | 'custom'>('month');
    const [filter, setFilter] = useState<'day' | 'week' | 'month' | 'custom'>('day');
    // NEW: Proper Date Object States for Custom Filtering
    const [customStart, setCustomStart] = useState<Date | null>(null);
    const [customEnd, setCustomEnd] = useState<Date | null>(null);
    const [showPicker, setShowPicker] = useState<'start' | 'end' | null>(null);
    React.useEffect(() => {
        setFilter('day');
    }, []);
    // Filter Logic updated to use Date Objects and apply to everything
    const filteredData = useMemo(() => {
        const now = new Date();
        const safeSales = sales || [];
        const safeExpenses = expenses || [];
        const safeInventory = inventory || [];

        const filterFn = (dateStr?: string) => {
            if (!dateStr) return false;
            try {
                const d = parseISO(dateStr);
                if (filter === 'day') return isSameDay(d, now);
                if (filter === 'week') return isSameWeek(d, now);
                if (filter === 'month') return isSameMonth(d, now);
                if (filter === 'custom') {
                    if (!customStart || !customEnd) return true; // Show all if dates aren't fully selected

                    // Reset times to cover the whole day
                    const start = new Date(customStart);
                    start.setHours(0, 0, 0, 0);

                    const end = new Date(customEnd);
                    end.setHours(23, 59, 59, 999);

                    return d >= start && d <= end;
                }
                return false;
            } catch (e) {
                return false;
            }
        };

        const filteredSales = safeSales.filter(s => filterFn(s.date));
        const filteredExpenses = safeExpenses.filter(e => filterFn(e.date));
        // NEW: Filter inventory by creation date to see what was added in this period
        const filteredInventory = safeInventory.filter(i => filterFn(i.createdAt));

        const totalRevenue = filteredSales.reduce((acc, s) => acc + (s.totalPrice || 0), 0);
        const totalCOGS = filteredSales.reduce((acc, s) => acc + ((s.quantitySold || 0) * (s.costPriceAtSale || 0)), 0);
        const totalExpenses = filteredExpenses.reduce((acc, e) => acc + (e.amount || 0), 0);

        // Calculate inventory value ONLY for items added in this period
        const periodInventoryValue = filteredInventory.reduce((acc, item) => acc + (item.costPrice * item.quantity), 0);

        const grossProfit = totalRevenue - totalCOGS;
        const netProfit = grossProfit - totalExpenses;

        return { totalRevenue, totalExpenses, totalCOGS, periodInventoryValue, grossProfit, netProfit, filteredSales };
    }, [sales, expenses, inventory, filter, customStart, customEnd]);

    const topItems = useMemo(() => {
        const itemMap: Record<string, number> = {};
        filteredData.filteredSales.forEach(sale => {
            if (itemMap[sale.itemName]) {
                itemMap[sale.itemName] += sale.quantitySold;
            } else {
                itemMap[sale.itemName] = sale.quantitySold;
            }
        });

        return Object.entries(itemMap)
            .map(([name, qty]) => ({ name, qty }))
            .sort((a, b) => b.qty - a.qty)
            .slice(0, 5);
    }, [filteredData.filteredSales]);

    // --- DATE PICKER LOGIC ---
    const handleDateChange = (event: any, selectedDate?: Date) => {
        const currentMode = showPicker;

        // Close picker on Android immediately after selection
        if (Platform.OS === 'android') {
            setShowPicker(null);
        }

        if (event.type === 'dismissed' || !selectedDate) {
            return;
        }

        if (currentMode === 'start') {
            if (customEnd && selectedDate > customEnd) {
                Alert.alert("Invalid Selection", "Start Date cannot be after End Date.");
            } else {
                setCustomStart(selectedDate);
            }
        } else if (currentMode === 'end') {
            if (customStart && selectedDate < customStart) {
                Alert.alert("Invalid Selection", "End Date cannot be before Start Date.");
            } else {
                setCustomEnd(selectedDate);
            }
        }

        // For iOS, close after selection logic is processed
        if (Platform.OS === 'ios') {
            setShowPicker(null);
        }
    };

    if (isDBLoading) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                <ActivityIndicator size="large" color="#2e7d32" />
            </View>
        );
    }

    return (
        <ScrollView style={styles.container}>
            <View style={styles.headerRow}>
                <Text style={styles.header}>Dashboard</Text>
                <TouchableOpacity onPress={exportData} style={styles.exportBtn}>
                    <Ionicons name="download-outline" size={18} color="#fff" />
                    <Text style={styles.exportText}>Export</Text>
                </TouchableOpacity>
            </View>

            <View style={styles.filterRow}>
                {['day', 'week', 'month', 'custom'].map((f) => (
                    <TouchableOpacity
                        key={f}
                        style={[styles.filterBtn, filter === f && styles.activeFilter]}
                        onPress={() => setFilter(f as any)}>
                        <Text style={filter === f ? styles.activeText : styles.text}>{f.toUpperCase()}</Text>
                    </TouchableOpacity>
                ))}
            </View>

            {/* --- NEW NATIVE DATE PICKER UI --- */}
            {filter === 'custom' && (
                <View style={styles.customDateContainer}>
                    <TouchableOpacity style={styles.dateBtn} onPress={() => setShowPicker('start')}>
                        <Text style={styles.label}>Start Date</Text>
                        <View style={styles.dateDisplay}>
                            <Ionicons name="calendar-outline" size={16} color="#007bff" />
                            <Text style={styles.dateText}>
                                {customStart ? customStart.toLocaleDateString() : 'Select Start'}
                            </Text>
                        </View>
                    </TouchableOpacity>

                    <Ionicons name="arrow-forward-outline" size={20} color="#999" style={{ alignSelf: 'center' }} />

                    <TouchableOpacity style={styles.dateBtn} onPress={() => setShowPicker('end')}>
                        <Text style={styles.label}>End Date</Text>
                        <View style={styles.dateDisplay}>
                            <Ionicons name="calendar-outline" size={16} color="#d32f2f" />
                            <Text style={styles.dateText}>
                                {customEnd ? customEnd.toLocaleDateString() : 'Select End'}
                            </Text>
                        </View>
                    </TouchableOpacity>
                </View>
            )}

            {/* Render DatePicker when triggered */}
            {showPicker && (
                <DateTimePicker
                    value={showPicker === 'start' ? (customStart || new Date()) : (customEnd || new Date())}
                    mode="date"
                    display="default"
                    onChange={handleDateChange}
                    maximumDate={new Date()} // Prevent selecting future dates if desired
                />
            )}

            <View style={styles.cardContainer}>
                <DashboardCard title="Net Profit" value={`${Math.round(filteredData.netProfit)}`} color={filteredData.netProfit >= 0 ? "#2196f3" : "#d32f2f"} icon="cash-outline" />
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <View style={{ flex: 1, marginRight: 5 }}>
                        <DashboardCard title="Revenue" value={`${Math.round(filteredData.totalRevenue)}`} color="#4caf50" icon="trending-up-outline" small />
                    </View>
                    <View style={{ flex: 1, marginLeft: 5 }}>
                        <DashboardCard title="Expenses" value={`${Math.round(filteredData.totalExpenses)}`} color="#f44336" icon="trending-down-outline" small />
                    </View>
                </View>
                <DashboardCard title="Cost of Goods (COGS)" value={`${Math.round(filteredData.totalCOGS)}`} color="#ff9800" icon="cart-outline" small />

                {/* Dynamically reads Period Inventory Value or All-Time depending on filter */}
                <DashboardCard
                    title={filter === 'custom' ? "Inventory Added (Period)" : "Current Inventory Value"}
                    value={`${Math.round(filteredData.periodInventoryValue)}`}
                    color="#607d8b"
                    icon="layers-outline"
                    small
                />
            </View>

            <Text style={styles.sectionHeader}>Top Selling Items</Text>
            {topItems.length > 0 ? (
                topItems.map((item, index) => (
                    <View key={index} style={styles.listItem}>
                        <Text style={styles.listText}>{index + 1}. {item.name}</Text>
                        <Text style={styles.listQty}>{item.qty.toFixed(2)} sold</Text>
                    </View>
                ))
            ) : (
                <Text style={{ color: '#999', textAlign: 'center', marginTop: 10 }}>No sales in this period.</Text>
            )}
            <View style={{ height: 50 }} />
        </ScrollView>
    );
};

const DashboardCard = ({ title, value, color, icon, small }: { title: string, value: string, color: string, icon: any, small?: boolean }) => (
    <Card style={{ borderLeftWidth: 5, borderLeftColor: color, flexDirection: 'row', alignItems: 'center', padding: small ? 12 : 20, marginBottom: 10 }}>
        <View style={{ padding: 10, backgroundColor: color + '20', borderRadius: 10, marginRight: 15 }}>
            <Ionicons name={icon} size={small ? 20 : 26} color={color} />
        </View>
        <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { fontSize: small ? 11 : 13 }]}>{title}</Text>
            <Text style={[styles.cardValue, { color, fontSize: small ? 20 : 28 }]}>{value}</Text>
        </View>
    </Card>
);

const styles = StyleSheet.create({
    container: { flex: 1, padding: 20, backgroundColor: '#f8f9fa' },
    headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    header: { fontSize: 28, fontWeight: 'bold', color: '#333' },
    exportBtn: { flexDirection: 'row', backgroundColor: '#2e7d32', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 20, alignItems: 'center' },
    exportText: { color: '#fff', fontWeight: 'bold', marginLeft: 5, fontSize: 12 },
    sectionHeader: { fontSize: 18, fontWeight: 'bold', marginTop: 20, marginBottom: 10, color: '#444' },
    filterRow: { flexDirection: 'row', justifyContent: 'center', marginBottom: 20 },
    filterBtn: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 20, backgroundColor: '#e0e0e0', marginHorizontal: 4 },
    activeFilter: { backgroundColor: '#333' },
    text: { color: '#555', fontWeight: '600', fontSize: 12 },
    activeText: { color: '#fff', fontWeight: '600', fontSize: 12 },
    cardContainer: { flexDirection: 'column' },
    cardTitle: { color: '#888', textTransform: 'uppercase', letterSpacing: 1, fontWeight: '600' },
    cardValue: { fontWeight: 'bold', marginTop: 2 },
    listItem: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#eee' },
    listText: { fontSize: 16, color: '#333' },
    listQty: { fontSize: 16, fontWeight: 'bold', color: '#2e7d32' },

    // Custom Date Range UI
    customDateContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20, padding: 15, backgroundColor: '#fff', borderRadius: 8, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1 },
    dateBtn: { flex: 1, alignItems: 'center' },
    dateDisplay: { flexDirection: 'row', alignItems: 'center', marginTop: 5, backgroundColor: '#f5f5f5', paddingVertical: 8, paddingHorizontal: 15, borderRadius: 20 },
    dateText: { fontSize: 14, fontWeight: 'bold', color: '#333', marginLeft: 8 },
    label: { fontSize: 12, color: '#666', fontWeight: '600', textTransform: 'uppercase' },
});

export default DashboardScreen;