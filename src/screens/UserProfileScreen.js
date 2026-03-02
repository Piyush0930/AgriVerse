import React, { useState, useEffect, useContext } from 'react';
import { View, Text, StyleSheet, Image, FlatList, TouchableOpacity, ActivityIndicator, Alert, Dimensions, Modal, TextInput, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeContext } from '../context/ThemeContext';
import { AuthContext } from '../context/AuthContext';
import { API_URL } from '../config';
import axios from 'axios';
import ScreenHeader from '../components/ScreenHeader';
import { StatusBar } from 'expo-status-bar';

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

export default function UserProfileScreen({ route, navigation }) {
    const { theme, isDarkMode } = useContext(ThemeContext);
    const { userToken, userInfo } = useContext(AuthContext);
    const currentTheme = theme;

    // Use route.params.userId if navigating from another screen, 
    // otherwise fallback to the logged in user's ID if accessed via Tab bar.
    const userId = route?.params?.userId || userInfo?._id || userInfo?.id;
    const isOwnProfile = userId === (userInfo?._id || userInfo?.id);

    const [loading, setLoading] = useState(true);
    const [profileData, setProfileData] = useState(null);
    const [posts, setPosts] = useState([]);
    const [followLoading, setFollowLoading] = useState(false);

    const [updateModalVisible, setUpdateModalVisible] = useState(false);
    const [editingPost, setEditingPost] = useState(null);
    const [editContent, setEditContent] = useState('');
    const [isUpdating, setIsUpdating] = useState(false);

    const [commentModalVisible, setCommentModalVisible] = useState(false);
    const [activePost, setActivePost] = useState(null);
    const [commentText, setCommentText] = useState('');
    const [commenting, setCommenting] = useState(false);

    const [followersModalVisible, setFollowersModalVisible] = useState(false);
    const [followers, setFollowers] = useState([]);
    const [followersLoading, setFollowersLoading] = useState(false);

    useEffect(() => {
        fetchProfile();
    }, [userId]);

    const fetchProfile = async () => {
        try {
            setLoading(true);
            const headers = userToken ? { Authorization: `Bearer ${userToken}` } : {};
            const response = await axios.get(`${API_URL}/users/${userId}/profile`, { headers });

            if (response.data.success) {
                setProfileData(response.data.data.user);
                setPosts(response.data.data.posts);
            }
        } catch (error) {
            console.error("Error fetching profile:", error);
            Alert.alert("Error", "Could not load profile");
        } finally {
            setLoading(false);
        }
    };

    const handleFollowToggle = async () => {
        if (!userToken) {
            Alert.alert("Login Required", "Please login to follow users");
            return;
        }

        try {
            setFollowLoading(true);
            const response = await axios.post(
                `${API_URL}/users/${userId}/follow`,
                {},
                { headers: { Authorization: `Bearer ${userToken}` } }
            );

            if (response.data.success) {
                setProfileData({
                    ...profileData,
                    isFollowing: response.data.isFollowing,
                    followerCount: response.data.followers
                });
            }
        } catch (error) {
            console.error("Follow error:", error);
            Alert.alert("Error", error.response?.data?.message || "Failed to update follow status");
        } finally {
            setFollowLoading(false);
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

    const handleLike = async (postId) => {
        if (!userToken) {
            Alert.alert("Error", "Please login to like posts");
            return;
        }

        const currentUserId = userInfo?.id || userInfo?._id;

        // Optimistic UI update
        const originalPosts = [...posts];
        setPosts(posts.map(post => {
            if (post._id === postId) {
                const currentLikes = post.likes || [];
                const isLiked = currentLikes.includes(currentUserId);

                let newLikes;
                if (isLiked) {
                    newLikes = currentLikes.filter(id => id !== currentUserId);
                } else {
                    newLikes = [...currentLikes, currentUserId];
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
                // Ensure state matches server
                setPosts(currentPosts => currentPosts.map(post =>
                    post._id === postId ? { ...post, likes: response.data.likes } : post
                ));
            }
        } catch (error) {
            console.error("Like error:", error);
            // Revert on error
            setPosts(originalPosts);
            Alert.alert("Error", "Could not update like");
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

                setPosts(currentPosts => currentPosts.map(post =>
                    post._id === activePost._id ? { ...post, comments: updatedComments } : post
                ));
                setActivePost(currentActive => ({ ...currentActive, comments: updatedComments }));
            }
        } catch (error) {
            console.error("Comment error:", error);
            setActivePost(originalActivePost);
            setPosts(originalPosts);
            setCommentText(submittedText);
            Alert.alert("Error", "Could not add comment");
        } finally {
            setCommenting(false);
        }
    };

    const fetchFollowers = async () => {
        setFollowersModalVisible(true);
        setFollowersLoading(true);
        try {
            const response = await axios.get(`${API_URL}/users/${userId}/followers`, {
                headers: { Authorization: `Bearer ${userToken}` }
            });

            if (response.data.success) {
                setFollowers(response.data.data);
            }
        } catch (error) {
            console.error("Fetch followers error:", error);
            Alert.alert("Error", "Could not load followers list");
        } finally {
            setFollowersLoading(false);
        }
    };


    const renderPostItem = ({ item }) => {
        const currentUserId = userInfo?.id || userInfo?._id;
        const isLiked = item.likes?.includes(currentUserId);

        return (
            <View style={[styles.postCard, { backgroundColor: currentTheme.colors.card, borderColor: currentTheme.colors.border }]}>
                <View style={styles.postHeaderContainer}>
                    <View style={styles.postHeader}>
                        <Image
                            source={profileData?.avatar ? { uri: profileData.avatar } : { uri: 'https://via.placeholder.com/40' }}
                            style={styles.postAvatar}
                        />
                        <View>
                            <Text style={[styles.postUsername, { color: currentTheme.colors.text }]}>{profileData?.username}</Text>
                            <Text style={[styles.postExperience, { color: currentTheme.colors.textSecondary }]}>Experience: {profileData?.experience || 'Professional Farmer'}</Text>
                        </View>
                    </View>
                    {isOwnProfile && (
                        <View style={styles.optionsRow}>
                            <TouchableOpacity onPress={() => openUpdateModal(item)} style={styles.optionBtn}>
                                <Ionicons name="create-outline" size={18} color={currentTheme.colors.textSecondary} />
                            </TouchableOpacity>
                            <TouchableOpacity onPress={() => handleDeletePost(item._id)} style={styles.optionBtn}>
                                <Ionicons name="trash-outline" size={18} color="#FF5252" />
                            </TouchableOpacity>
                        </View>
                    )}
                </View>
                <Text style={[styles.postContent, { color: currentTheme.colors.text }]}>{item.content}</Text>
                {item.image && (
                    <Image source={{ uri: item.image }} style={styles.postImage} resizeMode="cover" />
                )}
                <View style={styles.postFooter}>
                    <View style={styles.engagementRow}>
                        <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center' }} onPress={() => handleLike(item._id)}>
                            <Ionicons name={isLiked ? "heart" : "heart-outline"} size={20} color={isLiked ? "#E91E63" : currentTheme.colors.textSecondary} />
                            <Text style={[styles.engagementText, { color: isLiked ? "#E91E63" : currentTheme.colors.textSecondary }]}>{item.likes?.length || 0}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', marginLeft: 15 }} onPress={() => openCommentModal(item)}>
                            <Ionicons name="chatbubble-outline" size={20} color={currentTheme.colors.textSecondary} />
                            <Text style={[styles.engagementText, { color: currentTheme.colors.textSecondary }]}>{item.comments?.length || 0}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={{ flexDirection: 'row', alignItems: 'center', marginLeft: 15 }}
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
                            <Text style={[styles.engagementText, { color: currentTheme.colors.textSecondary }]}>DM</Text>
                        </TouchableOpacity>
                    </View>
                    <Text style={[styles.postDate, { color: currentTheme.colors.textSecondary }]}>
                        {new Date(item.createdAt).toLocaleDateString()}
                    </Text>
                </View>
            </View>
        );
    };

    if (loading) {
        return (
            <View style={[styles.container, { backgroundColor: currentTheme.colors.background, justifyContent: 'center' }]}>
                <ActivityIndicator size="large" color="#4CAF50" />
            </View>
        );
    }

    return (
        <View style={[styles.container, { backgroundColor: currentTheme.colors.background }]}>
            <StatusBar style={isDarkMode ? "light" : "dark"} />
            <ScreenHeader
                title={profileData?.username || "Profile"}
                showBackButton={!isOwnProfile} // Only show back button if looking at someone else's profile
                onBackPress={() => navigation.goBack()}
                rightElement={
                    isOwnProfile ? (
                        <TouchableOpacity onPress={() => navigation.navigate('Settings')}>
                            <Ionicons name="settings-outline" size={24} color={currentTheme.colors.text} />
                        </TouchableOpacity>
                    ) : null
                }
            />

            <ScrollView />

            <FlatList
                data={posts}
                renderItem={renderPostItem}
                keyExtractor={item => item._id}
                contentContainerStyle={styles.postsList}
                ListHeaderComponent={
                    <View style={styles.headerSection}>
                        <View style={styles.profileInfoRow}>
                            <View style={styles.avatarContainer}>
                                {profileData?.avatar ? (
                                    <Image source={{ uri: profileData.avatar }} style={styles.avatarLarge} />
                                ) : (
                                    <View style={styles.avatarLargePlaceholder}>
                                        <Text style={styles.avatarTextLarge}>{profileData?.username?.charAt(0).toUpperCase()}</Text>
                                    </View>
                                )}
                            </View>

                            <View style={styles.statsRow}>
                                <View style={styles.statItem}>
                                    <Text style={[styles.statNumber, { color: currentTheme.colors.text }]}>{profileData?.postCount || 0}</Text>
                                    <Text style={[styles.statLabel, { color: currentTheme.colors.textSecondary }]}>Posts</Text>
                                </View>
                                <TouchableOpacity style={styles.statItem} onPress={fetchFollowers}>
                                    <Text style={[styles.statNumber, { color: currentTheme.colors.text }]}>{profileData?.followerCount || 0}</Text>
                                    <Text style={[styles.statLabel, { color: currentTheme.colors.textSecondary }]}>Followers</Text>
                                </TouchableOpacity>
                            </View>
                        </View>

                        <View style={styles.bioSection}>
                            <Text style={[styles.usernameBio, { color: currentTheme.colors.text }]}>{profileData?.username}</Text>
                            <View style={styles.experienceBadge}>
                                <Ionicons name="ribbon" size={14} color="#4CAF50" />
                                <Text style={styles.experienceText}>{profileData?.experience || '5+ Years Experience'}</Text>
                            </View>
                            <Text style={[styles.emailBio, { color: currentTheme.colors.textSecondary }]}>{profileData?.email}</Text>
                        </View>

                        {!isOwnProfile && (
                            <TouchableOpacity
                                style={[
                                    styles.followButton,
                                    {
                                        backgroundColor: profileData?.isFollowing ? currentTheme.colors.card : '#4CAF50',
                                        borderColor: profileData?.isFollowing ? currentTheme.colors.border : '#4CAF50',
                                        borderWidth: 1
                                    }
                                ]}
                                onPress={handleFollowToggle}
                                disabled={followLoading}
                            >
                                {followLoading ? (
                                    <ActivityIndicator size="small" color={profileData?.isFollowing ? '#4CAF50' : '#FFF'} />
                                ) : (
                                    <Text style={[styles.followButtonText, { color: profileData?.isFollowing ? currentTheme.colors.text : '#FFF' }]}>
                                        {profileData?.isFollowing ? 'Following' : 'Follow'}
                                    </Text>
                                )}
                            </TouchableOpacity>
                        )}

                        <View style={[styles.sectionDivider, { backgroundColor: currentTheme.colors.border }]} />
                        <Text style={[styles.recentPostsTitle, { color: currentTheme.colors.textSecondary }]}>Recent Posts</Text>
                    </View>
                }
                ListEmptyComponent={
                    <View style={styles.emptyState}>
                        <Ionicons name="images-outline" size={64} color={currentTheme.colors.textSecondary} />
                        <Text style={{ color: currentTheme.colors.textSecondary, marginTop: 10 }}>No posts yet.</Text>
                    </View>
                }
            />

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
            {/* Followers Modal */}
            <Modal
                animationType="slide"
                transparent={true}
                visible={followersModalVisible}
                onRequestClose={() => setFollowersModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalContent, { backgroundColor: currentTheme.colors.card, height: '80%' }]}>
                        <View style={styles.modalHeader}>
                            <Text style={[styles.modalTitle, { color: currentTheme.colors.text }]}>Followers</Text>
                            <TouchableOpacity onPress={() => setFollowersModalVisible(false)}>
                                <Ionicons name="close" size={24} color={currentTheme.colors.text} />
                            </TouchableOpacity>
                        </View>

                        {followersLoading ? (
                            <ActivityIndicator size="large" color="#4CAF50" style={{ marginTop: 50 }} />
                        ) : (
                            <FlatList
                                data={followers}
                                keyExtractor={(item) => item._id}
                                renderItem={({ item }) => (
                                    <TouchableOpacity
                                        style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 15, padding: 10, backgroundColor: currentTheme.colors.background, borderRadius: 10 }}
                                        onPress={() => {
                                            setFollowersModalVisible(false);
                                            // Only navigate if it's a different user
                                            if (item._id !== userId) {
                                                navigation.push('UserProfile', { userId: item._id });
                                            }
                                        }}
                                    >
                                        {item.avatar ? (
                                            <Image source={{ uri: item.avatar }} style={{ width: 40, height: 40, borderRadius: 20, marginRight: 15 }} />
                                        ) : (
                                            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: '#4CAF50', justifyContent: 'center', alignItems: 'center', marginRight: 15 }}>
                                                <Text style={{ color: '#FFF', fontWeight: 'bold', fontSize: 16 }}>{item.username?.charAt(0).toUpperCase()}</Text>
                                            </View>
                                        )}
                                        <View style={{ flex: 1 }}>
                                            <Text style={{ fontWeight: 'bold', color: currentTheme.colors.text, fontSize: 16 }}>
                                                {item.username}
                                            </Text>
                                            <Text style={{ color: currentTheme.colors.textSecondary, fontSize: 12 }}>
                                                {item.experience || 'Professional Farmer'}
                                            </Text>
                                        </View>
                                        <Ionicons name="chevron-forward" size={20} color={currentTheme.colors.textSecondary} />
                                    </TouchableOpacity>
                                )}
                                ListEmptyComponent={
                                    <Text style={{ textAlign: 'center', color: currentTheme.colors.textSecondary, marginTop: 20 }}>
                                        No followers yet.
                                    </Text>
                                }
                            />
                        )}
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    headerSection: { padding: 20 },
    profileInfoRow: { flexDirection: 'row', alignItems: 'center' },
    avatarContainer: { marginRight: 30 },
    avatarLarge: {
        width: 100,
        height: 100,
        borderRadius: 50,
    },
    avatarLargePlaceholder: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: '#4CAF50',
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarTextLarge: { color: '#FFF', fontSize: 40, fontWeight: 'bold' },
    statsRow: { flex: 1, flexDirection: 'row', justifyContent: 'space-around' },
    statItem: { alignItems: 'center' },
    statNumber: { fontSize: 20, fontWeight: 'bold' },
    statLabel: { fontSize: 13 },
    bioSection: { marginTop: 15 },
    usernameBio: { fontSize: 18, fontWeight: 'bold' },
    experienceBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#E8F5E9',
        alignSelf: 'flex-start',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
        marginTop: 5,
    },
    experienceText: { color: '#2E7D32', fontSize: 13, fontWeight: 'bold', marginLeft: 4 },
    emailBio: { fontSize: 14, marginTop: 5 },
    followButton: {
        marginTop: 20,
        paddingVertical: 12,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    followButtonText: { fontWeight: 'bold', fontSize: 16 },
    sectionDivider: { height: 1, marginTop: 25, marginBottom: 15 },
    recentPostsTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 10 },
    postsList: { paddingBottom: 80 }, // Added more bottom padding to avoid tab bar cutoff
    postCard: {
        marginHorizontal: 15,
        marginBottom: 20, // Increased gap under posts
        padding: 15,
        borderRadius: 15,
        borderWidth: 1,
    },
    postHeaderContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    postHeader: { flexDirection: 'row', alignItems: 'center', flex: 1 },
    postAvatar: { width: 40, height: 40, borderRadius: 20, marginRight: 12 },
    postUsername: { fontSize: 15, fontWeight: 'bold' },
    postExperience: { fontSize: 12 },
    postContent: { fontSize: 15, lineHeight: 22, marginBottom: 12 },
    postImage: { width: '100%', height: 250, borderRadius: 12, marginBottom: 12 },
    postFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    engagementRow: { flexDirection: 'row', alignItems: 'center' },
    engagementText: { fontSize: 14, marginLeft: 5 },
    postDate: { fontSize: 12 },
    emptyState: { alignItems: 'center', marginTop: 50, padding: 40 },
    optionsRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    optionBtn: {
        padding: 5,
        marginLeft: 10,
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
