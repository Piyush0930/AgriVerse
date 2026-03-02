import React, { useState, useContext, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, Alert, Modal, FlatList, TouchableWithoutFeedback } from 'react-native';
import { ThemeContext } from '../context/ThemeContext';
import { AuthContext } from '../context/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import ScreenHeader from '../components/ScreenHeader';
import * as Location from 'expo-location';
import axios from 'axios';

export default function InsightsScreen() {
    const { theme, isDarkMode } = useContext(ThemeContext);
    const { BASE_URL } = useContext(AuthContext);
    const currentTheme = theme;

    // --- State: Yield Prediction ---
    const [soilType, setSoilType] = useState('');
    const [cropType, setCropType] = useState('');
    const [farmSize, setFarmSize] = useState('');
    const [yieldResult, setYieldResult] = useState(null);
    const [yieldLoading, setYieldLoading] = useState(false);

    // Dropdown State
    const [soilModalVisible, setSoilModalVisible] = useState(false);
    const [cropModalVisible, setCropModalVisible] = useState(false);
    const [unitModalVisible, setUnitModalVisible] = useState(false);
    const [farmUnit, setFarmUnit] = useState('Acres');

    // --- State: Disease Alerts ---
    const [location, setLocation] = useState(null);
    const [alertData, setAlertData] = useState(null);
    const [alertLoading, setAlertLoading] = useState(true);

    // --- Options ---
    const soilOptions = [
        "Alluvial Soil", "Black Cotton Soil", "Red Soil", "Laterite Soil",
        "Loamy Soil", "Sandy Soil", "Clay Soil"
    ];
    const cropOptions = [
        "Wheat", "Rice", "Cotton", "Sugarcane", "Maize",
        "Tomato", "Potato", "Onion", "Soybean", "Groundnut"
    ];
    const unitOptions = ["Acres", "Guntha", "Bigha"];

    useEffect(() => {
        fetchLocationAndCheckDisease();
    }, []);

    const fetchLocationAndCheckDisease = async () => {
        setAlertLoading(true);
        try {
            let { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                setAlertLoading(false);
                return;
            }

            let loc = await Location.getCurrentPositionAsync({});
            const { latitude, longitude } = loc.coords;
            let address = await Location.reverseGeocodeAsync({ latitude, longitude });

            let city = "Unknown";
            if (address && address.length > 0) {
                city = address[0].city || address[0].subregion || address[0].region;
            }
            setLocation(city);

            // Fetch Disease Alert
            const response = await axios.post(`${BASE_URL}/insights/disease-alert`, { location: city });
            if (response.data.success) {
                setAlertData(response.data.data);
            }
        } catch (error) {
            console.error("Disease Alert Error:", error);
        } finally {
            setAlertLoading(false);
        }
    };

    const predictYield = async () => {
        if (!soilType || !cropType || !farmSize) {
            Alert.alert("Input Required", "Please fill all yield prediction fields.");
            return;
        }

        setYieldLoading(true);
        setYieldResult(null);
        try {
            // Convert Size to Acres
            let sizeInAcres = parseFloat(farmSize);
            if (farmUnit === "Guntha") {
                sizeInAcres = sizeInAcres / 40;
            } else if (farmUnit === "Bigha") {
                sizeInAcres = sizeInAcres * 0.619; // Standard Approx
            }

            const response = await axios.post(`${BASE_URL}/insights/yield`, {
                soilType,
                cropType,
                farmSize: sizeInAcres,
                weather: "Sunny" // Placeholder, in real app fetch weather
            });

            if (response.data.success) {
                setYieldResult(response.data.data);
            }
        } catch (error) {
            console.error(error);
            Alert.alert("Error", "Failed to predict yield.");
        } finally {
            setYieldLoading(false);
        }
    };

    // Helper to render dropdown modal
    const renderDropdown = (visible, setVisible, options, onSelect, title) => (
        <Modal visible={visible} transparent={true} animationType="slide" onRequestClose={() => setVisible(false)}>
            <TouchableWithoutFeedback onPress={() => setVisible(false)}>
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalContent, { backgroundColor: currentTheme.colors.card }]}>
                        <View style={styles.modalHeader}>
                            <Text style={[styles.modalTitle, { color: currentTheme.colors.text }]}>{title}</Text>
                            <TouchableOpacity onPress={() => setVisible(false)}>
                                <Ionicons name="close" size={24} color={currentTheme.colors.text} />
                            </TouchableOpacity>
                        </View>
                        <FlatList
                            data={options}
                            keyExtractor={(item) => item}
                            renderItem={({ item }) => (
                                <TouchableOpacity
                                    style={[styles.optionItem, { borderBottomColor: currentTheme.colors.border }]}
                                    onPress={() => { onSelect(item); setVisible(false); }}
                                >
                                    <Text style={[styles.optionText, { color: currentTheme.colors.text }]}>{item}</Text>
                                </TouchableOpacity>
                            )}
                        />
                    </View>
                </View>
            </TouchableWithoutFeedback>
        </Modal>
    );

    return (
        <View style={[styles.container, { backgroundColor: currentTheme.colors.background }]}>
            <StatusBar style={isDarkMode ? "light" : "dark"} />
            <ScreenHeader title="AI Insights" />

            <ScrollView contentContainerStyle={styles.scrollContent}>

                {/* --- Section 1: Disease Outbreak Alerts --- */}
                <Text style={[styles.sectionTitle, { color: currentTheme.colors.text }]}>Disease Outbreak Alerts</Text>
                {alertLoading ? (
                    <ActivityIndicator size="small" color={currentTheme.colors.primary} style={{ marginVertical: 20 }} />
                ) : alertData ? (
                    <View style={[
                        styles.alertCard,
                        alertData.outbreak_risk === "High" ? styles.highRiskCard : styles.normalCard
                    ]}>
                        <View style={styles.alertHeader}>
                            <Ionicons
                                name={alertData.outbreak_risk === "High" ? "warning" : "shield-checkmark"}
                                size={28}
                                color={alertData.outbreak_risk === "High" ? "#FFF" : "#2E7D32"}
                            />
                            <Text style={[
                                styles.alertTitle,
                                { color: alertData.outbreak_risk === "High" ? "#FFF" : "#2E7D32" }
                            ]}>
                                {alertData.outbreak_risk} Risk Alert: {alertData.region}
                            </Text>
                        </View>

                        {alertData.outbreak_risk !== "Low" && (
                            <>
                                <Text style={[
                                    styles.alertText,
                                    { color: alertData.outbreak_risk === "High" ? "#FFF" : "#333", marginTop: 10 }
                                ]}>
                                    <Text style={{ fontWeight: 'bold' }}>Disease: </Text>{alertData.disease || "None"}
                                </Text>
                                <Text style={[
                                    styles.alertText,
                                    { color: alertData.outbreak_risk === "High" ? "#FFF" : "#333" }
                                ]}>
                                    <Text style={{ fontWeight: 'bold' }}>Affected Crops: </Text>{alertData.affected_crop}
                                </Text>

                                <View style={styles.preventionBox}>
                                    <Text style={[styles.preventionTitle, { color: alertData.outbreak_risk === "High" ? "#FFF" : "#2E7D32" }]}>
                                        Prevention Steps:
                                    </Text>
                                    {alertData.prevention_steps?.map((step, index) => (
                                        <Text key={index} style={[styles.preventionStep, { color: alertData.outbreak_risk === "High" ? "#FFF" : "#555" }]}>
                                            • {step}
                                        </Text>
                                    ))}
                                </View>
                            </>
                        )}
                        {alertData.outbreak_risk === "Low" && (
                            <Text style={{ color: "#2E7D32", marginTop: 5 }}>No major outbreaks reported in your area.</Text>
                        )}
                    </View>
                ) : (
                    <Text style={{ color: currentTheme.colors.textSecondary }}>Could not fetch alerts.</Text>
                )}


                {/* --- Section 2: Yield Prediction --- */}
                <Text style={[styles.sectionTitle, { color: currentTheme.colors.text, marginTop: 30 }]}>Yield Calculator</Text>
                <View style={[styles.formCard, { backgroundColor: currentTheme.colors.card, borderColor: currentTheme.colors.cardBorder }]}>

                    {/* Soil Dropdown */}
                    <TouchableOpacity
                        style={[styles.input, { borderColor: currentTheme.colors.border, flexDirection: 'row', justifyContent: 'space-between' }]}
                        onPress={() => setSoilModalVisible(true)}
                    >
                        <Text style={{ color: soilType ? currentTheme.colors.text : currentTheme.colors.textSecondary }}>
                            {soilType || "Select Soil Type"}
                        </Text>
                        <Ionicons name="chevron-down" size={20} color={currentTheme.colors.textSecondary} />
                    </TouchableOpacity>

                    {/* Crop Dropdown */}
                    <TouchableOpacity
                        style={[styles.input, { borderColor: currentTheme.colors.border, flexDirection: 'row', justifyContent: 'space-between' }]}
                        onPress={() => setCropModalVisible(true)}
                    >
                        <Text style={{ color: cropType ? currentTheme.colors.text : currentTheme.colors.textSecondary }}>
                            {cropType || "Select Crop"}
                        </Text>
                        <Ionicons name="chevron-down" size={20} color={currentTheme.colors.textSecondary} />
                    </TouchableOpacity>

                    {/* Farm Size & Unit Row */}
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                        <TextInput
                            style={[styles.input, { color: currentTheme.colors.text, borderColor: currentTheme.colors.border, flex: 0.6 }]}
                            placeholder="Farm Size"
                            placeholderTextColor={currentTheme.colors.textSecondary}
                            keyboardType="numeric"
                            value={farmSize}
                            onChangeText={setFarmSize}
                        />

                        {/* Unit Dropdown Trigger */}
                        <TouchableOpacity
                            style={[styles.input, { borderColor: currentTheme.colors.border, flex: 0.35, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 10 }]}
                            onPress={() => setUnitModalVisible(true)}
                        >
                            <Text style={{ color: currentTheme.colors.text }}>{farmUnit}</Text>
                            <Ionicons name="chevron-down" size={16} color={currentTheme.colors.textSecondary} />
                        </TouchableOpacity>
                    </View>

                    <TouchableOpacity style={styles.predictButton} onPress={predictYield}>
                        {yieldLoading ? (
                            <ActivityIndicator color="#FFF" />
                        ) : (
                            <Text style={styles.predictButtonText}>Predict Yield</Text>
                        )}
                    </TouchableOpacity>

                    {/* Yield Result */}
                    {yieldResult && (
                        <View style={styles.resultBox}>
                            <Text style={styles.mainResult}>{yieldResult.predicted_yield}</Text>
                            <Text style={[styles.subResult, { color: currentTheme.colors.textSecondary }]}>Confidence: {yieldResult.confidence}</Text>
                            <Text style={[styles.recommendation, { color: currentTheme.colors.text }]}>{yieldResult.recommendation}</Text>
                        </View>
                    )}
                </View>

                {/* Modals */}
                {renderDropdown(soilModalVisible, setSoilModalVisible, soilOptions, setSoilType, "Select Soil Type")}
                {renderDropdown(cropModalVisible, setCropModalVisible, cropOptions, setCropType, "Select Crop")}
                {renderDropdown(unitModalVisible, setUnitModalVisible, unitOptions, setFarmUnit, "Select Unit")}

            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    scrollContent: { padding: 20, paddingBottom: 100 },
    sectionTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 15 },

    // Alert Card Styles
    alertCard: {
        padding: 15,
        borderRadius: 12,
        elevation: 3,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
    },
    highRiskCard: { backgroundColor: '#D32F2F' }, // Red background
    normalCard: { backgroundColor: '#E8F5E9', borderWidth: 1, borderColor: '#4CAF50' }, // Light Green

    alertHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
    alertTitle: { fontSize: 18, fontWeight: 'bold', marginLeft: 10 },
    alertText: { fontSize: 14, marginBottom: 5 },
    preventionBox: { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.3)' },
    preventionTitle: { fontWeight: 'bold', marginBottom: 5 },
    preventionStep: { fontSize: 13, marginBottom: 3 },

    // Form Styles
    formCard: { padding: 20, borderRadius: 15, borderWidth: 1 },
    input: {
        borderWidth: 1,
        borderRadius: 10,
        padding: 15,
        marginBottom: 15,
        fontSize: 16,
    },
    predictButton: {
        backgroundColor: '#4CAF50',
        padding: 15,
        borderRadius: 10,
        alignItems: 'center',
    },
    predictButtonText: { color: '#FFF', fontWeight: 'bold', fontSize: 16 },

    // Result Styles
    resultBox: { marginTop: 20, alignItems: 'center', padding: 15, backgroundColor: 'rgba(76, 175, 80, 0.1)', borderRadius: 10 },
    mainResult: { fontSize: 24, fontWeight: 'bold', color: '#2E7D32', marginBottom: 5 },
    subResult: { fontSize: 14, marginBottom: 10 },
    recommendation: { textAlign: 'center', fontSize: 15, fontStyle: 'italic' },

    // Modal Styles
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    modalContent: { borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '50%' },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
    modalTitle: { fontSize: 18, fontWeight: 'bold' },
    optionItem: { paddingVertical: 15, borderBottomWidth: 1 },
    optionText: { fontSize: 16 },
});
