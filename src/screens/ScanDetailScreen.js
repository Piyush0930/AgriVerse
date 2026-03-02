import React, { useContext } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ResultCard from '../components/ResultCard'; // Reusing the ResultCard for consistency
import { Ionicons } from '@expo/vector-icons';
import { LanguageContext } from '../context/LanguageContext';
import { ThemeContext } from '../context/ThemeContext';
import { StatusBar } from 'expo-status-bar';
import ScreenHeader from '../components/ScreenHeader';

export default function ScanDetailScreen({ route, navigation }) {
    const { scan } = route.params;
    const { t } = useContext(LanguageContext);
    const { theme, isDarkMode } = useContext(ThemeContext);
    const currentTheme = theme;

    // Construct the result object expected by ResultCard
    const resultData = {
        ...scan.fullAnalysis,
        plant_name: scan.plantName,
        disease_detected: scan.diseaseName,
        confidence: scan.confidence,
    };

    return (
        <View style={[styles.container, { backgroundColor: currentTheme.colors.background }]}>
            <StatusBar style={isDarkMode ? "light" : "dark"} />
            <ScreenHeader
                title={t.scanDetails}
                showBackButton={true}
                onBackPress={() => navigation.goBack()}
            />

            <ScrollView contentContainerStyle={styles.scrollContent}>
                <Text style={[styles.dateLabel, { color: currentTheme.colors.textSecondary }]}>
                    {t.scannedOn} {new Date(scan.date).toLocaleString()}
                </Text>
                <ResultCard result={resultData} />
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 20,
        borderBottomWidth: 1,
    },
    backButton: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    backText: {
        fontSize: 16,
        marginLeft: 5,
    },
    title: {
        fontSize: 20,
        fontWeight: 'bold',
    },
    scrollContent: {
        padding: 20,
    },
    dateLabel: {
        marginBottom: 15,
        textAlign: 'center',
    },
});
