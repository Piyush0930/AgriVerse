import React, { useContext } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeContext } from '../context/ThemeContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function ScreenHeader({ title, showBackButton, onBackPress, rightElement, leftElement, titleStyle }) {
    const { theme } = useContext(ThemeContext);
    const insets = useSafeAreaInsets();
    const currentTheme = theme;

    return (
        <View style={[
            styles.headerContainer,
            {
                backgroundColor: currentTheme.colors.background,
                borderBottomColor: currentTheme.colors.border,
                paddingTop: insets.top + 10,
            }
        ]}>
            <View style={styles.headerContent}>
                <View style={styles.leftContainer}>
                    {showBackButton && (
                        <TouchableOpacity onPress={onBackPress} style={styles.backButton}>
                            <Ionicons name="arrow-back" size={24} color={currentTheme.colors.primary} />
                        </TouchableOpacity>
                    )}
                    {leftElement}
                </View>

                <View style={styles.titleContainer}>
                    {title && (
                        <Text style={[
                            styles.title,
                            { color: currentTheme.colors.text },
                            titleStyle
                        ]}>
                            {title}
                        </Text>
                    )}
                </View>

                <View style={styles.rightContainer}>
                    {rightElement}
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    headerContainer: {
        width: '100%',
        borderBottomWidth: 1,
        paddingBottom: 15,
        paddingHorizontal: 20,
        elevation: 2, // Slight shadow for depth
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
    },
    headerContent: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        height: 40, // Fixed height for content area
    },
    leftContainer: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-start',
    },
    titleContainer: {
        flex: 2,
        alignItems: 'center',
        justifyContent: 'center',
    },
    rightContainer: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
    },
    backButton: {
        paddingRight: 10,
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
        textAlign: 'center',
    },
});
