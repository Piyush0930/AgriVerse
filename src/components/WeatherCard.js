import React, { useContext, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeContext } from '../context/ThemeContext';
import * as Location from 'expo-location';
import axios from 'axios';
import { useNavigation } from '@react-navigation/native';

export default function WeatherCard() {
    const { theme } = useContext(ThemeContext);
    const currentTheme = theme;
    const navigation = useNavigation();

    const [loading, setLoading] = useState(true);
    const [weatherData, setWeatherData] = useState({
        temp: '--',
        condition: 'Loading...',
        humidity: '--',
        wind: '--',
        location: 'Locating...'
    });

    useEffect(() => {
        fetchWeather();
    }, []);

    const fetchWeather = async () => {
        try {
            // 1. Get Location Permissions
            let { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                setWeatherData(prev => ({ ...prev, location: 'Permission Denied' }));
                setLoading(false);
                return;
            }

            // 2. Check if Location Services are enabled
            const isLocationEnabled = await Location.hasServicesEnabledAsync();
            if (!isLocationEnabled) {
                setWeatherData(prev => ({ ...prev, location: 'Location Off' }));
                setLoading(false);
                return; // Or prompt user to enable
            }

            // 3. Get Current Position with Fallback
            let location;
            try {
                // Try to get current position with balanced accuracy (faster, works better indoors)
                location = await Location.getCurrentPositionAsync({
                    accuracy: Location.Accuracy.Balanced,
                    timeout: 5000
                });
            } catch (error) {
                console.warn("Error getting current position, trying last known...", error);
                // Fallback to last known position
                location = await Location.getLastKnownPositionAsync({});
            }

            if (!location) {
                setWeatherData(prev => ({ ...prev, location: 'Location Unavailable' }));
                setLoading(false);
                return;
            }

            const { latitude, longitude } = location.coords;

            // 4. Reverse Geocode for City Name
            let address = await Location.reverseGeocodeAsync({ latitude, longitude });
            let city = "Unknown";
            if (address.length > 0) {
                city = address[0].city || address[0].subregion || "Unknown Location";
            }

            // 3. Fetch Weather from Open-Meteo (Free, No Key)
            const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&daily=weather_code,temperature_2m_max&timezone=auto`;

            const response = await axios.get(weatherUrl);
            const current = response.data.current;
            const currentUnits = response.data.current_units;

            // Map WMO codes to text/icons
            const weatherCode = current.weather_code;
            const { condition, icon } = getWeatherInfo(weatherCode);

            setWeatherData({
                temp: Math.round(current.temperature_2m),
                condition: condition,
                humidity: current.relative_humidity_2m,
                wind: `${current.wind_speed_10m} ${currentUnits.wind_speed_10m}`,
                location: city,
                icon: icon
            });

        } catch (error) {
            console.error("Weather Fetch Error:", error);
            setWeatherData(prev => ({ ...prev, location: 'Error fetching data' }));
        } finally {
            setLoading(false);
        }
    };

    const getWeatherInfo = (code) => {
        // Simple WMO Code Mapping
        if (code === 0) return { condition: 'Sunny', icon: 'sunny' };
        if (code >= 1 && code <= 3) return { condition: 'Partly Cloudy', icon: 'partly-sunny' };
        if (code >= 45 && code <= 48) return { condition: 'Foggy', icon: 'cloudy' };
        if (code >= 51 && code <= 67) return { condition: 'Rainy', icon: 'rainy' };
        if (code >= 71 && code <= 77) return { condition: 'Snowy', icon: 'snow' };
        if (code >= 95) return { condition: 'Thunderstorm', icon: 'thunderstorm' };
        return { condition: 'Cloudy', icon: 'cloudy' };
    };

    const advisories = [
        { type: 'spray', icon: 'water', color: '#2196F3', text: 'Spray Recommended: Low wind', bg: '#E3F2FD' },
        { type: 'irrigation', icon: 'rainy', color: '#4CAF50', text: 'Irrigation: Skip today', bg: '#E8F5E9' },
        { type: 'heat', icon: 'thermometer', color: '#FF9800', text: 'Heat Alert: Protect seedlings', bg: '#FFF3E0' },
    ];

    return (
        <View style={[styles.container, { backgroundColor: currentTheme.colors.card, borderColor: currentTheme.colors.border }]}>
            <View style={styles.header}>
                <View style={styles.infoContainer}>
                    <Text style={[styles.location, { color: currentTheme.colors.textSecondary }]} numberOfLines={1}>
                        <Ionicons name="location-sharp" size={14} color={currentTheme.colors.primary} /> {weatherData.location}
                    </Text>
                    {loading ? (
                        <ActivityIndicator size="small" color={currentTheme.colors.primary} style={{ marginTop: 5, alignSelf: 'flex-start' }} />
                    ) : (
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                            <Ionicons name={weatherData.icon || "partly-sunny"} size={24} color="#FFD700" style={{ marginRight: 8 }} />
                            <Text style={[styles.temp, { color: currentTheme.colors.text }]}>{weatherData.temp}°C</Text>
                            <Text style={[styles.condition, { color: currentTheme.colors.textSecondary, marginLeft: 8 }]}>{weatherData.condition}</Text>
                        </View>
                    )}
                </View>
                <TouchableOpacity style={[styles.viewDetailBtn, { backgroundColor: currentTheme.colors.background, borderColor: currentTheme.colors.border }]} onPress={() => navigation.navigate('WeatherDetail')}>
                    <Text style={[styles.viewDetailText, { color: currentTheme.colors.primary }]}>Details</Text>
                    <Ionicons name="chevron-forward" size={12} color={currentTheme.colors.primary} style={{ marginTop: 1 }} />
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginHorizontal: 20,
        marginBottom: 10,
        borderRadius: 15,
        padding: 15,
        borderWidth: 1,
        elevation: 2,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    infoContainer: {
        flex: 1,
        justifyContent: 'center',
        paddingRight: 10,
    },
    location: {
        fontSize: 13,
        fontWeight: '500',
    },
    temp: {
        fontSize: 22,
        fontWeight: 'bold',
    },
    condition: {
        fontSize: 13,
    },
    viewDetailBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 20,
        borderWidth: 1,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1,
        flexShrink: 0,
    },
    viewDetailText: {
        fontSize: 12,
        fontWeight: 'bold',
        marginRight: 4,
    }
});
