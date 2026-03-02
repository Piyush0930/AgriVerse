import React, { useState, useEffect, useContext } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeContext } from '../context/ThemeContext';
import { AuthContext } from '../context/AuthContext';
import { API_URL } from '../config';
import axios from 'axios';
import ScreenHeader from '../components/ScreenHeader';
import { StatusBar } from 'expo-status-bar';

export default function ConversationsScreen({ navigation }) {
    const { theme, isDarkMode } = useContext(ThemeContext);
    const { userToken, userInfo } = useContext(AuthContext);
    const currentTheme = theme;

    const [conversations, setConversations] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchConversations();

        // Refresh conversations when coming back to this screen
        const unsubscribe = navigation.addListener('focus', () => {
            fetchConversations();
        });
        return unsubscribe;
    }, [navigation]);

    const fetchConversations = async () => {
        try {
            setLoading(true);
            const response = await axios.get(`${API_URL}/chat`, {
                headers: { Authorization: `Bearer ${userToken}` }
            });

            if (response.data.success) {
                setConversations(response.data.data);
            }
        } catch (error) {
            console.error("Fetch conversations error:", error);
        } finally {
            setLoading(false);
        }
    };

    const renderConversationItem = ({ item }) => {
        // Find the other participant
        const currentUserId = userInfo?.id || userInfo?._id;
        const otherUser = item.participants.find(p => p._id !== currentUserId) || item.participants[0];

        const lastMessage = item.lastMessage?.text || "Started a conversation";

        return (
            <TouchableOpacity
                style={[styles.conversationCard, { backgroundColor: currentTheme.colors.card, borderColor: currentTheme.colors.border }]}
                onPress={() => navigation.navigate('Chat', {
                    receiverId: otherUser._id,
                    receiverName: otherUser.username
                })}
            >
                <View style={styles.avatarPlaceholder}>
                    {otherUser.avatar ? (
                        <Image source={{ uri: otherUser.avatar }} style={styles.avatarImage} />
                    ) : (
                        <Text style={styles.avatarText}>{otherUser.username?.charAt(0).toUpperCase() || 'U'}</Text>
                    )}
                </View>
                <View style={styles.contentContainer}>
                    <View style={styles.titleRow}>
                        <Text style={[styles.username, { color: currentTheme.colors.text }]}>{otherUser.username}</Text>
                        <Text style={[styles.timeText, { color: currentTheme.colors.textSecondary }]}>
                            {new Date(item.updatedAt).toLocaleDateString()}
                        </Text>
                    </View>
                    <Text style={[styles.lastMessage, { color: currentTheme.colors.textSecondary }]} numberOfLines={1}>
                        {lastMessage}
                    </Text>
                </View>
            </TouchableOpacity>
        );
    };

    return (
        <View style={[styles.container, { backgroundColor: currentTheme.colors.background }]}>
            <StatusBar style={isDarkMode ? "light" : "dark"} />
            <ScreenHeader
                title="Direct Messages"
                showBackButton={true}
                onBackPress={() => navigation.goBack()}
            />

            {loading && conversations.length === 0 ? (
                <View style={styles.centerContainer}>
                    <ActivityIndicator size="large" color={currentTheme.colors.primary} />
                </View>
            ) : conversations.length === 0 ? (
                <View style={styles.centerContainer}>
                    <Ionicons name="mail-open-outline" size={60} color={currentTheme.colors.textSecondary} style={{ marginBottom: 15 }} />
                    <Text style={[styles.emptyText, { color: currentTheme.colors.text }]}>No Messages Yet</Text>
                    <Text style={[styles.emptySubText, { color: currentTheme.colors.textSecondary }]}>
                        Reach out to other farmers from the community tab to start a conversation!
                    </Text>
                    <TouchableOpacity
                        style={[styles.discoverBtn, { backgroundColor: currentTheme.colors.primary }]}
                        onPress={() => navigation.navigate('Community')}
                    >
                        <Text style={styles.discoverBtnText}>Go to Community</Text>
                    </TouchableOpacity>
                </View>
            ) : (
                <FlatList
                    data={conversations}
                    renderItem={renderConversationItem}
                    keyExtractor={item => item._id}
                    contentContainerStyle={styles.listContainer}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    listContainer: {
        padding: 15,
    },
    conversationCard: {
        flexDirection: 'row',
        padding: 15,
        borderRadius: 12,
        marginBottom: 10,
        borderWidth: 1,
        alignItems: 'center',
    },
    avatarPlaceholder: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: '#4CAF50',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15,
        overflow: 'hidden'
    },
    avatarImage: {
        width: 50,
        height: 50,
    },
    avatarText: {
        color: '#FFF',
        fontSize: 20,
        fontWeight: 'bold',
    },
    contentContainer: {
        flex: 1,
        justifyContent: 'center',
    },
    titleRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 4,
    },
    username: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    timeText: {
        fontSize: 12,
    },
    lastMessage: {
        fontSize: 14,
    },
    centerContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 30,
    },
    emptyText: {
        fontSize: 20,
        fontWeight: 'bold',
        marginBottom: 8,
    },
    emptySubText: {
        fontSize: 15,
        textAlign: 'center',
        marginBottom: 25,
        lineHeight: 22,
    },
    discoverBtn: {
        paddingHorizontal: 25,
        paddingVertical: 12,
        borderRadius: 25,
    },
    discoverBtnText: {
        color: '#FFF',
        fontWeight: 'bold',
        fontSize: 16,
    }
});
