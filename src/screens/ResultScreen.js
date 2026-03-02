import React, { useEffect, useState, useContext } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Alert, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import ResultCard from '../components/ResultCard';
import { ThemeContext } from '../context/ThemeContext';
import { StatusBar } from 'expo-status-bar';
import ScreenHeader from '../components/ScreenHeader';

export default function ResultScreen({ route, navigation }) {
    const { image } = route.params;
    const { BASE_URL, userToken } = useContext(AuthContext); // Get userToken
    const { theme, isDarkMode } = useContext(ThemeContext);
    const [loading, setLoading] = useState(true);
    const [result, setResult] = useState(null);

    const currentTheme = theme;

    useEffect(() => {
        analyzeImage();
    }, []);

    const analyzeImage = async () => {
        try {
            const headers = userToken ? { Authorization: `Bearer ${userToken}` } : {};
            const response = await axios.post(
                `${BASE_URL}/analyze`,
                { image: image.base64 },
                { headers }
            );

            console.log("Analysis Result:", response.data);
            if (response.data.success) {
                setResult(response.data.data);
            } else {
                Alert.alert("Error", "Failed to analyze image.");
                navigation.goBack();
            }
        } catch (error) {
            console.error("Analysis Error:", error);
            Alert.alert("Error", "Something went wrong during analysis.");
            navigation.goBack();
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={[styles.container, { backgroundColor: currentTheme.colors.background }]}>
            <StatusBar style={isDarkMode ? "light" : "dark"} />
            <ScreenHeader
                title="Analysis Result"
                showBackButton={true}
                onBackPress={() => navigation.goBack()}
            />

            {loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={currentTheme.colors.primary} />
                    <Text style={[styles.loadingText, { color: currentTheme.colors.textSecondary }]}>Analyzing Plant...</Text>
                </View>
            ) : (
                <ScrollView contentContainerStyle={styles.scrollContent}>
                    <ResultCard result={result} />
                </ScrollView>
            )}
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
    backText: {
        fontSize: 18,
    },
    title: {
        fontSize: 20,
        fontWeight: 'bold',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        marginTop: 20,
        fontSize: 16,
    },
    scrollContent: {
        padding: 20,
    },
});
