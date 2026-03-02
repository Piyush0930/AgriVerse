import React, { useContext, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Dimensions } from 'react-native';
import { ThemeContext } from '../context/ThemeContext';
import { StatusBar } from 'expo-status-bar';
import ScreenHeader from '../components/ScreenHeader';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';

const { width } = Dimensions.get('window');

// Helper to get backend URL
import { API_URL } from '../config';

export default function MarketScreen({ navigation }) {
    const { theme, isDarkMode } = useContext(ThemeContext);
    const currentTheme = theme;

    // Mandi Price State
    const [mandiLoading, setMandiLoading] = useState(false);
    const [selectedCrop, setSelectedCrop] = useState('Onion');
    const [mandiPrices, setMandiPrices] = useState([]);
    const [recommendation, setRecommendation] = useState(null);

    const CROPS = ['Onion', 'Tomato', 'Potato', 'Wheat', 'Rice', 'Cotton', 'Soybean'];

    useEffect(() => {
        fetchMandiPrices();
    }, [selectedCrop]);

    const fetchMandiPrices = async () => {
        setMandiLoading(true);
        try {
            // Simulate network delay for "real feel"
            await new Promise(resolve => setTimeout(resolve, 500));
            const response = await axios.get(`${API_URL}/market/prices?crop=${selectedCrop}`);
            setMandiPrices(response.data.prices);
            setRecommendation(response.data.recommendation);
        } catch (error) {
            console.error(error);
        } finally {
            setMandiLoading(false);
        }
    };

    const renderMandiItem = ({ item, index }) => (
        <View key={index} style={[styles.mandiCard, {
            backgroundColor: currentTheme.colors.card,
            borderColor: index === 0 ? '#4CAF50' : 'transparent',
            borderWidth: index === 0 ? 2 : 0
        }]}>
            <View style={styles.mandiRow}>
                <View>
                    <Text style={[styles.mandiName, { color: currentTheme.colors.text }]}>{item.name}</Text>
                    <Text style={[styles.mandiDist, { color: currentTheme.colors.textSecondary }]}>{item.district} • {item.distance} km</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                    <Text style={[styles.mandiPrice, { color: index === 0 ? '#4CAF50' : currentTheme.colors.primary }]}>₹{item.price}/qt</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Ionicons name={item.trend === 'up' ? "arrow-up" : "arrow-down"} size={12} color={item.trend === 'up' ? "green" : "red"} />
                        <Text style={{ fontSize: 10, color: item.trend === 'up' ? "green" : "red", marginLeft: 2 }}>{item.trend === 'up' ? "Rising" : "Falling"}</Text>
                    </View>
                </View>
            </View>
            {index === 0 && (
                <View style={styles.bestPriceBadge}>
                    <Text style={styles.bestPriceText}>🏆 Best Place to Sell</Text>
                </View>
            )}
        </View>
    );

    return (
        <View style={[styles.container, { backgroundColor: currentTheme.colors.background }]}>
            <StatusBar style={isDarkMode ? "light" : "dark"} />
            <ScreenHeader title="Agri Market" />

            {/* SELL TAB CONTENT */}
            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

                {/* Crop Selector */}
                <Text style={[styles.label, { color: currentTheme.colors.text, marginTop: 10 }]}>Select Crop to Sell:</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.cropSelector}>
                    {CROPS.map(crop => (
                        <TouchableOpacity
                            key={crop}
                            style={[styles.cropChip, selectedCrop === crop ? { backgroundColor: currentTheme.colors.primary } : { backgroundColor: currentTheme.colors.card }]}
                            onPress={() => setSelectedCrop(crop)}
                        >
                            <Text style={[styles.cropText, selectedCrop === crop ? { color: '#FFF' } : { color: currentTheme.colors.text }]}>{crop}</Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>

                {mandiLoading ? (
                    <ActivityIndicator size="large" color={currentTheme.colors.primary} style={{ marginTop: 50 }} />
                ) : (
                    <>
                        {/* Recommendation Card */}
                        {recommendation && (
                            <View style={styles.recCard}>
                                <View>
                                    <Text style={styles.recTitle}>Best Price: {recommendation.market}</Text>
                                    <Text style={styles.recSubtitle}>Active price is higher by ₹{recommendation.gain}</Text>
                                </View>
                                <View style={{ backgroundColor: 'rgba(255,255,255,0.2)', padding: 10, borderRadius: 10 }}>
                                    <Text style={{ color: '#FFF', fontWeight: 'bold', fontSize: 18 }}>₹{recommendation.price}</Text>
                                </View>
                            </View>
                        )}

                        {/* Mandi List */}
                        <Text style={[styles.sectionTitle, { color: currentTheme.colors.text, marginTop: 25 }]}>Live Market Prices</Text>
                        {mandiPrices.map((item, index) => renderMandiItem({ item, index }))}
                    </>
                )}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    scrollContent: { padding: 15, paddingBottom: 100 },

    // Mandi Styles
    label: { fontSize: 16, fontWeight: 'bold', marginBottom: 10, marginLeft: 5 },
    cropSelector: { marginBottom: 20, paddingLeft: 5, maxHeight: 50 },
    cropChip: {
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 20,
        marginRight: 10,
        elevation: 1,
        height: 40,
        justifyContent: 'center',
    },
    cropText: { fontWeight: '600' },

    recCard: {
        backgroundColor: '#2E7D32', // Deep Green
        borderRadius: 15,
        padding: 20,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        elevation: 4,
        marginHorizontal: 5
    },
    recTitle: { color: '#FFF', fontSize: 18, fontWeight: 'bold' },
    recSubtitle: { color: '#FFF', opacity: 0.9, marginTop: 5, fontSize: 12 },

    mandiCard: {
        borderRadius: 12,
        padding: 15,
        marginBottom: 10,
        elevation: 2,
        marginHorizontal: 5
    },
    mandiRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    mandiName: { fontSize: 16, fontWeight: 'bold' },
    mandiDist: { fontSize: 12, marginTop: 2 },
    mandiPrice: { fontSize: 18, fontWeight: 'bold' },
    bestPriceBadge: {
        backgroundColor: '#E8F5E9',
        paddingVertical: 5,
        paddingHorizontal: 10,
        borderRadius: 5,
        marginTop: 10,
        alignSelf: 'flex-start'
    },
    bestPriceText: { color: '#2E7D32', fontWeight: 'bold', fontSize: 12 },

    sectionTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 15, marginLeft: 5 }
});
