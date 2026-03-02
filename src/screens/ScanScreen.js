import React, { useState, useContext } from 'react';
import { View, Text, StyleSheet, Image, Alert, TouchableOpacity, ScrollView, TextInput, ActivityIndicator, Modal, FlatList, TouchableWithoutFeedback } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { LanguageContext } from '../context/LanguageContext';
import { ThemeContext } from '../context/ThemeContext';
import { AuthContext } from '../context/AuthContext';
import axios from 'axios';
import { StatusBar } from 'expo-status-bar';
import ScreenHeader from '../components/ScreenHeader';

export default function ScanScreen({ navigation }) {
    const [image, setImage] = useState(null);
    const { t } = useContext(LanguageContext);
    const { theme, isDarkMode } = useContext(ThemeContext);
    const { BASE_URL } = useContext(AuthContext);
    const currentTheme = theme;

    const pickImage = async () => {
        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [4, 3],
            quality: 0.5,
            base64: true,
        });

        if (!result.canceled) {
            setImage(result.assets[0]);
        }
    };

    const takePhoto = async () => {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert('Permission needed', 'Sorry, we need camera permissions to make this work!');
            return;
        }

        let result = await ImagePicker.launchCameraAsync({
            allowsEditing: true,
            aspect: [4, 3],
            quality: 0.5,
            base64: true,
        });

        if (!result.canceled) {
            setImage(result.assets[0]);
        }
    };

    const analyzeImage = () => {
        if (!image) {
            Alert.alert(t.noImageSelected, t.takePhotoPrompt);
            return;
        }
        navigation.navigate('Result', { image });
    };

    const clearImage = () => {
        setImage(null);
    };



    return (
        <View style={[styles.container, { backgroundColor: currentTheme.colors.background }]}>
            <StatusBar style={isDarkMode ? "light" : "dark"} />
            <ScreenHeader
                title={t.plantDiseaseScanner}
            />

            <ScrollView contentContainerStyle={styles.content}>
                {/* ... existing image card & actions ... */}
                <View style={[styles.imageCard, { backgroundColor: currentTheme.colors.card, borderColor: currentTheme.colors.cardBorder }]}>
                    {image ? (
                        <>
                            <Image source={{ uri: image.uri }} style={styles.previewImage} />
                            <TouchableOpacity style={styles.closeButton} onPress={clearImage}>
                                <Ionicons name="close-circle" size={30} color="#fff" />
                            </TouchableOpacity>
                        </>
                    ) : (
                        <View style={styles.placeholder}>
                            <Ionicons name="scan-outline" size={80} color={currentTheme.colors.textSecondary} />
                            <Text style={[styles.placeholderText, { color: currentTheme.colors.text }]}>{t.noImageSelected}</Text>
                            <Text style={[styles.placeholderSubText, { color: currentTheme.colors.textSecondary }]}>{t.takePhotoPrompt}</Text>
                        </View>
                    )}
                </View>

                <View style={styles.actionContainer}>
                    <View style={styles.buttonRow}>
                        <TouchableOpacity style={[styles.actionButton, { backgroundColor: currentTheme.colors.card }]} onPress={takePhoto}>
                            <Ionicons name="camera" size={24} color={currentTheme.colors.text} />
                            <Text style={[styles.actionButtonText, { color: currentTheme.colors.text }]}>{t.camera}</Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={[styles.actionButton, { backgroundColor: currentTheme.colors.card }]} onPress={pickImage}>
                            <Ionicons name="images" size={24} color={currentTheme.colors.text} />
                            <Text style={[styles.actionButtonText, { color: currentTheme.colors.text }]}>{t.gallery}</Text>
                        </TouchableOpacity>
                    </View>

                    {image && (
                        <TouchableOpacity style={styles.analyzeButton} onPress={analyzeImage}>
                            <Ionicons name="analytics" size={24} color="#fff" />
                            <Text style={styles.analyzeButtonText}>{t.analyzePlant}</Text>
                        </TouchableOpacity>
                    )}

                    {/* History Button */}
                    <TouchableOpacity
                        style={[styles.historyButton, { borderColor: currentTheme.colors.border, backgroundColor: currentTheme.colors.card }]}
                        onPress={() => navigation.navigate('History')}
                    >
                        <Ionicons name="time" size={24} color={currentTheme.colors.primary} style={{ marginRight: 10 }} />
                        <Text style={[styles.historyButtonText, { color: currentTheme.colors.text }]}>{t.scanHistory || "View Scan History"}</Text>
                        <Ionicons name="chevron-forward" size={20} color={currentTheme.colors.textSecondary} style={{ marginLeft: 'auto' }} />
                    </TouchableOpacity>
                </View>

                <View style={[styles.infoSection, { backgroundColor: currentTheme.colors.card }]}>
                    <Text style={styles.infoTitle}>{t.howItWorks}</Text>
                    <Text style={[styles.infoText, { color: currentTheme.colors.textSecondary }]}>{t.howItWorks1}</Text>
                    <Text style={[styles.infoText, { color: currentTheme.colors.textSecondary }]}>{t.howItWorks2}</Text>
                    <Text style={[styles.infoText, { color: currentTheme.colors.textSecondary }]}>{t.howItWorks3}</Text>
                </View>

            </ScrollView>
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
    content: {
        flexGrow: 1,
        padding: 20,
        paddingBottom: 100,
        alignItems: 'center',
    },
    imageCard: {
        width: '100%',
        height: 350,
        borderRadius: 20,
        overflow: 'hidden',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        marginBottom: 30,
        position: 'relative',
    },
    previewImage: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    closeButton: {
        position: 'absolute',
        top: 10,
        right: 10,
        backgroundColor: 'rgba(0,0,0,0.5)',
        borderRadius: 15,
    },
    placeholder: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    placeholderText: {
        color: '#fff',
        fontSize: 18,
        marginTop: 15,
        fontWeight: '600',
    },
    placeholderSubText: {
        color: '#888',
        fontSize: 14,
        marginTop: 5,
    },
    actionContainer: {
        width: '100%',
        marginBottom: 30,
    },
    buttonRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 15,
    },
    actionButton: {
        flex: 0.48,
        backgroundColor: '#333',
        paddingVertical: 15,
        borderRadius: 12,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
    },
    actionButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
    analyzeButton: {
        backgroundColor: '#4CAF50',
        paddingVertical: 16,
        borderRadius: 12,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        shadowColor: '#4CAF50',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 5,
        elevation: 6,
    },
    analyzeButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    infoSection: {
        width: '100%',
        backgroundColor: '#111',
        padding: 20,
        borderRadius: 15,
    },
    infoTitle: {
        color: '#4CAF50',
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 10,
    },
    infoText: {
        color: '#ccc',
        fontSize: 14,
        marginBottom: 8,
        lineHeight: 20,
    },
    historyButton: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 15,
        borderRadius: 12,
        borderWidth: 1,
        marginTop: 15,
    },
    historyButtonText: {
        fontSize: 16,
        fontWeight: '600',
    },
});
