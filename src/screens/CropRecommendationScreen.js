import React, { useState, useContext } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, ActivityIndicator, Modal, FlatList, TouchableWithoutFeedback, Alert } from 'react-native';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { LanguageContext } from '../context/LanguageContext';
import { ThemeContext } from '../context/ThemeContext';
import { AuthContext } from '../context/AuthContext';
import axios from 'axios';
import { StatusBar } from 'expo-status-bar';
import ScreenHeader from '../components/ScreenHeader';

export default function CropRecommendationScreen({ navigation }) {
    const { t } = useContext(LanguageContext);
    const { theme, isDarkMode } = useContext(ThemeContext);
    const { BASE_URL } = useContext(AuthContext);
    const currentTheme = theme;

    const [recommendation, setRecommendation] = useState(null);
    const [soilType, setSoilType] = useState('');
    const [recLoading, setRecLoading] = useState(false);
    const [location, setLocation] = useState(null);
    const [weatherData, setWeatherData] = useState(null);
    const [locLoading, setLocLoading] = useState(false);
    const [soilModalVisible, setSoilModalVisible] = useState(false);

    const soilOptions = [
        "Alluvial Soil",
        "Black Cotton Soil",
        "Red Soil",
        "Laterite Soil",
        "Arid / Desert Soil",
        "Mountain / Forest Soil",
        "Saline / Alkaline Soil",
        "Peaty / Marshy Soil",
        "Loamy Soil",
        "Sandy Soil",
        "Clay Soil"
    ];

    const fetchLocationAndWeather = async () => {
        setLocLoading(true);
        try {
            let { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert('Permission needed', 'Permission to access location was denied');
                return;
            }

            let loc = await Location.getCurrentPositionAsync({});
            const { latitude, longitude } = loc.coords;

            // Reverse Geocode
            let address = await Location.reverseGeocodeAsync({ latitude, longitude });
            let locName = "Unknown Location";
            if (address && address.length > 0) {
                locName = `${address[0].city || address[0].subregion}, ${address[0].region}`;
            }
            setLocation(locName);

            // Fetch Weather (Open-Meteo)
            const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,rain,showers,weather_code&daily=temperature_2m_max,precipitation_sum&timezone=auto`;
            const weatherRes = await axios.get(weatherUrl);
            const current = weatherRes.data.current;
            const daily = weatherRes.data.daily;

            const weatherDesc = `Temp: ${current.temperature_2m}°C, Rain: ${current.rain}mm, Max Temp: ${daily.temperature_2m_max[0]}°C`;
            setWeatherData(weatherDesc);

        } catch (error) {
            console.error(error);
            Alert.alert("Error", "Could not fetch location/weather.");
        } finally {
            setLocLoading(false);
        }
    };

    const getCropRecommendation = async () => {
        if (!soilType.trim()) {
            Alert.alert("Input Required", "Please enter a soil type.");
            return;
        }

        setRecLoading(true);
        setRecommendation(null);
        try {
            const response = await axios.post(`${BASE_URL}/ai/recommend-crop`, {
                soilType: soilType,
                location: location || "User Location (Manual)",
                weather: weatherData || "General seasonal weather"
            });

            if (response.data.success) {
                // Ensure we handle both array (new) and object (old/fallback) formats
                const recData = response.data.data;
                if (recData.recommendations && Array.isArray(recData.recommendations)) {
                    setRecommendation(recData.recommendations);
                } else {
                    // Fallback if AI returns single object structure
                    setRecommendation([recData]);
                }
            }
        } catch (error) {
            console.error(error);
            Alert.alert("Error", "Failed to get recommendation.");
        } finally {
            setRecLoading(false);
        }
    };

    return (
        <View style={[styles.container, { backgroundColor: currentTheme.colors.background }]}>
            <StatusBar style={isDarkMode ? "light" : "dark"} />
            <ScreenHeader
                title="AI Crop Recommendation"
                showBackButton={true}
                onBackPress={() => navigation.goBack()}
            />

            <ScrollView contentContainerStyle={styles.content}>
                <View style={[styles.recommendationSection, { backgroundColor: currentTheme.colors.card, borderColor: currentTheme.colors.border }]}>
                    <View style={styles.recHeader}>
                        <Ionicons name="leaf" size={24} color="#4CAF50" />
                        <Text style={[styles.recTitle, { color: currentTheme.colors.text }]}>AI Crop Recommendation</Text>
                    </View>
                    <Text style={[styles.recSubtitle, { color: currentTheme.colors.textSecondary }]}>Get personalized crop advice based on your soil and local conditions.</Text>

                    <View style={styles.autoFetchContainer}>
                        <TouchableOpacity style={styles.fetchButton} onPress={fetchLocationAndWeather}>
                            {locLoading ? <ActivityIndicator size="small" color="#FFF" /> : <Ionicons name="location" size={20} color="#FFF" />}
                            <Text style={styles.fetchButtonText}>{locLoading ? "Fetching..." : "Use Current Location & Weather"}</Text>
                        </TouchableOpacity>
                    </View>

                    <TextInput
                        style={[styles.input, { color: currentTheme.colors.text, borderColor: currentTheme.colors.border, backgroundColor: currentTheme.colors.background }]}
                        placeholder="Location (e.g. Nasik, MH)"
                        placeholderTextColor={currentTheme.colors.textSecondary}
                        value={location}
                        onChangeText={setLocation}
                    />

                    {weatherData && (
                        <View style={[styles.weatherBadge, { backgroundColor: '#E3F2FD' }]}>
                            <Ionicons name="cloud" size={16} color="#2196F3" />
                            <Text style={[styles.weatherText, { color: '#0D47A1' }]}>{weatherData}</Text>
                        </View>
                    )}

                    {/* Soil Type Dropdown Trigger */}
                    <TouchableOpacity
                        style={[styles.input, {
                            color: currentTheme.colors.text,
                            borderColor: currentTheme.colors.border,
                            backgroundColor: currentTheme.colors.background,
                            flexDirection: 'row',
                            justifyContent: 'space-between',
                            alignItems: 'center'
                        }]}
                        onPress={() => setSoilModalVisible(true)}
                    >
                        <Text style={{ color: soilType ? currentTheme.colors.text : currentTheme.colors.textSecondary }}>
                            {soilType || "Select Soil Type"}
                        </Text>
                        <Ionicons name="chevron-down" size={20} color={currentTheme.colors.textSecondary} />
                    </TouchableOpacity>

                    {/* Soil Selection Modal */}
                    <Modal
                        visible={soilModalVisible}
                        transparent={true}
                        animationType="slide"
                        onRequestClose={() => setSoilModalVisible(false)}
                    >
                        <TouchableWithoutFeedback onPress={() => setSoilModalVisible(false)}>
                            <View style={styles.modalOverlay}>
                                <View style={[styles.modalContent, { backgroundColor: currentTheme.colors.card }]}>
                                    <View style={styles.modalHeader}>
                                        <Text style={[styles.modalTitle, { color: currentTheme.colors.text }]}>Select Soil Type</Text>
                                        <TouchableOpacity onPress={() => setSoilModalVisible(false)}>
                                            <Ionicons name="close" size={24} color={currentTheme.colors.text} />
                                        </TouchableOpacity>
                                    </View>
                                    <FlatList
                                        data={soilOptions}
                                        keyExtractor={(item) => item}
                                        renderItem={({ item }) => (
                                            <TouchableOpacity
                                                style={[styles.soilOption, { borderBottomColor: currentTheme.colors.border }]}
                                                onPress={() => {
                                                    setSoilType(item);
                                                    setSoilModalVisible(false);
                                                }}
                                            >
                                                <Text style={[styles.soilOptionText, { color: currentTheme.colors.text }]}>{item}</Text>
                                                {soilType === item && <Ionicons name="checkmark" size={20} color="#4CAF50" />}
                                            </TouchableOpacity>
                                        )}
                                    />
                                </View>
                            </View>
                        </TouchableWithoutFeedback>
                    </Modal>

                    <TouchableOpacity style={styles.recButton} onPress={getCropRecommendation}>
                        {recLoading ? (
                            <ActivityIndicator color="#FFF" />
                        ) : (
                            <>
                                <Ionicons name="sparkles" size={20} color="#FFF" style={{ marginRight: 8 }} />
                                <Text style={styles.recButtonText}>Get Recommendation</Text>
                            </>
                        )}
                    </TouchableOpacity>

                    {recommendation && Array.isArray(recommendation) && recommendation.map((item, index) => (
                        <View key={index} style={[styles.resultCard, { backgroundColor: currentTheme.colors.background, marginBottom: 15 }]}>
                            <Text style={[styles.resultTitle, { color: currentTheme.colors.primary }]}>{index + 1}. {item.recommended_crop}</Text>
                            <Text style={[styles.resultText, { color: currentTheme.colors.text }]}>{item.reason}</Text>
                            <View style={styles.profitBadge}>
                                <Text style={styles.profitText}>Expected Profit: {item.expected_profit_margin}</Text>
                            </View>
                        </View>
                    ))}
                </View>

            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    content: {
        flexGrow: 1,
        padding: 20,
        paddingBottom: 100,
        alignItems: 'center',
    },
    recommendationSection: {
        width: '100%',
        padding: 20,
        borderRadius: 15,
        borderWidth: 1,
    },
    recHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
    },
    recTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginLeft: 10,
    },
    recSubtitle: {
        fontSize: 14,
        marginBottom: 20,
    },
    input: {
        borderWidth: 1,
        borderRadius: 10,
        padding: 15,
        fontSize: 16,
        marginBottom: 15,
    },
    recButton: {
        backgroundColor: '#4CAF50',
        padding: 15,
        borderRadius: 12,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 20,
    },
    recButtonText: {
        color: '#FFF',
        fontWeight: 'bold',
        fontSize: 16,
    },
    resultCard: {
        padding: 15,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#4CAF50',
    },
    resultTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        marginBottom: 10,
    },
    resultText: {
        fontSize: 15,
        lineHeight: 22,
        marginBottom: 15,
    },
    profitBadge: {
        backgroundColor: '#E8F5E9',
        paddingVertical: 5,
        paddingHorizontal: 10,
        borderRadius: 20,
        alignSelf: 'flex-start',
    },
    profitText: {
        color: '#2E7D32',
        fontWeight: 'bold',
        fontSize: 14,
    },
    autoFetchContainer: {
        marginBottom: 15,
    },
    fetchButton: {
        backgroundColor: '#2196F3',
        padding: 12,
        borderRadius: 10,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    fetchButtonText: {
        color: '#FFF',
        fontWeight: 'bold',
        fontSize: 14,
    },
    weatherBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 10,
        borderRadius: 8,
        marginBottom: 15,
        gap: 8,
    },
    weatherText: {
        fontSize: 13,
        fontWeight: '600',
        flex: 1,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        padding: 20,
        maxHeight: '50%',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 15,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    soilOption: {
        paddingVertical: 15,
        borderBottomWidth: 1,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    soilOptionText: {
        fontSize: 16,
    },
});
