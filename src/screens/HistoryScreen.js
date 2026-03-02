import React, { useEffect, useState, useContext } from 'react';
import { View, Text, StyleSheet, FlatList, Image, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { LanguageContext } from '../context/LanguageContext';
import { ThemeContext } from '../context/ThemeContext';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import ScreenHeader from '../components/ScreenHeader';

export default function HistoryScreen({ navigation }) {
    const { BASE_URL, userToken } = useContext(AuthContext);
    const { t, language } = useContext(LanguageContext);
    const { theme, isDarkMode } = useContext(ThemeContext);
    const currentTheme = theme;

    const [scans, setScans] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const fetchHistory = async () => {
        try {
            if (!userToken) {
                setLoading(false);
                return;
            }
            const response = await axios.get(`${BASE_URL}/scans`, {
                headers: { Authorization: `Bearer ${userToken}` },
            });
            if (response.data.success) {
                setScans(response.data.data);
            }
        } catch (error) {
            console.error("Error fetching history:", error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useFocusEffect(
        React.useCallback(() => {
            fetchHistory();
        }, [userToken])
    );

    const onRefresh = () => {
        setRefreshing(true);
        fetchHistory();
    };

    const renderItem = ({ item }) => {
        const localizedPlantName = item.fullAnalysis?.[language]?.plant_name || item.plantName || t.unknownPlant;
        const localizedDiseaseName = item.fullAnalysis?.[language]?.disease_detected || item.diseaseName;

        return (
            <TouchableOpacity
                style={[styles.card, { backgroundColor: currentTheme.colors.card, borderColor: currentTheme.colors.cardBorder }]}
                onPress={() => navigation.navigate('ScanDetail', { scan: item })}
            >
                <Image
                    source={{ uri: `data:image/jpeg;base64,${item.imageUrl}` }}
                    style={styles.thumbnail}
                />
                <View style={styles.cardContent}>
                    <Text style={[styles.plantName, { color: currentTheme.colors.text }]}>{localizedPlantName}</Text>
                    <Text style={[styles.diseaseName, { color: currentTheme.colors.textSecondary }]}>{localizedDiseaseName}</Text>
                    <Text style={[styles.date, { color: currentTheme.colors.textSecondary }]}>
                        {new Date(item.date).toLocaleDateString()}
                    </Text>
                </View>
                <Ionicons name="chevron-forward" size={24} color={currentTheme.colors.textSecondary} />
            </TouchableOpacity>
        );
    };

    return (
        <View style={[styles.container, { backgroundColor: currentTheme.colors.background }]}>
            <StatusBar style={isDarkMode ? "light" : "dark"} />
            <ScreenHeader
                title={t.scanHistory}
                showBackButton={true}
                onBackPress={() => navigation.goBack()}
            />

            {loading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={currentTheme.colors.primary} />
                </View>
            ) : scans.length === 0 ? (
                <View style={styles.center}>
                    <Ionicons name="time-outline" size={60} color={currentTheme.colors.textSecondary} />
                    <Text style={[styles.emptyText, { color: currentTheme.colors.textSecondary }]}>{t.noScans}</Text>
                </View>
            ) : (
                <FlatList
                    data={scans}
                    renderItem={renderItem}
                    keyExtractor={item => item._id}
                    contentContainerStyle={styles.listContainer}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={currentTheme.colors.primary} />
                    }
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        paddingVertical: 20,
        paddingHorizontal: 20,
        borderBottomWidth: 1,
        alignItems: 'center',
    },
    headerTitle: {
        fontSize: 22,
        fontWeight: 'bold',
    },
    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyText: {
        marginTop: 10,
        fontSize: 16,
    },
    listContainer: {
        padding: 20,
        paddingBottom: 100,
    },
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 12,
        padding: 10,
        marginBottom: 15,
        borderWidth: 1,
    },
    thumbnail: {
        width: 60,
        height: 60,
        borderRadius: 8,
        marginRight: 15,
        backgroundColor: '#333',
    },
    cardContent: {
        flex: 1,
    },
    plantName: {
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    diseaseName: {
        fontSize: 14,
        marginBottom: 4,
    },
    date: {
        fontSize: 12,
    },
});
