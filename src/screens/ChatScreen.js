import React, { useState, useEffect, useContext, useRef } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, Image, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeContext } from '../context/ThemeContext';
import { AuthContext } from '../context/AuthContext';
import { API_URL } from '../config';
import axios from 'axios';
import ScreenHeader from '../components/ScreenHeader';
import { StatusBar } from 'expo-status-bar';

export default function ChatScreen({ route, navigation }) {
    const { receiverId, receiverName, postId, postContent, postImage } = route.params;
    const { theme, isDarkMode } = useContext(ThemeContext);
    const { userToken, userInfo } = useContext(AuthContext);
    const currentTheme = theme;

    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [inputText, setInputText] = useState('');
    const [sending, setSending] = useState(false);

    const flatListRef = useRef(null);

    useEffect(() => {
        fetchMessages();
    }, [receiverId]);

    const fetchMessages = async () => {
        try {
            setLoading(true);
            const response = await axios.get(`${API_URL}/chat/${receiverId}`, {
                headers: { Authorization: `Bearer ${userToken}` }
            });

            if (response.data.success) {
                setMessages(response.data.data);
            }
        } catch (error) {
            console.error("Fetch messages error:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleSend = async () => {
        if (!inputText.trim()) return;

        setSending(true);
        const textToSend = inputText;
        setInputText('');

        // Optimistic UI update
        const currentUserId = userInfo?.id || userInfo?._id;
        const tempId = `temp_${Date.now()}`;

        const optimisticMessage = {
            _id: tempId,
            sender: { _id: currentUserId },
            receiver: receiverId,
            text: textToSend,
            createdAt: new Date().toISOString(),
            isSending: true
        };

        // If this is the very first message in the chat and we have a post context, optimistically attach it
        if (messages.length === 0 && postId) {
            optimisticMessage.contextPostId = {
                _id: postId,
                content: postContent,
                image: postImage
            };
        }

        const originalMessages = [...messages];
        setMessages([...messages, optimisticMessage]);

        // Scroll to bottom
        setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);

        try {
            const payload = { text: textToSend };
            // Only attach context to the first message of a new chat flow
            if (messages.length === 0 && postId) {
                payload.contextPostId = postId;
            }

            const response = await axios.post(
                `${API_URL}/chat/${receiverId}`,
                payload,
                { headers: { Authorization: `Bearer ${userToken}` } }
            );

            if (response.data.success) {
                // Replace optimistic message with actual server message
                setMessages(currentMessages =>
                    currentMessages.map(msg => msg._id === tempId ? response.data.data : msg)
                );
            }
        } catch (error) {
            console.error("Send message error:", error);
            setMessages(originalMessages);
            setInputText(textToSend); // Restore text on fail
        } finally {
            setSending(false);
        }
    };

    const renderMessageItem = ({ item }) => {
        const currentUserId = userInfo?.id || userInfo?._id;
        const isMine = item.sender?._id === currentUserId || item.sender === currentUserId;

        return (
            <View style={[styles.messageWrapper, isMine ? styles.messageMineWrapper : styles.messageTheirsWrapper]}>

                {/* Visual Post Context Banner (Only rendered if attached to the message) */}
                {item.contextPostId && (
                    <View style={[styles.contextBanner, { backgroundColor: currentTheme.colors.card, borderColor: currentTheme.colors.border }]}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 5 }}>
                            <Ionicons name="chatbox-ellipses-outline" size={14} color={currentTheme.colors.primary} style={{ marginRight: 5 }} />
                            <Text style={[styles.contextTitle, { color: currentTheme.colors.primary }]}>Replying to {isMine ? 'a post' : 'your post'}</Text>
                        </View>
                        <Text style={[styles.contextText, { color: currentTheme.colors.textSecondary }]} numberOfLines={2}>
                            {item.contextPostId.content}
                        </Text>
                        {item.contextPostId.image && (
                            <Image source={{ uri: item.contextPostId.image }} style={styles.contextImage} resizeMode="cover" />
                        )}
                    </View>
                )}

                <View style={[
                    styles.messageBubble,
                    isMine ? [styles.messageBubbleMine, { backgroundColor: currentTheme.colors.primary }] : [styles.messageBubbleTheirs, { backgroundColor: currentTheme.colors.card }],
                    item.isSending && { opacity: 0.7 }
                ]}>
                    <Text style={[styles.messageText, { color: isMine ? '#FFF' : currentTheme.colors.text }]}>{item.text}</Text>
                    <Text style={[styles.messageTime, { color: isMine ? 'rgba(255,255,255,0.7)' : currentTheme.colors.textSecondary }]}>
                        {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                </View>

            </View>
        );
    };

    return (
        <KeyboardAvoidingView
            style={[styles.container, { backgroundColor: currentTheme.colors.background }]}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
        >
            <StatusBar style={isDarkMode ? "light" : "dark"} />
            <ScreenHeader
                title={receiverName}
                showBackButton={true}
                onBackPress={() => navigation.goBack()}
            />

            {/* Faded Context Header if opening from a post and no messages exist yet */}
            {postId && messages.length === 0 && (
                <View style={[styles.activeContextBanner, { backgroundColor: currentTheme.colors.card, borderColor: currentTheme.colors.border }]}>
                    <Text style={[styles.contextTitle, { color: currentTheme.colors.primary, marginBottom: 5 }]}>Messaging regarding post:</Text>
                    <Text style={[styles.contextText, { color: currentTheme.colors.textSecondary }]} numberOfLines={3}>{postContent}</Text>
                    {postImage && (
                        <Image source={{ uri: postImage }} style={styles.contextImage} resizeMode="cover" />
                    )}
                </View>
            )}

            {loading ? (
                <View style={styles.centerContainer}>
                    <ActivityIndicator size="large" color={currentTheme.colors.primary} />
                </View>
            ) : (
                <FlatList
                    ref={flatListRef}
                    data={messages}
                    renderItem={renderMessageItem}
                    keyExtractor={item => item._id}
                    contentContainerStyle={styles.listContainer}
                    onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
                />
            )}

            {/* Input Footer */}
            <View style={[styles.inputContainer, { backgroundColor: currentTheme.colors.card, borderTopColor: currentTheme.colors.border }]}>
                <TextInput
                    style={[styles.input, { color: currentTheme.colors.text, backgroundColor: currentTheme.colors.background }]}
                    placeholder="Type a message..."
                    placeholderTextColor={currentTheme.colors.textSecondary}
                    value={inputText}
                    onChangeText={setInputText}
                    multiline
                />
                <TouchableOpacity
                    style={[styles.sendButton, { backgroundColor: inputText.trim() ? currentTheme.colors.primary : currentTheme.colors.border }]}
                    onPress={handleSend}
                    disabled={!inputText.trim() || sending}
                >
                    <Ionicons name="send" size={20} color="#FFF" style={{ marginLeft: 3 }} />
                </TouchableOpacity>
            </View>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    listContainer: {
        padding: 15,
        paddingBottom: 20
    },
    centerContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    messageWrapper: {
        marginBottom: 15,
        maxWidth: '85%',
    },
    messageMineWrapper: {
        alignSelf: 'flex-end',
    },
    messageTheirsWrapper: {
        alignSelf: 'flex-start',
    },
    messageBubble: {
        padding: 12,
        borderRadius: 18,
    },
    messageBubbleMine: {
        borderBottomRightRadius: 4,
    },
    messageBubbleTheirs: {
        borderBottomLeftRadius: 4,
    },
    messageText: {
        fontSize: 15,
        lineHeight: 20,
    },
    messageTime: {
        fontSize: 11,
        alignSelf: 'flex-end',
        marginTop: 4,
    },
    inputContainer: {
        flexDirection: 'row',
        padding: 10,
        paddingBottom: Platform.OS === 'ios' ? 25 : 10,
        borderTopWidth: 1,
        alignItems: 'flex-end',
    },
    input: {
        flex: 1,
        minHeight: 40,
        maxHeight: 100,
        borderRadius: 20,
        paddingHorizontal: 15,
        paddingTop: 10,
        paddingBottom: 10,
        marginRight: 10,
    },
    sendButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
    },
    contextBanner: {
        padding: 10,
        borderRadius: 8,
        borderWidth: 1,
        marginBottom: 5,
        opacity: 0.8,
    },
    activeContextBanner: {
        margin: 15,
        padding: 15,
        borderRadius: 12,
        borderWidth: 1,
    },
    contextTitle: {
        fontSize: 12,
        fontWeight: 'bold',
    },
    contextText: {
        fontSize: 13,
    },
    contextImage: {
        width: 60,
        height: 60,
        borderRadius: 6,
        marginTop: 8,
    }
});
