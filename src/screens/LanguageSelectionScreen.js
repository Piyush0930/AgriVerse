import React, { useContext, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LanguageContext, translations } from '../context/LanguageContext';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';

const languages = [
    { id: 'en', name: 'English', subtitle: 'Farming in your language' },
    { id: 'hi', name: 'हिन्दी', subtitle: 'खेती आपकी भाषा में' },
    { id: 'mr', name: 'मराठी', subtitle: 'शेती आता तुमच्या भाषेत' },
    { id: 'pa', name: 'ਪੰਜਾਬੀ', subtitle: 'ਤੁਹਾਡੀ ਭਾਸ਼ਾ ਵਿੱਚ ਖੇਤੀਬਾੜੀ' },
    { id: 'ta', name: 'தமிழ்', subtitle: 'உங்கள் மொழியில் வேளாண்மை' },
    { id: 'kn', name: 'ಕನ್ನಡ', subtitle: 'ನಿಮ್ಮ ಭಾಷೆಯಲ್ಲಿ ಕೃಷಿ' },
    { id: 'gu', name: 'ગુજરાતી', subtitle: 'ખેતી તમારી ભાષામાં' },
    { id: 'ml', name: 'മലയാളം', subtitle: 'നിങ്ങളുടെ ഭാഷയിൽ കൃഷി' },
    { id: 'bn', name: 'বাংলা', subtitle: 'চাষাবাদ এখন আপনার ভাষায়' },
    { id: 'te', name: 'తెలుగు', subtitle: 'మీ భాషలో వ్యవసాయం' },
];

export default function LanguageSelectionScreen({ navigation }) {
    const { language, changeLanguage, t } = useContext(LanguageContext);
    const [selectedLang, setSelectedLang] = useState(language);

    const handleLanguageSelect = (langId) => {
        setSelectedLang(langId);
    };

    const handleAccept = async () => {
        if (selectedLang) {
            await changeLanguage(selectedLang);
            navigation.navigate('Login');
        }
    };

    const renderItem = ({ item }) => (
        <TouchableOpacity
            style={[
                styles.languageOption,
                selectedLang === item.id && styles.selectedOption
            ]}
            onPress={() => handleLanguageSelect(item.id)}
            activeOpacity={0.7}
        >
            <View>
                <Text style={[
                    styles.languageName,
                    selectedLang === item.id && styles.selectedText
                ]}>{item.name}</Text>
                <Text style={[
                    styles.languageSubtitle,
                    selectedLang === item.id && styles.selectedText
                ]}>{item.subtitle}</Text>
            </View>
            <View style={[
                styles.radioButton,
                selectedLang === item.id && styles.radioButtonSelected
            ]}>
                {selectedLang === item.id && <View style={styles.radioButtonInner} />}
            </View>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar style="dark" />
            <View style={styles.header}>
                <Image
                    source={require('../../assets/getstarted.jpeg')}
                    style={{ width: 80, height: 80, marginBottom: 0, borderRadius: 40 }}
                    resizeMode="contain"
                />
                <Text style={styles.headerTitle}>{translations[selectedLang]?.namaste || "Namaste!"}</Text>
                <Text style={styles.headerSubtitle}>{translations[selectedLang]?.selectYourLanguage || "Select your App language"}</Text>
            </View>

            <FlatList
                data={languages}
                renderItem={renderItem}
                keyExtractor={item => item.id}
                contentContainerStyle={styles.listContainer}
                showsVerticalScrollIndicator={false}
            />

            <View style={styles.footer}>
                <TouchableOpacity style={styles.button} onPress={handleAccept}>
                    <Text style={styles.buttonText}>{translations[selectedLang]?.accept || "Accept"}</Text>
                </TouchableOpacity>
                <Text style={styles.termsText}>
                    {translations[selectedLang]?.readAndAccept || "I read and accept the "}
                    <Text style={styles.link}>{translations[selectedLang]?.termsOfUse || "terms of use"}</Text>
                    {translations[selectedLang]?.andThe || " and the "}
                    <Text style={styles.link}>{translations[selectedLang]?.privacyPolicy || "privacy policy"}</Text>
                    {translations[selectedLang]?.endTerm || "."}
                </Text>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    header: {
        alignItems: 'center',
        paddingTop: 0,
        paddingBottom: 5,
    },
    headerTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        color: '#333',
        marginTop: 0,
    },
    headerSubtitle: {
        fontSize: 13,
        color: '#666',
        marginTop: 2,
    },
    listContainer: {
        paddingHorizontal: 20,
        paddingBottom: 20,
    },
    languageOption: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 15,
        borderWidth: 1,
        borderColor: '#eee',
        borderRadius: 12,
        marginBottom: 10,
        backgroundColor: '#fff',
    },
    selectedOption: {
        borderColor: '#4CAF50',
        backgroundColor: '#F1F8E9',
    },
    languageName: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
    },
    languageSubtitle: {
        fontSize: 12,
        color: '#888',
        marginTop: 2,
    },
    selectedText: {
        color: '#2E7D32',
    },
    radioButton: {
        width: 20,
        height: 20,
        borderRadius: 10,
        borderWidth: 2,
        borderColor: '#ccc',
        justifyContent: 'center',
        alignItems: 'center',
    },
    radioButtonSelected: {
        borderColor: '#4CAF50',
    },
    radioButtonInner: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: '#4CAF50',
    },
    footer: {
        padding: 20,
        borderTopWidth: 1,
        borderTopColor: '#f0f0f0',
    },
    button: {
        backgroundColor: '#DDDDDD', // Disabled grey initially? Or Green. User screenshot has grey "Accept" button perhaps until selected?
        // But user asked for professional green theme. Let's make it Green for active state.
        backgroundColor: '#4CAF50',
        paddingVertical: 15,
        borderRadius: 30,
        alignItems: 'center',
        marginBottom: 15,
    },
    buttonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    },
    termsText: {
        fontSize: 12,
        color: '#888',
        textAlign: 'center',
        lineHeight: 18,
    },
    link: {
        color: '#2196F3',
        textDecorationLine: 'underline',
    },
});
