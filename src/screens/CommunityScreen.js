import React, { useContext, useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, FlatList, Modal, TextInput, Image, ActivityIndicator, Alert } from 'react-native';
import { ThemeContext } from '../context/ThemeContext';
import { AuthContext } from '../context/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import ScreenHeader from '../components/ScreenHeader';
import axios from 'axios';
import * as ImagePicker from 'expo-image-picker';
import { API_URL } from '../config';
// import { formatDistanceToNow } from 'date-fns'; // Removed: causing error, using helper instead

// Simple time ago helper if date-fns is not available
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

export default function CommunityScreen({ navigation }) {
    const { theme, isDarkMode } = useContext(ThemeContext);
    const { userToken, userInfo, logout } = useContext(AuthContext); // Get token and logout function

    const currentTheme = theme;

    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    // Create Post State
    const [modalVisible, setModalVisible] = useState(false);
    const [newPostContent, setNewPostContent] = useState('');
    const [newPostImage, setNewPostImage] = useState(null);
    const [posting, setPosting] = useState(false);
    const [activeFilter, setActiveFilter] = useState('Recent');

    useEffect(() => {
        fetchPosts(activeFilter);
    }, [activeFilter]);

    const fetchPosts = async (filterName) => {
        try {
            setLoading(true);
            const headers = userToken ? { Authorization: `Bearer ${userToken}` } : {};
            const response = await axios.get(`${API_URL}/community/posts?filter=${filterName || activeFilter}`, { headers });
            if (response.data.success) {
                setPosts(response.data.data);
            }
        } catch (error) {
            console.error("Error fetching posts:", error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const handleRefresh = () => {
        setRefreshing(true);
        fetchPosts();
    };

    const pickImage = async () => {
        try {
            const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert("Permission Denied", "We need permission to access your gallery to select photos.");
                return;
            }

            let result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                allowsEditing: true,
                aspect: [4, 3],
                quality: 0.3,
                base64: true,
            });

            if (!result.canceled && result.assets && result.assets.length > 0) {
                setNewPostImage(`data:image/jpeg;base64,${result.assets[0].base64}`);
            }
        } catch (error) {
            console.error("Gallery Error:", error);
            Alert.alert("Gallery Error", error.message || "Failed to open gallery");
        }
    };

    const takePhoto = async () => {
        try {
            const { status } = await ImagePicker.requestCameraPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert("Permission Denied", "We need permission to use the camera to take photos.");
                return;
            }

            let result = await ImagePicker.launchCameraAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                allowsEditing: true,
                aspect: [4, 3],
                quality: 0.3,
                base64: true,
            });

            if (!result.canceled && result.assets && result.assets.length > 0) {
                setNewPostImage(`data:image/jpeg;base64,${result.assets[0].base64}`);
            }
        } catch (error) {
            console.error("Camera Error:", error);
            Alert.alert("Camera Error", error.message || "Failed to open camera");
        }
    };

    const handleCreatePost = async () => {
        if (!newPostContent.trim()) {
            Alert.alert("Error", "Please write something!");
            return;
        }
        if (newPostImage) {
            console.log("DEBUG: Image payload size (chars):", newPostImage.length);
        }

        if (!userToken) {
            Alert.alert("Error", "You must be logged in to post.");
            return;
        }

        setPosting(true);
        try {
            console.log(`DEBUG: Sending request to ${API_URL}/community/posts`);
            const response = await axios.post(
                `${API_URL}/community/posts`,
                {
                    content: newPostContent,
                    image: newPostImage,
                    crop: 'General',
                    region: 'India'
                },
                {
                    headers: {
                        Authorization: `Bearer ${userToken}`,
                        'Content-Type': 'application/json'
                    },
                    maxBodyLength: Infinity,
                    maxContentLength: Infinity,
                    timeout: 30000 // 30 seconds
                }
            );

            if (response.data.success) {
                setModalVisible(false);
                setNewPostContent('');
                setNewPostImage(null);
                fetchPosts();
            }
        } catch (error) {
            console.error("Error creating post:", error);
            if (error.response) {
                console.error("DEBUG: Server Error Response:", error.response.status, error.response.data);

                if (error.response.status === 413) {
                    Alert.alert("Error", "Image is too large for the server. Try a different photo or smaller crop.");
                } else {
                    Alert.alert("Post Failed", `Status: ${error.response.status}\nMessage: ${error.response.data?.message || "Unknown error"}`);
                }
            } else if (error.request) {
                console.error("DEBUG: No response received:", error.request);
                Alert.alert("Network Error", "No response from server. Check your connection.");
            } else {
                console.error("DEBUG: Error message:", error.message);
                Alert.alert("Error", error.message);
            }
        } finally {
            setPosting(false);
        }
    };

    const handleLike = async (postId) => {
        if (!userToken) {
            Alert.alert("Error", "Please login to like posts");
            return;
        }

        const userId = userInfo?.id || userInfo?._id;

        // Optimistic UI update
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
            const response = await axios.post(
                `${API_URL}/community/posts/${postId}/like`,
                {},
                { headers: { Authorization: `Bearer ${userToken}` } }
            );

            if (response.data.success) {
                // Ensure state matches server if there was a discrepancy
                setPosts(currentPosts => currentPosts.map(post =>
                    post._id === postId ? { ...post, likes: response.data.likes } : post
                ));
            }
        } catch (error) {
            console.error("Like error:", error);
            // Revert changes on error
            setPosts(originalPosts);
            Alert.alert("Error", "Could not update like");
        }
    };

    const [updateModalVisible, setUpdateModalVisible] = useState(false);
    const [editingPost, setEditingPost] = useState(null);
    const [editContent, setEditContent] = useState('');
    const [isUpdating, setIsUpdating] = useState(false);

    const [commentModalVisible, setCommentModalVisible] = useState(false);
    const [activePost, setActivePost] = useState(null);
    const [commentText, setCommentText] = useState('');
    const [commenting, setCommenting] = useState(false);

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

        const originalPosts = [...posts];
        const originalActivePost = { ...activePost };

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

                // Update global posts list with server data
                setPosts(currentPosts => currentPosts.map(post =>
                    post._id === activePost._id ? { ...post, comments: updatedComments } : post
                ));

                // Update active post in modal with server data
                setActivePost(currentActive => ({ ...currentActive, comments: updatedComments }));
            }
        } catch (error) {
            console.error("Comment error:", error);

            // Revert optimistic update
            setActivePost(originalActivePost);
            setPosts(originalPosts);
            setCommentText(submittedText);

            Alert.alert("Error", "Could not add comment");
        } finally {
            setCommenting(false);
        }
    };

    const handleDeletePost = async (postId) => {
        Alert.alert(
            "Delete Post",
            "Are you sure you want to delete this post?",
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Delete",
                    style: "destructive",
                    onPress: async () => {
                        try {
                            const response = await axios.delete(`${API_URL}/community/posts/${postId}`, {
                                headers: { Authorization: `Bearer ${userToken}` }
                            });
                            if (response.data.success) {
                                setPosts(posts.filter(p => p._id !== postId));
                            }
                        } catch (error) {
                            console.error("Delete error:", error);
                            Alert.alert("Error", "Could not delete post");
                        }
                    }
                }
            ]
        );
    };

    const handleUpdatePost = async () => {
        if (!editContent.trim()) return;

        setIsUpdating(true);
        try {
            const response = await axios.put(
                `${API_URL}/community/posts/${editingPost._id}`,
                { content: editContent },
                { headers: { Authorization: `Bearer ${userToken}` } }
            );

            if (response.data.success) {
                setPosts(posts.map(p => p._id === editingPost._id ? { ...p, content: editContent } : p));
                setUpdateModalVisible(false);
                setEditingPost(null);
                setEditContent('');
            }
        } catch (error) {
            console.error("Update error:", error);
            Alert.alert("Error", "Could not update post");
        } finally {
            setIsUpdating(false);
        }
    };

    const openUpdateModal = (post) => {
        setEditingPost(post);
        setEditContent(post.content);
        setUpdateModalVisible(true);
    };

    const renderPostItem = ({ item }) => {
        const isLiked = item.likes?.some(id => id === userInfo?.id || id === userInfo?._id);
        const isOwnPost = item.user?._id === userInfo?.id || item.user?._id === userInfo?._id || item.user?.id === userInfo?.id;

        return (
            <View style={[styles.postCard, { backgroundColor: currentTheme.colors.card, borderColor: currentTheme.colors.border }]}>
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

                    {isOwnPost && (
                        <View style={styles.optionsRow}>
                            <TouchableOpacity onPress={() => openUpdateModal(item)} style={styles.optionBtn}>
                                <Ionicons name="create-outline" size={20} color={currentTheme.colors.textSecondary} />
                            </TouchableOpacity>
                            <TouchableOpacity onPress={() => handleDeletePost(item._id)} style={styles.optionBtn}>
                                <Ionicons name="trash-outline" size={20} color="#FF5252" />
                            </TouchableOpacity>
                        </View>
                    )}
                </View>

                <Text style={[styles.postContent, { color: currentTheme.colors.text }]}>{item.content}</Text>

                {item.image && (
                    <Image source={{ uri: item.image }} style={styles.postImage} resizeMode="cover" />
                )}

                <View style={[styles.postActions, { borderColor: currentTheme.colors.border }]}>
                    <TouchableOpacity style={styles.actionButton} onPress={() => handleLike(item._id)}>
                        <Ionicons
                            name={isLiked ? "heart" : "heart-outline"}
                            size={20}
                            color={isLiked ? "#E91E63" : currentTheme.colors.textSecondary}
                        />
                        <Text style={[styles.actionText, { color: isLiked ? "#E91E63" : currentTheme.colors.textSecondary }]}>
                            {item.likes?.length || 0}
                        </Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.actionButton} onPress={() => openCommentModal(item)}>
                        <Ionicons name="chatbubble-outline" size={20} color={currentTheme.colors.textSecondary} />
                        <Text style={[styles.actionText, { color: currentTheme.colors.textSecondary }]}>
                            {item.comments?.length || 0}
                        </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={styles.actionButton}
                        onPress={() => {
                            navigation.navigate('Chat', {
                                receiverId: item.user?._id || item.user?.id,
                                receiverName: item.user?.username,
                                postId: item._id,
                                postContent: item.content,
                                postImage: item.image
                            });
                        }}
                    >
                        <Ionicons name="paper-plane-outline" size={20} color={currentTheme.colors.textSecondary} />
                        <Text style={[styles.actionText, { color: currentTheme.colors.textSecondary }]}>Direct Msg</Text>
                    </TouchableOpacity>
                </View>
            </View>
        );
    };

    return (
        <View style={[styles.container, { backgroundColor: currentTheme.colors.background }]}>
            <StatusBar style={isDarkMode ? "light" : "dark"} />
            <ScreenHeader
                title="Farmer Community"
                showBackButton={true}
                onBackPress={() => navigation.goBack()}
            />

            {/* Create Post Action */}
            <TouchableOpacity
                style={[styles.createPostContainer, { backgroundColor: currentTheme.colors.card, borderBottomColor: currentTheme.colors.border }]}
                onPress={() => setModalVisible(true)}
            >
                <View style={styles.userAvatarPlaceholder} >
                    <Text style={{ color: '#fff', fontWeight: 'bold' }}>{userInfo?.username?.charAt(0).toUpperCase() || 'U'}</Text>
                </View>
                <Text style={[styles.placeholderText, { color: currentTheme.colors.textSecondary }]}>What's on your farm today?</Text>
                <Ionicons name="images-outline" size={24} color="#4CAF50" />
            </TouchableOpacity>

            {/* Filters */}
            <View style={styles.filterContainer}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
                    {['Recent', 'Trending', 'Experts', 'My Crops'].map((filter, index) => (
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
                            <Text style={[styles.filterText, { color: activeFilter === filter ? '#FFF' : currentTheme.colors.text }]}>
                                {filter}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>

            {/* Post List */}
            {loading ? (
                <ActivityIndicator size="large" color="#4CAF50" style={{ marginTop: 50 }} />
            ) : (
                <FlatList
                    data={posts}
                    renderItem={renderPostItem}
                    keyExtractor={item => item._id}
                    contentContainerStyle={styles.listContent}
                    refreshing={refreshing}
                    onRefresh={handleRefresh}
                    ListEmptyComponent={
                        <View style={styles.emptyState}>
                            <Ionicons name="people-outline" size={64} color={currentTheme.colors.textSecondary} />
                            <Text style={{ color: currentTheme.colors.textSecondary, marginTop: 10 }}>No posts yet. Be the first to share!</Text>
                        </View>
                    }
                />
            )}

            {/* Create Post Modal */}
            <Modal
                animationType="slide"
                transparent={true}
                visible={modalVisible}
                onRequestClose={() => setModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalContent, { backgroundColor: currentTheme.colors.card }]}>
                        <View style={styles.modalHeader}>
                            <Text style={[styles.modalTitle, { color: currentTheme.colors.text }]}>Create Post</Text>
                            <TouchableOpacity onPress={() => setModalVisible(false)}>
                                <Ionicons name="close" size={24} color={currentTheme.colors.text} />
                            </TouchableOpacity>
                        </View>

                        <TextInput
                            style={[styles.input, { color: currentTheme.colors.text, borderColor: currentTheme.colors.border, backgroundColor: currentTheme.colors.background }]}
                            placeholder="Share your farming experience..."
                            placeholderTextColor={currentTheme.colors.textSecondary}
                            multiline
                            value={newPostContent}
                            onChangeText={setNewPostContent}
                        />

                        {newPostImage && (
                            <View style={{ marginBottom: 15, position: 'relative' }}>
                                <Image source={{ uri: newPostImage }} style={{ width: '100%', height: 200, borderRadius: 10 }} />
                                <TouchableOpacity
                                    style={{ position: 'absolute', top: 5, right: 5, backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 15, padding: 5 }}
                                    onPress={() => setNewPostImage(null)}
                                >
                                    <Ionicons name="close" size={16} color="#FFF" />
                                </TouchableOpacity>
                            </View>
                        )}

                        <View style={{ flexDirection: 'row', justifyContent: 'space-around', marginBottom: 20, paddingVertical: 10 }}>
                            <TouchableOpacity
                                onPress={pickImage}
                                style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: currentTheme.colors.background, padding: 12, borderRadius: 10, elevation: 2 }}
                                activeOpacity={0.7}
                            >
                                <Ionicons name="image-outline" size={26} color="#4CAF50" />
                                <Text style={{ marginLeft: 8, color: '#4CAF50', fontWeight: 'bold' }}>Gallery</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                onPress={takePhoto}
                                style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: currentTheme.colors.background, padding: 12, borderRadius: 10, elevation: 2 }}
                                activeOpacity={0.7}
                            >
                                <Ionicons name="camera-outline" size={26} color="#4CAF50" />
                                <Text style={{ marginLeft: 8, color: '#4CAF50', fontWeight: 'bold' }}>Camera</Text>
                            </TouchableOpacity>
                        </View>

                        <TouchableOpacity
                            style={[styles.postButton, { opacity: posting ? 0.7 : 1 }]}
                            onPress={handleCreatePost}
                            disabled={posting}
                        >
                            {posting ? <ActivityIndicator color="#FFF" /> : <Text style={styles.postButtonText}>Post</Text>}
                        </TouchableOpacity>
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

            {/* Update Post Modal */}
            <Modal
                animationType="slide"
                transparent={true}
                visible={updateModalVisible}
                onRequestClose={() => setUpdateModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalContent, { backgroundColor: currentTheme.colors.card }]}>
                        <View style={styles.modalHeader}>
                            <Text style={[styles.modalTitle, { color: currentTheme.colors.text }]}>Update Post</Text>
                            <TouchableOpacity onPress={() => setUpdateModalVisible(false)}>
                                <Ionicons name="close" size={24} color={currentTheme.colors.text} />
                            </TouchableOpacity>
                        </View>

                        <TextInput
                            style={[styles.input, { color: currentTheme.colors.text, borderColor: currentTheme.colors.border, backgroundColor: currentTheme.colors.background }]}
                            placeholder="Edit your post..."
                            placeholderTextColor={currentTheme.colors.textSecondary}
                            multiline
                            value={editContent}
                            onChangeText={setEditContent}
                        />

                        <TouchableOpacity
                            style={[styles.postButton, { opacity: isUpdating ? 0.7 : 1 }]}
                            onPress={handleUpdatePost}
                            disabled={isUpdating}
                        >
                            {isUpdating ? <ActivityIndicator color="#FFF" /> : <Text style={styles.postButtonText}>Update</Text>}
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            <TouchableOpacity style={styles.fab} onPress={() => setModalVisible(true)}>
                <Ionicons name="add" size={30} color="#FFF" />
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    createPostContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 15,
        borderBottomWidth: 1,
    },
    userAvatarPlaceholder: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#4CAF50',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 10,
    },
    placeholderText: {
        flex: 1,
        fontSize: 16,
    },
    filterContainer: {
        paddingVertical: 10,
    },
    filterScroll: {
        paddingHorizontal: 15,
    },
    filterChip: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        marginRight: 10,
        borderWidth: 1,
    },
    filterText: {
        fontWeight: '600',
        fontSize: 14,
    },
    listContent: {
        padding: 15,
        paddingBottom: 100,
    },
    postCard: {
        borderRadius: 15,
        padding: 15,
        marginBottom: 15,
        borderWidth: 1,
    },
    postHeaderContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
    },
    postHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    optionsRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    optionBtn: {
        padding: 5,
        marginLeft: 10,
    },
    avatarPlaceholder: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#4CAF50',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 10,
    },
    avatarText: {
        color: '#FFF',
        fontWeight: 'bold',
        fontSize: 18,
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
    },
    postContent: {
        fontSize: 15,
        lineHeight: 22,
        marginBottom: 15,
    },
    postImage: {
        width: '100%',
        height: 200,
        borderRadius: 10,
        marginBottom: 15
    },
    postActions: {
        flexDirection: 'row',
        paddingTop: 10,
        borderTopWidth: 1,
    },
    actionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        marginRight: 25,
    },
    actionText: {
        marginLeft: 5,
        fontSize: 14,
        fontWeight: '600'
    },
    emptyState: {
        alignItems: 'center',
        marginTop: 50,
    },
    fab: {
        position: 'absolute',
        bottom: 20,
        right: 20,
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: '#4CAF50',
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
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
        height: '80%',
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
        flex: 1,
        borderRadius: 10,
        borderWidth: 1,
        padding: 15,
        fontSize: 16,
        marginBottom: 20,
        textAlignVertical: 'top'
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
    },
    postButton: {
        backgroundColor: '#4CAF50',
        padding: 15,
        borderRadius: 12,
        alignItems: 'center',
    },
    postButtonText: {
        color: '#FFF',
        fontWeight: 'bold',
        fontSize: 16,
    },
});
