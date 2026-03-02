import React, { createContext, useState, useEffect } from 'react';
import * as SecureStore from 'expo-secure-store';
import { StatusBar } from 'expo-status-bar';

export const ThemeContext = createContext();

export const lightTheme = {
    dark: false,
    colors: {
        background: '#FFFFFF',
        text: '#333333',
        textSecondary: '#666666',
        card: '#F5F5F5',
        cardBorder: '#EEEEEE',
        primary: '#4CAF50',
        secondary: '#E8F5E9',
        border: '#dddddd',
        tabBar: '#FFFFFF',
        tabIconDefault: '#8E8E93',
        tabIconSelected: '#4CAF50',
        headerBackground: '#FFFFFF',
        headerText: '#333333',
        inputBackground: '#F9F9F9',
        placeholder: '#999999',
    }
};

export const darkTheme = {
    dark: true,
    colors: {
        background: '#121212',
        text: '#FFFFFF',
        textSecondary: '#AAAAAA',
        card: '#1E1E1E',
        cardBorder: '#333333',
        primary: '#4CAF50', // Keep primary green consistent or slightly adjust if needed
        secondary: '#2E3D32',
        border: '#333333',
        tabBar: '#1E1E1E',
        tabIconDefault: '#8E8E93',
        tabIconSelected: '#81C784',
        headerBackground: '#1E1E1E',
        headerText: '#FFFFFF',
        inputBackground: '#2C2C2C',
        placeholder: '#777777',
    }
};

export const ThemeProvider = ({ children }) => {
    const [isDarkMode, setIsDarkMode] = useState(false);
    const theme = isDarkMode ? darkTheme : lightTheme;

    useEffect(() => {
        // Load saved theme
        SecureStore.getItemAsync('userTheme').then(savedTheme => {
            if (savedTheme === 'dark') {
                setIsDarkMode(true);
            }
        });
    }, []);

    const toggleTheme = async () => {
        const newMode = !isDarkMode;
        setIsDarkMode(newMode);
        await SecureStore.setItemAsync('userTheme', newMode ? 'dark' : 'light');
    };

    return (
        <ThemeContext.Provider value={{ isDarkMode, toggleTheme, theme }}>
            {/* 
              We can control StatusBar here specifically for the main app flow if needed, 
              but since we have mixed screens (some always light, some dynamic),
              individual screens might override this. 
              For now, let's let individual screens handle StatusBar or wrap the content.
            */}
            {children}
        </ThemeContext.Provider>
    );
};
