import React from 'react';
import { Text, TouchableOpacity, StyleSheet } from 'react-native';

export default function CustomButton({ label, onPress, color = '#8A2BE2' }) { // Violet color by default
    return (
        <TouchableOpacity
            onPress={onPress}
            style={[styles.button, { backgroundColor: color }]}>
            <Text style={styles.buttonText}>{label}</Text>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    button: {
        padding: 20,
        borderRadius: 10,
        marginBottom: 30,
        alignItems: 'center',
        justifyContent: 'center',
    },
    buttonText: {
        textAlign: 'center',
        fontWeight: '700',
        fontSize: 16,
        color: '#fff',
    },
});
