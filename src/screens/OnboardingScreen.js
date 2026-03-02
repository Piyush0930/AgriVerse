import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, FlatList, Dimensions, TouchableOpacity, Image, Animated, Easing } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

const { width, height } = Dimensions.get('window');

const slides = [
    {
        id: '1',
        title: 'INSTANT DISEASE',
        highlight: ' DETECTION',
        subtitle: 'Take a photo of your plant and get instant diagnosis.',
        image: require('../../assets/img4.jpeg'),
    },
    {
        id: '2',
        title: 'HELPFUL GROWING',
        highlight: ' TIPS',
        subtitle: 'Get personalized advice to help your plants grow healthy.',
        image: require('../../assets/img1.jpeg'),
    },
    {
        id: '3',
        title: 'GET PRODUCT',
        highlight: ' DEALS',
        subtitle: 'Find the best fertilizers and medicines at great prices.',
        image: require('../../assets/img2.jpeg'),
    },
    {
        id: '4',
        title: 'AGRICULTURE MEETS',
        highlight: ' INNOVATION',
        subtitle: 'Smart Farming from the Ground Up',
        image: require('../../assets/img3.jpeg'),
    }
];

export default function OnboardingScreen({ navigation }) {
    const [currentIndex, setCurrentIndex] = useState(0);
    const flatListRef = useRef(null);
    const buttonScale = useRef(new Animated.Value(1)).current;

    const onViewableItemsChanged = useRef(({ viewableItems }) => {
        if (viewableItems.length > 0) {
            setCurrentIndex(viewableItems[0].index);
        }
    }).current;

    const viewConfig = useRef({ viewAreaCoveragePercentThreshold: 50 }).current;

    const animateButton = (callback) => {
        Animated.sequence([
            Animated.timing(buttonScale, {
                toValue: 0.9,
                duration: 100,
                easing: Easing.linear,
                useNativeDriver: true,
            }),
            Animated.timing(buttonScale, {
                toValue: 1,
                duration: 100,
                easing: Easing.linear,
                useNativeDriver: true,
            })
        ]).start(() => {
            if (callback) callback();
        });
    };

    const scrollToNext = () => {
        if (currentIndex < slides.length - 1) {
            flatListRef.current.scrollToIndex({ index: currentIndex + 1 });
        } else {
            // Animate and then navigate
            animateButton(() => {
                navigation.replace('GetStarted');
            });
        }
    };

    const renderItem = ({ item }) => {
        return (
            <View style={styles.slide}>
                <View style={styles.imageWrapper}>
                    <Image
                        source={item.image}
                        style={styles.image}
                        resizeMode="contain"
                    />
                </View>
                <View style={styles.textWrapper}>
                    <Text style={styles.title}>
                        {item.title}
                        <Text style={styles.highlight}>{item.highlight}</Text>
                    </Text>
                    <Text style={styles.subtitle}>{item.subtitle}</Text>
                </View>
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            <FlatList
                data={slides}
                renderItem={renderItem}
                horizontal
                pagingEnabled
                bounces={false}
                keyExtractor={(item) => item.id}
                onScroll={null}
                onViewableItemsChanged={onViewableItemsChanged}
                viewabilityConfig={viewConfig}
                scrollEventThrottle={32}
                ref={flatListRef}
                showsHorizontalScrollIndicator={false}
            />

            <View style={styles.footer}>
                <View style={styles.paginator}>
                    {slides.map((_, index) => {
                        const width = 10;
                        const backgroundColor = index === currentIndex ? '#4CAF50' : '#E0E0E0';
                        return (
                            <View
                                key={index.toString()}
                                style={[styles.dot, { width, backgroundColor }]}
                            />
                        );
                    })}
                </View>

                <TouchableOpacity onPress={scrollToNext} activeOpacity={0.8}>
                    <Animated.View style={[styles.nextButton, { transform: [{ scale: buttonScale }] }]}>
                        {currentIndex === slides.length - 1 ? (
                            <Text style={styles.nextText}>Go</Text>
                        ) : (
                            <Ionicons name="arrow-forward" size={24} color="#fff" />
                        )}
                    </Animated.View>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    slide: {
        width: width,
        height: height * 0.75, // Use full available space
        justifyContent: 'center', // Center content vertically
        alignItems: 'center',
        padding: 20,
    },
    imageWrapper: {
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 10, // Reduced gap (was margin on textWrapper)
    },
    image: {
        width: width * 0.85,
        height: width * 0.85,
    },
    textWrapper: {
        alignItems: 'center',
        justifyContent: 'flex-start',
        // Removed large marginTop
    },
    title: {
        fontSize: 22,
        fontWeight: 'bold',
        color: '#333333', // Dark Grey for main text
        textAlign: 'center',
        textTransform: 'uppercase',
        marginBottom: 10,
    },
    highlight: {
        color: '#4CAF50', // Professional Green
        fontWeight: 'bold',
    },
    subtitle: {
        fontSize: 16,
        color: '#666666',
        textAlign: 'center',
        maxWidth: '80%',
        lineHeight: 22,
        fontWeight: '500',
    },
    footer: {
        height: height * 0.25,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 30,
        paddingBottom: 20,
    },
    paginator: {
        flexDirection: 'row',
        height: 64,
        alignItems: 'center',
    },
    dot: {
        height: 8,
        width: 8,
        borderRadius: 4,
        marginHorizontal: 4,
    },
    nextButton: {
        backgroundColor: '#4CAF50', // Green button
        height: 60,
        borderRadius: 30,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 20,
        minWidth: 60,
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
    },
    nextText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: 'bold',
        textAlign: 'center',
    },
});
