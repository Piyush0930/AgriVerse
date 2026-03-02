import React, { useContext, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, ScrollView, Modal, Switch, Alert, Share, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { LanguageContext } from '../context/LanguageContext';
import { ThemeContext } from '../context/ThemeContext';
import { AuthContext } from '../context/AuthContext';
import { StatusBar } from 'expo-status-bar';
import ScreenHeader from '../components/ScreenHeader';

const languages = [
    { id: 'en', name: 'English' },
    { id: 'hi', name: 'हिन्दी' },
    { id: 'mr', name: 'मराठी' },
    { id: 'pa', name: 'ਪੰਜਾਬੀ' },
    { id: 'ta', name: 'தமிழ்' },
    { id: 'kn', name: 'ಕನ್ನಡ' },
    { id: 'gu', name: 'ગુજરાતી' },
    { id: 'ml', name: 'മലയാളം' },
    { id: 'bn', name: 'বাংলা' },
    { id: 'te', name: 'తెలుగు' },
];

export default function SettingsScreen() {
    const navigation = useNavigation();
    const { userInfo, logout, updateProfile, isLoading: authLoading } = useContext(AuthContext);
    const { language, changeLanguage, t } = useContext(LanguageContext);
    const { theme, isDarkMode, toggleTheme } = useContext(ThemeContext);
    const [showLangModal, setShowLangModal] = useState(false);
    const [updatingAvatar, setUpdatingAvatar] = useState(false);

    const pickAvatar = async () => {
        try {
            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                allowsEditing: true,
                aspect: [1, 1],
                quality: 0.5,
                base64: true,
            });

            if (!result.canceled) {
                const base64Image = `data:image/jpeg;base64,${result.assets[0].base64}`;
                setUpdatingAvatar(true);
                const res = await updateProfile({ avatar: base64Image });
                if (res.success) {
                    Alert.alert("Success", "Avatar updated successfully");
                } else {
                    Alert.alert("Error", res.message || "Failed to update avatar");
                }
            }
        } catch (error) {
            console.error("Avatar pick error:", error);
            Alert.alert("Error", "Could not pick image");
        } finally {
            setUpdatingAvatar(false);
        }
    };

    const handleLogout = () => {
        Alert.alert(
            t.logout || "Logout",
            t.logoutConfirm || "Are you sure you want to logout?",
            [
                { text: t.cancel || "Cancel", style: "cancel" },
                { text: t.logout || "Logout", style: 'destructive', onPress: () => logout() }
            ]
        );
    };

    const onShare = async () => {
        try {
            await Share.share({
                message: 'Check out FarmaEasy! It helps farmers detect plant diseases using AI. Download now!',
            });
        } catch (error) {
            console.log(error.message);
        }
    };

    const getLanguageName = (code) => {
        const lang = languages.find(l => l.id === code);
        return lang ? lang.name : 'English';
    };

    const currentTheme = theme;

    const SettingItem = ({ icon, color, title, value, onPress, isSwitch, switchValue, onSwitchChange }) => (
        <TouchableOpacity
            style={[styles.optionItem, { backgroundColor: currentTheme.colors.card }]}
            onPress={onPress}
            disabled={isSwitch}
        >
            <View style={styles.optionLeft}>
                <View style={[styles.iconContainer, { backgroundColor: isDarkMode ? '#333' : `${color}20` }]}>
                    <Ionicons name={icon} size={20} color={color} />
                </View>
                <Text style={[styles.optionText, { color: currentTheme.colors.text }]}>{title}</Text>
            </View>
            <View style={styles.optionRight}>
                {value && <Text style={[styles.optionValue, { color: currentTheme.colors.textSecondary }]}>{value}</Text>}
                {isSwitch ? (
                    <Switch
                        trackColor={{ false: "#767577", true: "#81C784" }}
                        thumbColor={switchValue ? "#4CAF50" : "#f4f3f4"}
                        ios_backgroundColor="#3e3e3e"
                        onValueChange={onSwitchChange}
                        value={switchValue}
                    />
                ) : (
                    <Ionicons name="chevron-forward" size={20} color={currentTheme.colors.textSecondary} />
                )}
            </View>
        </TouchableOpacity>
    );

    return (
        <View style={[styles.container, { backgroundColor: currentTheme.colors.background }]}>
            <StatusBar style={isDarkMode ? "light" : "dark"} />
            <ScreenHeader
                title="Settings"
                showBackButton={true}
                onBackPress={() => navigation.goBack()}
            />
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>

                {/* Profile Info */}
                <View style={[styles.profileCard, { backgroundColor: currentTheme.colors.card, borderColor: currentTheme.colors.cardBorder }]}>
                    <View style={styles.avatarRow}>
                        <TouchableOpacity style={styles.avatarContainer} onPress={pickAvatar} disabled={updatingAvatar}>
                            {userInfo?.avatar ? (
                                <Image
                                    source={{ uri: userInfo.avatar }}
                                    style={styles.avatar}
                                />
                            ) : (
                                <View style={[styles.avatar, { backgroundColor: '#4CAF50', justifyContent: 'center', alignItems: 'center' }]}>
                                    <Text style={{ color: '#FFF', fontSize: 32, fontWeight: 'bold' }}>{userInfo?.username?.charAt(0).toUpperCase() || 'U'}</Text>
                                </View>
                            )}
                            <View style={styles.editIconContainer}>
                                {updatingAvatar ? (
                                    <ActivityIndicator size="small" color="#FFFFFF" />
                                ) : (
                                    <Ionicons name="camera" size={14} color="#FFFFFF" />
                                )}
                            </View>
                        </TouchableOpacity>
                        <View style={styles.userInfo}>
                            <Text style={[styles.name, { color: currentTheme.colors.text }]}>{userInfo?.username || t.farmer || "Farmer"}</Text>
                            <Text style={[styles.experienceTextInCard, { color: currentTheme.colors.textSecondary }]}>Experience: {userInfo?.experience || 'Not set'}</Text>
                            <Text style={[styles.email, { color: currentTheme.colors.textSecondary }]}>{userInfo?.email || "farmer@farmaeasy.com"}</Text>
                            <TouchableOpacity style={styles.editProfileBtn} onPress={pickAvatar}>
                                <Text style={styles.editProfileText}>{t.editProfile || "Change Photo"}</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>

                {/* Settings Section */}
                <View style={styles.section}>
                    <Text style={[styles.sectionTitle, { color: currentTheme.colors.textSecondary }]}>{t.account || "General Settings"}</Text>

                    <SettingItem
                        icon="language"
                        color="#2196F3"
                        title={t.language || "Language"}
                        value={getLanguageName(language)}
                        onPress={() => setShowLangModal(true)}
                    />

                    <SettingItem
                        icon={isDarkMode ? "moon" : "sunny"}
                        color={isDarkMode ? "#FFD700" : "#FF9800"}
                        title={isDarkMode ? "Dark Mode" : "Light Mode"}
                        isSwitch={true}
                        switchValue={isDarkMode}
                        onSwitchChange={toggleTheme}
                    />
                </View>

                {/* Support Section */}
                <View style={styles.section}>
                    <Text style={[styles.sectionTitle, { color: currentTheme.colors.textSecondary }]}>{t.support || "Support"}</Text>
                    <SettingItem icon="help-buoy" color="#E91E63" title={t.helpCenter || "Help Center"} />
                    <SettingItem icon="shield-checkmark" color="#4CAF50" title={t.privacyPolicy || "Privacy Policy"} />
                    <SettingItem icon="document-text" color="#607D8B" title={t.termsOfService || "Terms of Service"} />
                </View>

                {/* Community Section */}
                <View style={styles.section}>
                    <Text style={[styles.sectionTitle, { color: currentTheme.colors.textSecondary }]}>{t.community || "Community"}</Text>
                    <SettingItem icon="share-social" color="#9C27B0" title={t.referFriend || "Refer a Friend"} onPress={onShare} />
                    <SettingItem icon="star" color="#FFC107" title={t.rateUs || "Rate Us"} />
                </View>

                <TouchableOpacity style={[styles.logoutButton, { backgroundColor: isDarkMode ? '#330000' : '#FFEBEE' }]} onPress={handleLogout}>
                    <Ionicons name="log-out" size={20} color="#D32F2F" style={{ marginRight: 10 }} />
                    <Text style={styles.logoutText}>{t.logout}</Text>
                </TouchableOpacity>

            </ScrollView>

            {/* Language Modal */}
            <Modal
                transparent={true}
                visible={showLangModal}
                animationType="fade"
                onRequestClose={() => setShowLangModal(false)}
            >
                <TouchableOpacity
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={() => setShowLangModal(false)}
                >
                    <View style={[styles.modalContent, { backgroundColor: currentTheme.colors.card }]}>
                        <View style={[styles.modalHeader, { borderBottomColor: currentTheme.colors.border }]}>
                            <Text style={[styles.modalTitle, { color: currentTheme.colors.text }]}>{t.selectLanguage}</Text>
                            <TouchableOpacity onPress={() => setShowLangModal(false)}>
                                <Ionicons name="close-circle" size={28} color={currentTheme.colors.textSecondary} />
                            </TouchableOpacity>
                        </View>
                        <ScrollView style={styles.languageList}>
                            {languages.map(lang => (
                                <TouchableOpacity
                                    key={lang.id}
                                    style={[
                                        styles.languageItem,
                                        { borderBottomColor: currentTheme.colors.border }
                                    ]}
                                    onPress={() => {
                                        changeLanguage(lang.id);
                                        setShowLangModal(false);
                                    }}
                                >
                                    <View style={styles.languageRow}>
                                        <Text style={[
                                            styles.languageText,
                                            { color: language === lang.id ? '#4CAF50' : currentTheme.colors.text }
                                        ]}>
                                            {lang.name}
                                        </Text>
                                        {language === lang.id && (
                                            <Ionicons name="checkmark-circle" size={22} color="#4CAF50" />
                                        )}
                                    </View>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>
                </TouchableOpacity>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        padding: 20,
        paddingBottom: 10,
    },
    title: {
        fontSize: 28,
        fontWeight: 'bold',
    },
    profileCard: {
        margin: 20,
        borderRadius: 20,
        padding: 20,
        borderWidth: 1,
    },
    avatarRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    avatarContainer: {
        position: 'relative',
        marginRight: 20,
    },
    avatar: {
        width: 70,
        height: 70,
        borderRadius: 35,
    },
    editIconContainer: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        backgroundColor: '#4CAF50',
        width: 24,
        height: 24,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: '#FFFFFF',
    },
    userInfo: {
        flex: 1,
    },
    name: {
        fontSize: 20,
        fontWeight: 'bold',
        marginBottom: 2,
    },
    email: {
        fontSize: 14,
        marginBottom: 10,
    },
    experienceTextInCard: {
        fontSize: 13,
        marginBottom: 2,
        fontWeight: '500',
    },
    editProfileBtn: {
        backgroundColor: '#4CAF50',
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 20,
        alignSelf: 'flex-start',
    },
    editProfileText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '600',
    },
    section: {
        paddingHorizontal: 20,
        marginBottom: 25,
    },
    sectionTitle: {
        fontSize: 14,
        fontWeight: '600',
        marginBottom: 10,
        marginLeft: 5,
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    optionItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 12,
        paddingHorizontal: 15,
        borderRadius: 12,
        marginBottom: 8,
    },
    optionLeft: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    iconContainer: {
        width: 34,
        height: 34,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15,
    },
    optionText: {
        fontSize: 16,
        fontWeight: '500',
    },
    optionRight: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    optionValue: {
        fontSize: 14,
        marginRight: 8,
    },
    logoutButton: {
        marginHorizontal: 20,
        padding: 15,
        borderRadius: 12,
        alignItems: 'center',
        marginBottom: 30,
        flexDirection: 'row',
        justifyContent: 'center',
    },
    logoutText: {
        color: '#D32F2F',
        fontSize: 16,
        fontWeight: 'bold',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalContent: {
        width: '100%',
        borderRadius: 20,
        padding: 20,
        maxHeight: '60%',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
        paddingBottom: 15,
        borderBottomWidth: 1,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
    },
    languageList: {
        marginTop: 5,
    },
    languageItem: {
        paddingVertical: 15,
        borderBottomWidth: 1,
    },
    languageRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    languageText: {
        fontSize: 16,
        fontWeight: '500',
    },
});
