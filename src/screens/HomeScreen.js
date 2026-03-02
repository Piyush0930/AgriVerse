import React, { useState, useContext, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, ScrollView, Platform, FlatList, Dimensions, ImageBackground, Modal, TextInput, ActivityIndicator, Alert, PanResponder } from 'react-native';
import axios from 'axios';
import * as ImagePicker from 'expo-image-picker';
import { API_URL } from '../config';

const timeAgo = (date) => {
    const seconds = Math.floor((new Date() - new Date(date)) / 1000);
    let interval = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + " years ago";
    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + " months ago";
    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + " days ago";
    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + " hours ago";
    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + " minutes ago";
    return Math.floor(seconds) + " seconds ago";
};

const { width } = Dimensions.get('window');

const BANNERS = [
    {
        id: '1',
        title: 'Smart Crop Analysis',
        subtitle: 'AI-Powered Plant Disease Detection',
        image: require('../../assets/banner_smart_crop.png'),
        action: 'Scan',
        buttonText: 'Start Scanning Now'
    },
    {
        id: '2',
        title: 'Farmer Community',
        subtitle: 'Connect with experts & fellow farmers',
        image: require('../../assets/banner_community.png'),
        action: 'Community',
        buttonText: 'Join Discussion'
    },
    {
        id: '3',
        title: 'Live Market Prices',
        subtitle: 'Get real-time mandi rates instantly',
        image: require('../../assets/banner_market_prices.png'),
        action: 'Prices',
        buttonText: 'Check Prices'
    }
];
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LanguageContext } from '../context/LanguageContext';
import { ThemeContext } from '../context/ThemeContext';
import { AuthContext } from '../context/AuthContext';
import { StatusBar } from 'expo-status-bar';
import ScreenHeader from '../components/ScreenHeader';
import WeatherCard from '../components/WeatherCard';

export default function HomeScreen({ navigation }) {
    const { t } = useContext(LanguageContext);
    const { theme, isDarkMode } = useContext(ThemeContext);
    const { userToken, userInfo } = useContext(AuthContext);
    const currentTheme = theme;

    // PanResponder for swiping left to open messages
    const panResponder = useRef(
        PanResponder.create({
            onMoveShouldSetPanResponder: (evt, gestureState) => {
                return gestureState.dx < -20 && Math.abs(gestureState.dx) > Math.abs(gestureState.dy);
            },
            onPanResponderRelease: (evt, gestureState) => {
                if (gestureState.dx < -50) {
                    navigation.navigate('Conversations');
                }
            },
        })
    ).current;

    const flatListRef = useRef(null);
    const [currentIndex, setCurrentIndex] = useState(0);

    // Community Feed State
    const [posts, setPosts] = useState([]);
    const [loadingPosts, setLoadingPosts] = useState(true);
    const [activeFilter, setActiveFilter] = useState('Recent');
    const [modalVisible, setModalVisible] = useState(false);
    const [newPostContent, setNewPostContent] = useState('');
    const [newPostImage, setNewPostImage] = useState(null);
    const [posting, setPosting] = useState(false);

    // Comment Modal State
    const [commentModalVisible, setCommentModalVisible] = useState(false);
    const [activePost, setActivePost] = useState(null);
    const [commentText, setCommentText] = useState('');
    const [commenting, setCommenting] = useState(false);

    useEffect(() => {
        fetchPosts(activeFilter);
    }, [activeFilter]);

    const fetchPosts = async (filterName) => {
        try {
            setLoadingPosts(true);
            const headers = userToken ? { Authorization: `Bearer ${userToken}` } : {};
            const response = await axios.get(`${API_URL}/community/posts?filter=${filterName || activeFilter}`, { headers });
            if (response.data.success) {
                setPosts(response.data.data);
            }
        } catch (error) {
            console.error("Error fetching posts:", error);
        } finally {
            setLoadingPosts(false);
        }
    };

    const handleLike = async (postId) => {
        if (!userToken) {
            Alert.alert("Error", "Please login to like posts");
            return;
        }

        const userId = userInfo?.id || userInfo?._id;
        const originalPosts = [...posts];
        setPosts(posts.map(post => {
            if (post._id === postId) {
                const currentLikes = post.likes || [];
                const isLiked = currentLikes.includes(userId);
                let newLikes;
                if (isLiked) {
                    newLikes = currentLikes.filter(id => id !== userId);
                } else {
                    newLikes = [...currentLikes, userId];
                }
                return { ...post, likes: newLikes };
            }
            return post;
        }));

        try {
            const response = await axios.post(`${API_URL}/community/posts/${postId}/like`, {}, { headers: { Authorization: `Bearer ${userToken}` } });
            if (response.data.success) {
                setPosts(currentPosts => currentPosts.map(post => post._id === postId ? { ...post, likes: response.data.likes } : post));
            }
        } catch (error) {
            setPosts(originalPosts);
            Alert.alert("Error", "Could not update like");
        }
    };

    const pickImage = async () => {
        try {
            const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (status !== 'granted') return Alert.alert("Permission Denied", "We need permission to access your gallery.");
            let result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [4, 3], quality: 0.3, base64: true });
            if (!result.canceled && result.assets && result.assets.length > 0) setNewPostImage(`data:image/jpeg;base64,${result.assets[0].base64}`);
        } catch (error) { Alert.alert("Gallery Error", error.message); }
    };

    const takePhoto = async () => {
        try {
            const { status } = await ImagePicker.requestCameraPermissionsAsync();
            if (status !== 'granted') return Alert.alert("Permission Denied", "We need permission to use the camera.");
            let result = await ImagePicker.launchCameraAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [4, 3], quality: 0.3, base64: true });
            if (!result.canceled && result.assets && result.assets.length > 0) setNewPostImage(`data:image/jpeg;base64,${result.assets[0].base64}`);
        } catch (error) { Alert.alert("Camera Error", error.message); }
    };

    const handleCreatePost = async () => {
        if (!newPostContent.trim()) return Alert.alert("Error", "Please write something!");
        if (!userToken) return Alert.alert("Error", "You must be logged in to post.");
        setPosting(true);
        try {
            const response = await axios.post(`${API_URL}/community/posts`, { content: newPostContent, image: newPostImage, crop: 'General', region: 'India' }, { headers: { Authorization: `Bearer ${userToken}`, 'Content-Type': 'application/json' } });
            if (response.data.success) {
                setModalVisible(false);
                setNewPostContent('');
                setNewPostImage(null);
                fetchPosts();
            }
        } catch (error) {
            Alert.alert("Post Failed", "Could not create post. Please try again.");
        } finally {
            setPosting(false);
        }
    };

    const openCommentModal = (post) => {
        setActivePost(post);
        setCommentModalVisible(true);
    };

    const handleAddComment = async () => {
        if (!commentText.trim() || !activePost) return;

        setCommenting(true);

        // Optimistic UI update
        const tempId = `temp_${Date.now()}`;
        const newComment = {
            _id: tempId,
            user: {
                _id: userInfo?.id || userInfo?._id,
                username: userInfo?.username || 'You'
            },
            text: commentText,
            date: new Date().toISOString()
        };

        const assumedUpdatedComments = [...(activePost.comments || []), newComment];

        // Update local state immediately
        setActivePost({ ...activePost, comments: assumedUpdatedComments });
        setPosts(posts.map(post =>
            post._id === activePost._id ? { ...post, comments: assumedUpdatedComments } : post
        ));

        const submittedText = commentText;
        setCommentText('');

        try {
            const response = await axios.post(
                `${API_URL}/community/posts/${activePost._id}/comment`,
                { text: submittedText },
                { headers: { Authorization: `Bearer ${userToken}` } }
            );

            if (response.data.success) {
                const updatedComments = response.data.comments;
                setPosts(currentPosts => currentPosts.map(post =>
                    post._id === activePost._id ? { ...post, comments: updatedComments } : post
                ));
                setActivePost(currentActive => ({ ...currentActive, comments: updatedComments }));
            }
        } catch (error) {
            console.error("Comment error:", error);
            // Revert optimistic update
            setPosts(posts); // This should be handled better in a real app (store original posts before optimistic update)
            Alert.alert("Error", "Could not post comment");
        } finally {
            setCommenting(false);
        }
    };



    const renderBanner = ({ item }) => (
        <View style={styles.bannerWrapper}>
            <ImageBackground
                source={item.image}
                style={styles.bannerImageBg}
                imageStyle={{ borderRadius: 20 }}
                resizeMode="cover"
            >
                <View style={styles.bannerOverlay}>
                    <View style={styles.bannerTextContainer}>
                        <Text style={styles.bannerTitle}>{t[item.title] || item.title}</Text>
                        <Text style={styles.bannerSubtitle}>{t[item.subtitle] || item.subtitle}</Text>
                        <TouchableOpacity style={styles.bannerButton} onPress={() => navigation.navigate(item.action)}>
                            <Text style={styles.bannerButtonText}>{t[item.buttonText] || item.buttonText}</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </ImageBackground>
        </View>
    );

    return (
        <View style={[styles.container, { backgroundColor: currentTheme.colors.background }]} {...panResponder.panHandlers}>
            <StatusBar style={isDarkMode ? "light" : "dark"} />

            <ScreenHeader
                leftElement={
                    <View>
                        <Text style={[styles.greeting, { color: currentTheme.colors.textSecondary }]}>{t.welcome || "Welcome,"}</Text>
                        <Text style={[styles.username, { color: currentTheme.colors.text }]}>{userInfo?.username || t.farmer || "Farmer"}</Text>
                    </View>
                }
                rightElement={
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <TouchableOpacity
                            style={[styles.communityButton, { backgroundColor: '#E3F2FD', borderColor: '#2196F3' }]}
                            onPress={() => navigation.navigate('Conversations')}
                        >
                            <Ionicons name="chatbubble-ellipses-outline" size={24} color="#2196F3" />
                        </TouchableOpacity>
                    </View>
                }
            />

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

                {/* Banner Carousel */}
                <View style={styles.carouselContainer}>
                    <FlatList
                        ref={flatListRef}
                        data={BANNERS}
                        renderItem={renderBanner}
                        keyExtractor={item => item.id}
                        horizontal
                        pagingEnabled
                        showsHorizontalScrollIndicator={false}
                        onMomentumScrollEnd={(e) => {
                            const newIndex = Math.round(e.nativeEvent.contentOffset.x / width);
                            setCurrentIndex(newIndex);
                        }}
                    />
                    <View style={styles.paginationDots}>
                        {BANNERS.map((_, index) => (
                            <View
                                key={index}
                                style={[
                                    styles.dot,
                                    { backgroundColor: currentIndex === index ? '#4CAF50' : 'rgba(255,255,255,0.5)' }
                                ]}
                            />
                        ))}
                    </View>
                </View>

                {/* Weather Section */}
                <WeatherCard />

                {/* Community Feed */}
                <View style={styles.feedWrapper}>
                    <View style={styles.filterContainer}>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
                            {['Recent', 'Trending', 'Following'].map((filter, index) => (
                                <TouchableOpacity
                                    key={index}
                                    style={[
                                        styles.filterChip,
                                        {
                                            backgroundColor: activeFilter === filter ? '#4CAF50' : currentTheme.colors.card,
                                            borderColor: currentTheme.colors.border
                                        }
                                    ]}
                                    onPress={() => setActiveFilter(filter)}
                                >
                                    <Text style={[
                                        styles.filterText,
                                        { color: activeFilter === filter ? '#FFF' : currentTheme.colors.textSecondary }
                                    ]}>
                                        {filter}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>

                    {loadingPosts ? (
                        <ActivityIndicator size="large" color="#4CAF50" style={{ marginTop: 20 }} />
                    ) : (
                        posts.map(item => {
                            const isLiked = item.likes?.some(id => id === userInfo?.id || id === userInfo?._id);
                            return (
                                <View key={item._id} style={[styles.postCard, { backgroundColor: currentTheme.colors.card, borderColor: currentTheme.colors.border }]}>
                                    <View style={styles.postHeaderContainer}>
                                        <TouchableOpacity
                                            style={styles.postHeader}
                                            onPress={() => navigation.navigate('UserProfile', { userId: item.user?._id || item.user?.id })}
                                        >
                                            <View style={styles.avatarPlaceholder}>
                                                <Text style={styles.avatarText}>{item.user?.username?.charAt(0).toUpperCase() || 'U'}</Text>
                                            </View>
                                            <View style={styles.headerText}>
                                                <Text style={[styles.username, { color: currentTheme.colors.text }]}>
                                                    {item.user?.username || 'Unknown Farmer'}
                                                    {item.isExpert && <Ionicons name="checkmark-circle" size={14} color="#4CAF50" style={{ marginLeft: 5 }} />}
                                                </Text>
                                                <Text style={[styles.timestamp, { color: currentTheme.colors.textSecondary }]}>{timeAgo(item.createdAt)}</Text>
                                            </View>
                                        </TouchableOpacity>
                                    </View>
                                    <Text style={[styles.postContent, { color: currentTheme.colors.text }]}>{item.content}</Text>
                                    {item.image && (
                                        <Image source={{ uri: item.image }} style={styles.postImage} resizeMode="cover" />
                                    )}
                                    <View style={[styles.postActions, { borderColor: currentTheme.colors.border }]}>
                                        <TouchableOpacity style={styles.actionButton} onPress={() => handleLike(item._id)}>
                                            <Ionicons name={isLiked ? "heart" : "heart-outline"} size={20} color={isLiked ? "#E91E63" : currentTheme.colors.textSecondary} />
                                            <Text style={[styles.actionText, { color: isLiked ? "#E91E63" : currentTheme.colors.textSecondary }]}>{item.likes?.length || 0}</Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity style={styles.actionButton} onPress={() => openCommentModal(item)}>
                                            <Ionicons name="chatbubble-outline" size={20} color={currentTheme.colors.textSecondary} />
                                            <Text style={[styles.actionText, { color: currentTheme.colors.textSecondary }]}>{item.comments?.length || 0}</Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity style={styles.actionButton} onPress={() => { navigation.navigate('Chat', { receiverId: item.user?._id || item.user?.id, receiverName: item.user?.username, postId: item._id, postContent: item.content, postImage: item.image }); }}>
                                            <Ionicons name="paper-plane-outline" size={20} color={currentTheme.colors.textSecondary} />
                                            <Text style={[styles.actionText, { color: currentTheme.colors.textSecondary }]}>DM</Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            );
                        })
                    )}
                </View>

            </ScrollView>

            {/* Create Post FAB */}
            <TouchableOpacity style={styles.fab} onPress={() => setModalVisible(true)}>
                <Ionicons name="add" size={30} color="#FFF" />
            </TouchableOpacity>

            {/* Create Post Modal */}
            <Modal animationType="slide" transparent={true} visible={modalVisible} onRequestClose={() => setModalVisible(false)}>
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalContent, { backgroundColor: currentTheme.colors.background }]}>
                        <View style={styles.modalHeader}>
                            <Text style={[styles.modalTitle, { color: currentTheme.colors.text }]}>Create a Post</Text>
                            <TouchableOpacity onPress={() => { setModalVisible(false); setNewPostContent(''); setNewPostImage(null); }}><Ionicons name="close" size={28} color={currentTheme.colors.textSecondary} /></TouchableOpacity>
                        </View>
                        <TextInput style={[styles.input, { color: currentTheme.colors.text, borderColor: currentTheme.colors.border, backgroundColor: currentTheme.colors.card }]} placeholder="What's on your mind? Ask the community..." placeholderTextColor={currentTheme.colors.textSecondary} multiline value={newPostContent} onChangeText={setNewPostContent} />
                        {newPostImage && (
                            <View style={styles.imagePreviewContainer}>
                                <Image source={{ uri: newPostImage }} style={styles.imagePreview} />
                                <TouchableOpacity style={styles.removeImageBtn} onPress={() => setNewPostImage(null)}>
                                    <Ionicons name="close-circle" size={24} color="#FF5252" />
                                </TouchableOpacity>
                            </View>
                        )}
                        <View style={styles.modalActions}>
                            <View style={styles.mediaButtons}>
                                <TouchableOpacity style={[styles.mediaBtn, { backgroundColor: currentTheme.colors.card, borderColor: currentTheme.colors.border }]} onPress={takePhoto}>
                                    <Ionicons name="camera-outline" size={22} color="#4CAF50" />
                                    <Text style={[styles.mediaBtnText, { color: currentTheme.colors.text }]}>Camera</Text>
                                </TouchableOpacity>
                                <TouchableOpacity style={[styles.mediaBtn, { backgroundColor: currentTheme.colors.card, borderColor: currentTheme.colors.border }]} onPress={pickImage}>
                                    <Ionicons name="image-outline" size={22} color="#2196F3" />
                                    <Text style={[styles.mediaBtnText, { color: currentTheme.colors.text }]}>Gallery</Text>
                                </TouchableOpacity>
                            </View>
                            <TouchableOpacity style={[styles.postBtn, (!newPostContent.trim() && !newPostImage) || posting ? styles.postBtnDisabled : null]} onPress={handleCreatePost} disabled={(!newPostContent.trim() && !newPostImage) || posting}>
                                {posting ? <ActivityIndicator color="#FFF" /> : <Text style={styles.postBtnText}>Post</Text>}
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* Comments Modal */}
            <Modal
                animationType="slide"
                transparent={true}
                visible={commentModalVisible}
                onRequestClose={() => setCommentModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalContent, { backgroundColor: currentTheme.colors.card, height: '90%' }]}>
                        <View style={styles.modalHeader}>
                            <Text style={[styles.modalTitle, { color: currentTheme.colors.text }]}>Comments</Text>
                            <TouchableOpacity onPress={() => setCommentModalVisible(false)}>
                                <Ionicons name="close" size={24} color={currentTheme.colors.text} />
                            </TouchableOpacity>
                        </View>

                        <FlatList
                            data={activePost?.comments || []}
                            keyExtractor={(item, index) => index.toString()}
                            renderItem={({ item }) => (
                                <View style={{ marginBottom: 15, padding: 10, backgroundColor: currentTheme.colors.background, borderRadius: 10 }}>
                                    <Text style={{ fontWeight: 'bold', color: '#4CAF50', marginBottom: 2 }}>
                                        {item.user?.username || 'Farmer'}
                                    </Text>
                                    <Text style={{ color: currentTheme.colors.text }}>{item.text}</Text>
                                    <Text style={{ fontSize: 10, color: currentTheme.colors.textSecondary, marginTop: 5 }}>
                                        {timeAgo(item.date)}
                                    </Text>
                                </View>
                            )}
                            ListEmptyComponent={
                                <Text style={{ textAlign: 'center', color: currentTheme.colors.textSecondary, marginTop: 20 }}>
                                    No comments yet.
                                </Text>
                            }
                        />

                        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10, borderTopWidth: 1, borderColor: currentTheme.colors.border, paddingTop: 10 }}>
                            <TextInput
                                style={[styles.commentInput, { color: currentTheme.colors.text, borderColor: currentTheme.colors.border, backgroundColor: currentTheme.colors.background }]}
                                placeholder="Write a comment..."
                                placeholderTextColor={currentTheme.colors.textSecondary}
                                value={commentText}
                                onChangeText={setCommentText}
                            />
                            <TouchableOpacity
                                style={[styles.sendButton, { backgroundColor: commentText.trim() ? '#4CAF50' : '#ccc' }]}
                                onPress={handleAddComment}
                                disabled={!commentText.trim() || commenting}
                            >
                                {commenting ? <ActivityIndicator size="small" color="#FFF" /> : <Ionicons name="send" size={20} color="#FFF" />}
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 15,
    },
    greeting: {
        fontSize: 14,
    },
    username: {
        fontSize: 20,
        fontWeight: 'bold',
    },
    communityButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
    },
    scrollContent: {
        paddingBottom: 100,
    },
    carouselContainer: {
        marginTop: 10,
        marginBottom: 10,
    },
    bannerWrapper: {
        width: width,
        paddingHorizontal: 20,
    },
    bannerImageBg: {
        width: '100%',
        height: 180,
        borderRadius: 20,
        overflow: 'hidden',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 6,
        elevation: 8,
    },
    bannerOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.4)',
        padding: 20,
        justifyContent: 'center',
    },
    bannerTextContainer: {
        flex: 1,
        justifyContent: 'center',
    },
    bannerTitle: {
        color: '#FFFFFF',
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 8,
        textShadowColor: 'rgba(0, 0, 0, 0.75)',
        textShadowOffset: { width: -1, height: 1 },
        textShadowRadius: 10
    },
    bannerSubtitle: {
        color: 'rgba(255,255,255,0.95)',
        fontSize: 15,
        marginBottom: 20,
        fontWeight: '500',
    },
    bannerButton: {
        backgroundColor: '#FFFFFF',
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 25,
        alignSelf: 'flex-start',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 3,
        elevation: 4,
    },
    bannerButtonText: {
        color: '#4CAF50',
        fontWeight: 'bold',
        fontSize: 14,
    },
    paginationDots: {
        flexDirection: 'row',
        justifyContent: 'center',
        position: 'absolute',
        bottom: 15,
        width: '100%',
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginHorizontal: 4,
    },
    // --- Feed & Modal Styles ---
    feedWrapper: {
        flex: 1,
    },
    filterContainer: {
        marginVertical: 10,
    },
    filterScroll: {
        paddingHorizontal: 20,
    },
    filterChip: {
        paddingHorizontal: 20,
        paddingVertical: 8,
        borderRadius: 20,
        marginRight: 10,
        borderWidth: 1,
    },
    filterText: {
        fontWeight: 'bold',
        fontSize: 14,
    },
    postCard: {
        marginHorizontal: 15,
        marginBottom: 15,
        padding: 15,
        borderRadius: 15,
        borderWidth: 1,
    },
    postHeaderContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 10,
    },
    postHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    avatarPlaceholder: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#4CAF50',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    avatarText: {
        color: '#FFF',
        fontWeight: 'bold',
        fontSize: 16,
    },
    headerText: {
        flex: 1,
    },
    username: {
        fontWeight: 'bold',
        fontSize: 16,
    },
    timestamp: {
        fontSize: 12,
        marginTop: 2,
    },
    postContent: {
        fontSize: 15,
        lineHeight: 22,
        marginBottom: 12,
    },
    postImage: {
        width: '100%',
        height: 200,
        borderRadius: 10,
        marginBottom: 12,
    },
    postActions: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        paddingTop: 12,
        borderTopWidth: 1,
    },
    actionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 5,
    },
    actionText: {
        marginLeft: 6,
        fontWeight: 'bold',
    },
    fab: {
        position: 'absolute',
        bottom: 85,
        right: 20,
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: '#4CAF50',
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 5,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 3,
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
        minHeight: '60%',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
    },
    input: {
        height: 120,
        borderWidth: 1,
        borderRadius: 10,
        padding: 15,
        textAlignVertical: 'top',
        fontSize: 16,
        marginBottom: 15,
    },
    imagePreviewContainer: {
        position: 'relative',
        marginBottom: 15,
    },
    imagePreview: {
        width: '100%',
        height: 200,
        borderRadius: 10,
    },
    removeImageBtn: {
        position: 'absolute',
        top: 10,
        right: 10,
        backgroundColor: '#FFF',
        borderRadius: 12,
    },
    modalActions: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 'auto',
    },
    mediaButtons: {
        flexDirection: 'row',
        gap: 10,
    },
    mediaBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
        paddingHorizontal: 15,
        borderRadius: 20,
        borderWidth: 1,
    },
    mediaBtnText: {
        marginLeft: 5,
        fontWeight: 'bold',
    },
    postBtn: {
        backgroundColor: '#4CAF50',
        paddingVertical: 12,
        paddingHorizontal: 30,
        borderRadius: 25,
        minWidth: 100,
        alignItems: 'center',
    },
    postBtnDisabled: {
        backgroundColor: '#A5D6A7',
    },
    postBtnText: {
        color: '#FFF',
        fontWeight: 'bold',
        fontSize: 16,
    },
    commentInput: {
        flex: 1,
        borderRadius: 20,
        borderWidth: 1,
        paddingHorizontal: 15,
        height: 45,
        marginRight: 10
    },
    sendButton: {
        width: 45,
        height: 45,
        borderRadius: 22.5,
        justifyContent: 'center',
        alignItems: 'center'
    }
});
