import React, { useState, useEffect, useContext } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, ActivityIndicator, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeContext } from '../context/ThemeContext';
import { AuthContext } from '../context/AuthContext';
import { API_URL } from '../config';
import axios from 'axios';
import ScreenHeader from '../components/ScreenHeader';
import { StatusBar } from 'expo-status-bar';

export default function FollowingScreen({ navigation }) {
    const { theme, isDarkMode } = useContext(ThemeContext);
    const { userToken } = useContext(AuthContext);
    const currentTheme = theme;

    const [loading, setLoading] = useState(true);
    const [following, setFollowing] = useState([]);

    useEffect(() => {
        fetchFollowing();
    }, []);

    const fetchFollowing = async () => {
        try {
            setLoading(true);
            const response = await axios.get(`${API_URL}/users/following`, {
                headers: { Authorization: `Bearer ${userToken}` }
            });

            if (response.data.success) {
                setFollowing(response.data.data);
            }
        } catch (error) {
            console.error("Error fetching following:", error);
            Alert.alert("Error", "Could not load following list");
        } finally {
            setLoading(false);
        }
    };

    const renderUserItem = ({ item }) => (
        <TouchableOpacity
            style={[styles.userCard, { backgroundColor: currentTheme.colors.card, borderColor: currentTheme.colors.border }]}
            onPress={() => navigation.navigate('UserProfile', { userId: item._id })}
        >
            <View style={styles.avatarContainer}>
                {item.avatar ? (
                    <Image source={{ uri: item.avatar }} style={styles.avatar} />
                ) : (
                    <View style={styles.avatarPlaceholder}>
                        <Text style={styles.avatarText}>{item.username?.charAt(0).toUpperCase()}</Text>
                    </View>
                )}
            </View>
            <View style={styles.userInfo}>
                <Text style={[styles.username, { color: currentTheme.colors.text }]}>{item.username}</Text>
                <Text style={[styles.experience, { color: currentTheme.colors.textSecondary }]}>{item.experience || 'Professional Farmer'}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={currentTheme.colors.textSecondary} />
        </TouchableOpacity>
    );

    return (
        <View style={[styles.container, { backgroundColor: currentTheme.colors.background }]}>
            <StatusBar style={isDarkMode ? "light" : "dark"} />
            <ScreenHeader
                title="Following"
                showBackButton={true}
                onBackPress={() => navigation.goBack()}
            />

            {loading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color="#4CAF50" />
                </View>
            ) : (
                <FlatList
                    data={following}
                    renderItem={renderUserItem}
                    keyExtractor={item => item._id}
                    contentContainerStyle={styles.listContent}
                    ListEmptyComponent={
                        <View style={styles.emptyState}>
                            <Ionicons name="people-outline" size={64} color={currentTheme.colors.textSecondary} />
                            <Text style={[styles.emptyText, { color: currentTheme.colors.textSecondary }]}>You aren't following anyone yet.</Text>
                            <TouchableOpacity
                                style={styles.browseButton}
                                onPress={() => navigation.navigate('Community')}
                            >
                                <Text style={styles.browseButtonText}>Browse Community</Text>
                            </TouchableOpacity>
                        </View>
                    }
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    listContent: { padding: 15 },
    userCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 15,
        borderRadius: 12,
        marginBottom: 10,
        borderWidth: 1,
    },
    avatarContainer: { marginRight: 15 },
    avatar: { width: 50, height: 50, borderRadius: 25 },
    avatarPlaceholder: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: '#4CAF50',
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarText: { color: '#FFF', fontSize: 20, fontWeight: 'bold' },
    userInfo: { flex: 1 },
    username: { fontSize: 16, fontWeight: 'bold' },
    experience: { fontSize: 12, marginTop: 2 },
    emptyState: { alignItems: 'center', marginTop: 100, padding: 20 },
    emptyText: { textAlign: 'center', marginTop: 10, fontSize: 14 },
    browseButton: {
        marginTop: 20,
        backgroundColor: '#4CAF50',
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 20,
    },
    browseButtonText: { color: '#FFF', fontWeight: 'bold' },
});
