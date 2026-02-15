import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, FlatList } from 'react-native';
import { useAppContext } from '../context/AppContext';
import { Card } from '../components/Card';
import { isSameDay, isSameWeek, isSameMonth, parseISO } from 'date-fns';
import Ionicons from 'react-native-vector-icons/Ionicons';

const DashboardScreen = () => {
    const { sales, expenses, inventory } = useAppContext();
    const [filter, setFilter] = useState<'day' | 'week' | 'month'>('month');

    // 1. Calculate Inventory Asset Value (Current Stock * Current Cost)
    const inventoryValue = useMemo(() => {
        return inventory.reduce((acc, item) => acc + (item.costPrice * item.quantity), 0);
    }, [inventory]);

    // 2. Filter Logic
    const filteredData = useMemo(() => {
        const now = new Date();
        const filterFn = (dateStr: string) => {
            const d = parseISO(dateStr);
            if (filter === 'day') return isSameDay(d, now);
            if (filter === 'week') return isSameWeek(d, now);
            return isSameMonth(d, now);
        };

        const filteredSales = sales.filter(s => filterFn(s.date));
        const filteredExpenses = expenses.filter(e => filterFn(e.date));

        // Total Revenue
        const totalRevenue = filteredSales.reduce((acc, s) => acc + s.totalPrice, 0);
        
        // Cost of Goods Sold (COGS) = Quantity Sold * Cost Price AT TIME OF SALE
        const totalCOGS = filteredSales.reduce((acc, s) => acc + (s.quantitySold * s.costPriceAtSale), 0);
        
        // Total Expenses
        const totalExpenses = filteredExpenses.reduce((acc, e) => acc + e.amount, 0);

        // Net Profit = (Revenue - COGS) - Expenses
        const grossProfit = totalRevenue - totalCOGS;
        const netProfit = grossProfit - totalExpenses;

        return { totalRevenue, totalExpenses, totalCOGS, grossProfit, netProfit, filteredSales };
    }, [sales, expenses, filter]);

    // 3. Top Selling Items Logic
    const topItems = useMemo(() => {
        const itemMap: Record<string, number> = {};
        filteredData.filteredSales.forEach(sale => {
            if (itemMap[sale.itemName]) {
                itemMap[sale.itemName] += sale.quantitySold;
            } else {
                itemMap[sale.itemName] = sale.quantitySold;
            }
        });
        
        // Convert to array and sort
        return Object.entries(itemMap)
            .map(([name, qty]) => ({ name, qty }))
            .sort((a, b) => b.qty - a.qty)
            .slice(0, 5); // Top 5
    }, [filteredData.filteredSales]);

    return (
        <ScrollView style={styles.container}>
            <Text style={styles.header}>Dashboard</Text>

            <View style={styles.filterRow}>
                {['day', 'week', 'month'].map((f) => (
                    <TouchableOpacity 
                        key={f} 
                        style={[styles.filterBtn, filter === f && styles.activeFilter]}
                        onPress={() => setFilter(f as any)}>
                        <Text style={filter === f ? styles.activeText : styles.text}>{f.toUpperCase()}</Text>
                    </TouchableOpacity>
                ))}
            </View>

            <View style={styles.cardContainer}>
                <DashboardCard title="Net Profit" value={filteredData.netProfit.toFixed(2)} color={filteredData.netProfit >= 0 ? "#2196f3" : "#d32f2f"} icon="cash" />
                <View style={{flexDirection:'row', justifyContent:'space-between'}}>
                     <View style={{flex:1, marginRight:5}}>
                        <DashboardCard title="Revenue" value={filteredData.totalRevenue.toFixed(2)} color="#4caf50" icon="trending-up" small />
                     </View>
                     <View style={{flex:1, marginLeft:5}}>
                        <DashboardCard title="Expenses" value={filteredData.totalExpenses.toFixed(2)} color="#f44336" icon="trending-down" small />
                     </View>
                </View>
                <DashboardCard title="Cost of Goods (COGS)" value={filteredData.totalCOGS.toFixed(2)} color="#ff9800" icon="cart" small />
                <DashboardCard title="Inventory Value" value={inventoryValue.toFixed(2)} color="#607d8b" icon="layers" small />
            </View>

            {/* Top Selling Items Section */}
            <Text style={styles.sectionHeader}>Top Selling Items ({filter})</Text>
            {topItems.length > 0 ? (
                topItems.map((item, index) => (
                    <View key={index} style={styles.listItem}>
                        <Text style={styles.listText}>{index + 1}. {item.name}</Text>
                        <Text style={styles.listQty}>{item.qty.toFixed(2)} sold</Text>
                    </View>
                ))
            ) : (
                <Text style={{color:'#999', textAlign:'center', marginTop:10}}>No sales in this period.</Text>
            )}
            
            <View style={{height: 50}} />
        </ScrollView>
    );
};

const DashboardCard = ({ title, value, color, icon, small }: { title: string, value: string, color: string, icon: any, small?: boolean }) => (
    <Card style={{ borderLeftWidth: 5, borderLeftColor: color, flexDirection: 'row', alignItems: 'center', padding: small ? 10 : 20 }}>
        <View style={{ padding: 10, backgroundColor: color + '20', borderRadius: 10, marginRight: 15 }}>
             <Ionicons name={icon} size={small ? 20 : 24} color={color} />
        </View>
        <View>
            <Text style={[styles.cardTitle, { fontSize: small ? 12 : 14 }]}>{title}</Text>
            <Text style={[styles.cardValue, { color, fontSize: small ? 20 : 28 }]}>{value}</Text>
        </View>
    </Card>
);

const styles = StyleSheet.create({
    container: { flex: 1, padding: 20, backgroundColor: '#f8f9fa' },
    header: { fontSize: 28, fontWeight: 'bold', marginBottom: 20, color: '#333' },
    sectionHeader: { fontSize: 18, fontWeight: 'bold', marginTop: 20, marginBottom: 10, color: '#444' },
    filterRow: { flexDirection: 'row', justifyContent: 'center', marginBottom: 25 },
    filterBtn: { paddingVertical: 8, paddingHorizontal: 20, borderRadius: 20, backgroundColor: '#e0e0e0', marginHorizontal: 5 },
    activeFilter: { backgroundColor: '#333' },
    text: { color: '#555', fontWeight: '600' },
    activeText: { color: '#fff', fontWeight: '600' },
    cardContainer: { flexDirection: 'column' },
    cardTitle: { color: '#888', textTransform: 'uppercase', letterSpacing: 1 },
    cardValue: { fontWeight: 'bold', marginTop: 5 },
    listItem: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#eee' },
    listText: { fontSize: 16, color: '#333' },
    listQty: { fontSize: 16, fontWeight: 'bold', color: '#2e7d32' }
});

export default DashboardScreen;

