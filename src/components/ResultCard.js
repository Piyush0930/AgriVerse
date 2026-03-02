import React, { useContext } from 'react';
import { View, Text, StyleSheet, Linking, TouchableOpacity, Image } from 'react-native';
import { LanguageContext } from '../context/LanguageContext';
import { ThemeContext } from '../context/ThemeContext';

export default function ResultCard({ result }) {
    const { language, t } = useContext(LanguageContext);
    const { theme } = useContext(ThemeContext);
    const currentTheme = theme;

    if (!result) return null;

    // Helper to get logic for current language -> fallback to en -> fallback to flat result
    const getData = (key) => {
        // If result has multilingual structure
        if (result[language] && result[language][key]) return result[language][key];
        if (result.en && result.en[key]) return result.en[key];
        // If result is flat (legacy)
        return result[key];
    };

    // For lists (symptoms, etc.)
    const getList = (key) => {
        if (result[language] && result[language][key]) return result[language][key];
        if (result.en && result.en[key]) return result.en[key];
        return result[key] || [];
    };

    const plantName = getData('plant_name');
    const diseaseName = getData('disease_detected');
    const confidence = getData('confidence');
    const description = getData('disease_description');
    const symptoms = getList('symptoms');
    const organicTreatment = getList('organic_treatment');
    const chemicalTreatment = getList('chemical_treatment');
    const recommendedProducts = result.recommended_products || []; // These are likely global/English for now

    return (
        <View style={[styles.card, { backgroundColor: currentTheme.colors.card }]}>
            <Text style={[styles.plantName, { color: currentTheme.colors.text }]}>{plantName}</Text>

            <View style={[styles.badge, { backgroundColor: diseaseName === 'Healthy Plant' ? currentTheme.colors.primary : '#FF5252' }]}>
                <Text style={styles.badgeText}>{diseaseName || 'Unknown'}</Text>
            </View>

            <Text style={[styles.confidence, { color: currentTheme.colors.textSecondary }]}>Confidence: {confidence}</Text>

            <Text style={[styles.sectionTitle, { color: currentTheme.colors.primary }]}>Description</Text>
            <Text style={[styles.description, { color: currentTheme.colors.textSecondary }]}>{description}</Text>

            {symptoms && symptoms.length > 0 && (
                <>
                    <Text style={[styles.sectionTitle, { color: currentTheme.colors.primary }]}>Symptoms</Text>
                    {symptoms.map((symptom, index) => (
                        <Text key={index} style={[styles.listItem, { color: currentTheme.colors.textSecondary }]}>• {symptom}</Text>
                    ))}
                </>
            )}

            {organicTreatment && organicTreatment.length > 0 && (
                <>
                    <Text style={[styles.sectionTitle, { color: currentTheme.colors.primary }]}>Organic Treatment</Text>
                    {organicTreatment.map((treatment, index) => (
                        <Text key={index} style={[styles.listItem, { color: currentTheme.colors.textSecondary }]}>• {treatment}</Text>
                    ))}
                </>
            )}

            {chemicalTreatment && chemicalTreatment.length > 0 && (
                <>
                    <Text style={[styles.sectionTitle, { color: currentTheme.colors.primary }]}>Chemical Treatment</Text>
                    {chemicalTreatment.map((treatment, index) => (
                        <Text key={index} style={[styles.listItem, { color: currentTheme.colors.textSecondary }]}>• {treatment}</Text>
                    ))}
                </>
            )}

            <Text style={[styles.sectionTitle, { color: currentTheme.colors.primary }]}>Recommended Products</Text>
            <View style={styles.productsContainer}>
                {recommendedProducts && recommendedProducts.map((product, index) => (
                    <TouchableOpacity key={index} style={[styles.productCard, { backgroundColor: currentTheme.colors.background, borderColor: currentTheme.colors.border }]} onPress={() => Linking.openURL(product.link)}>
                        {/* <Image source={{ uri: product.image }} style={styles.productImage} /> */}
                        <Text style={[styles.productName, { color: currentTheme.colors.text }]}>{product.name}</Text>
                        <Text style={[styles.buyText, { color: currentTheme.colors.primary }]}>Buy Now</Text>
                    </TouchableOpacity>
                ))}
            </View>

        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        borderRadius: 15,
        padding: 20,
        marginBottom: 20,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 3.84,
        elevation: 2,
    },
    plantName: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 10,
    },
    badge: {
        alignSelf: 'flex-start',
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 5,
        marginBottom: 10,
    },
    badgeText: {
        color: '#fff',
        fontWeight: 'bold',
    },
    confidence: {
        marginBottom: 20,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginTop: 15,
        marginBottom: 10,
    },
    description: {
        lineHeight: 22,
    },
    listItem: {
        marginBottom: 5,
        paddingLeft: 10,
    },
    productsContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
    },
    productCard: {
        width: '48%',
        padding: 10,
        borderRadius: 10,
        marginBottom: 10,
        alignItems: 'center',
        borderWidth: 1,
    },
    productImage: {
        width: '100%',
        height: 80,
        borderRadius: 5,
        marginBottom: 5,
    },
    productName: {
        fontWeight: 'bold',
        textAlign: 'center',
        marginBottom: 5,
        fontSize: 12,
    },
    buyText: {
        fontWeight: 'bold',
        fontSize: 12,
    },
});
