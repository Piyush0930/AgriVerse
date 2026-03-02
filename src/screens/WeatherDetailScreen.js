import React, { useContext, useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Dimensions, Image } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { ThemeContext } from '../context/ThemeContext';
import * as Location from 'expo-location';
import axios from 'axios';
import ScreenHeader from '../components/ScreenHeader';
import { LineChart } from 'react-native-chart-kit';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

export default function WeatherDetailScreen({ navigation }) {
    const { theme } = useContext(ThemeContext);
    const currentTheme = theme;
    const [loading, setLoading] = useState(true);
    const [forecastData, setForecastData] = useState(null);
    const [locationName, setLocationName] = useState('Locating...');
    const [hourlyData, setHourlyData] = useState([]);

    useEffect(() => {
        fetchDetailedWeather();
    }, []);

    const fetchDetailedWeather = async () => {
        try {
            let { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                setLocationName('Permission Denied');
                setLoading(false);
                return;
            }

            let location = await Location.getCurrentPositionAsync({});
            const { latitude, longitude } = location.coords;

            // Reverse Geocode
            let address = await Location.reverseGeocodeAsync({ latitude, longitude });
            if (address.length > 0) {
                setLocationName(address[0].city || address[0].subregion || "Unknown Location");
            }

            // Fetch Data: Current, Daily, HOURLY
            const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,showers,snowfall,weather_code,cloud_cover,pressure_msl,surface_pressure,wind_speed_10m,wind_direction_10m,wind_gusts_10m&hourly=temperature_2m,relative_humidity_2m,dew_point_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,pressure_msl,surface_pressure,cloud_cover,visibility,wind_speed_10m,wind_direction_10m,wind_gusts_10m,uv_index,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,sunrise,sunset,uv_index_max,precipitation_sum,rain_sum,showers_sum,snowfall_sum,precipitation_hours,precipitation_probability_max,wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant,shortwave_radiation_sum,et0_fao_evapotranspiration&timezone=auto`;

            const response = await axios.get(url);
            setForecastData(response.data);

            // Process Hourly Data (Next 24 Hours)
            const currentHour = new Date().getHours();
            const next24Hours = response.data.hourly.time.slice(currentHour, currentHour + 24).map((time, index) => ({
                time: time,
                temp: response.data.hourly.temperature_2m[currentHour + index],
                icon: getWeatherIcon(response.data.hourly.weather_code[currentHour + index]),
                pop: response.data.hourly.precipitation_probability[currentHour + index] // Probability of Precipitation
            }));
            setHourlyData(next24Hours);

            setLoading(false);

        } catch (error) {
            console.error(error);
            setLoading(false);
        }
    };

    const getWeatherIcon = (code) => {
        if (code === 0) return 'sunny';
        if (code >= 1 && code <= 3) return 'partly-sunny';
        if (code >= 45 && code <= 48) return 'cloudy';
        if (code >= 51 && code <= 67) return 'rainy';
        if (code >= 71 && code <= 77) return 'snow';
        if (code >= 95) return 'thunderstorm';
        return 'cloudy';
    };

    const getAdvisories = (data) => {
        const advisories = [];
        const current = data.current;
        const today = data.daily;

        // Spray Advisory
        if (today.wind_speed_10m_max[0] > 15 || today.precipitation_sum[0] > 5) {
            advisories.push({ type: 'Bad', title: 'Avoid Spraying', desc: 'High wind or rain.', icon: 'close-circle', color: '#FF5252' });
        } else {
            advisories.push({ type: 'Good', title: 'Good to Spray', desc: 'Calm conditions.', icon: 'checkmark-circle', color: '#4CAF50' });
        }

        // Irrigation
        if (today.precipitation_sum[0] > 2) {
            advisories.push({ type: 'Skip', title: 'Skip Irrigation', desc: 'Rain expected.', icon: 'water', color: '#2196F3' });
        } else if (current.temperature_2m > 30) {
            advisories.push({ type: 'Need', title: 'Irrigation Needed', desc: 'High heat.', icon: 'water-outline', color: '#FF9800' });
        }

        return advisories;
    };

    if (loading || !forecastData) {
        return (
            <View style={[styles.container, { backgroundColor: currentTheme.colors.background, justifyContent: 'center', alignItems: 'center' }]}>
                <ActivityIndicator size="large" color={currentTheme.colors.primary} />
                <Text style={{ marginTop: 10, color: currentTheme.colors.textSecondary }}>Fetching Weather Data...</Text>
            </View>
        );
    }

    const current = forecastData.current;
    const daily = forecastData.daily;
    const advisories = getAdvisories(forecastData);

    // Chart Data (Next 7 days)
    const labels = daily.time.map(date => {
        const d = new Date(date);
        return `${d.getDate()}/${d.getMonth() + 1}`;
    });
    const tempsMax = daily.temperature_2m_max;
    const tempsMin = daily.temperature_2m_min;

    return (
        <View style={[styles.container, { backgroundColor: currentTheme.colors.background }]}>
            <ScreenHeader
                title="Weather Details"
                showBackButton={true}
                onBackPress={() => navigation.goBack()}
            />

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

                {/* 1. Main Weather Card */}
                <LinearGradient
                    colors={[currentTheme.colors.primary, '#1B5E20']} // Deep Green Gradient
                    style={styles.mainCard}
                >
                    <View style={styles.mainHeader}>
                        <View>
                            <Text style={styles.locationText}><Ionicons name="location" size={18} /> {locationName}</Text>
                            <Text style={styles.dateText}>{new Date().toDateString()}</Text>
                        </View>
                        <Ionicons name={getWeatherIcon(current.weather_code)} size={60} color="#FFD700" />
                    </View>

                    <View style={styles.tempContainer}>
                        <Text style={styles.mainTemp}>{Math.round(current.temperature_2m)}°</Text>
                        <View style={styles.minMaxContainer}>
                            <Text style={styles.minMaxText}>H: {Math.round(daily.temperature_2m_max[0])}°</Text>
                            <Text style={styles.minMaxText}>L: {Math.round(daily.temperature_2m_min[0])}°</Text>
                        </View>
                    </View>

                    <View style={styles.statsRow}>
                        <View style={styles.statItem}>
                            <Ionicons name="water-outline" size={20} color="#FFF" />
                            <Text style={styles.statText}>{current.relative_humidity_2m}%</Text>
                            <Text style={styles.statLabel}>Humidity</Text>
                        </View>
                        <View style={styles.statItem}>
                            <Ionicons name="speedometer-outline" size={20} color="#FFF" />
                            <Text style={styles.statText}>{current.wind_speed_10m} km/h</Text>
                            <Text style={styles.statLabel}>Wind</Text>
                        </View>
                        <View style={styles.statItem}>
                            <Ionicons name="sunny-outline" size={20} color="#FFF" />
                            <Text style={styles.statText}>{daily.uv_index_max[0]}</Text>
                            <Text style={styles.statLabel}>UV Index</Text>
                        </View>
                    </View>
                </LinearGradient>

                {/* 2. Hourly Forecast (Horizontal Scroll) */}
                <Text style={[styles.sectionTitle, { color: currentTheme.colors.text }]}>Hourly Forecast</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hourlyScroll}>
                    {hourlyData.map((hour, index) => (
                        <View key={index} style={[styles.hourlyItem, { backgroundColor: currentTheme.colors.card }]}>
                            <Text style={[styles.hourlyTime, { color: currentTheme.colors.textSecondary }]}>
                                {new Date(hour.time).getHours()}:00
                            </Text>
                            <Ionicons name={hour.icon} size={24} color={currentTheme.colors.text} style={{ marginVertical: 8 }} />
                            <Text style={[styles.hourlyTemp, { color: currentTheme.colors.text }]}>{Math.round(hour.temp)}°</Text>
                            <Text style={{ fontSize: 10, color: '#2196F3' }}>{hour.pop}% Rain</Text>
                        </View>
                    ))}
                </ScrollView>

                {/* 3. Farm Advisories Grid */}
                <Text style={[styles.sectionTitle, { color: currentTheme.colors.text }]}>Farm Advisories</Text>
                <View style={styles.advisoryGrid}>
                    {advisories.map((adv, index) => (
                        <View key={index} style={[styles.advisoryCard, { backgroundColor: currentTheme.colors.card }]}>
                            <View style={[styles.iconCircle, { backgroundColor: adv.color + '20' }]}>
                                <Ionicons name={adv.icon} size={24} color={adv.color} />
                            </View>
                            <View style={styles.advTextContainer}>
                                <Text style={[styles.advTitle, { color: currentTheme.colors.text }]}>{adv.title}</Text>
                                <Text style={[styles.advDesc, { color: currentTheme.colors.textSecondary }]}>{adv.desc}</Text>
                            </View>
                        </View>
                    ))}
                </View>

                {/* 4. 7-Day Trend Chart */}
                <Text style={[styles.sectionTitle, { color: currentTheme.colors.text }]}>7-Day Temperature Trend</Text>
                <View style={[styles.chartCard, { backgroundColor: currentTheme.colors.card }]}>
                    <LineChart
                        data={{
                            labels: labels,
                            datasets: [
                                { data: tempsMax, color: (opacity = 1) => `rgba(255, 87, 34, ${opacity})`, strokeWidth: 2 }, // Max Temp (Orange)
                                { data: tempsMin, color: (opacity = 1) => `rgba(3, 169, 244, ${opacity})`, strokeWidth: 2 }  // Min Temp (Blue)
                            ],
                            legend: ["Max Temp", "Min Temp"]
                        }}
                        width={width - 40}
                        height={220}
                        yAxisSuffix="°"
                        chartConfig={{
                            backgroundColor: currentTheme.colors.card,
                            backgroundGradientFrom: currentTheme.colors.card,
                            backgroundGradientTo: currentTheme.colors.card,
                            decimalPlaces: 0,
                            color: (opacity = 1) => currentTheme.colors.text,
                            labelColor: (opacity = 1) => currentTheme.colors.textSecondary,
                            propsForDots: { r: "4", strokeWidth: "1", stroke: "#ffa726" }
                        }}
                        bezier
                        style={{ borderRadius: 16 }}
                    />
                </View>

                {/* 5. Extra Details Grid (Sunrise, Sunset, Pressure, Visibility) */}
                <View style={styles.detailsGrid}>
                    <View style={[styles.detailBox, { backgroundColor: currentTheme.colors.card }]}>
                        <MaterialCommunityIcons name="weather-sunset-up" size={24} color="#FF9800" />
                        <Text style={[styles.detailLabel, { color: currentTheme.colors.textSecondary }]}>Sunrise</Text>
                        <Text style={[styles.detailValue, { color: currentTheme.colors.text }]}>{new Date(daily.sunrise[0]).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
                    </View>
                    <View style={[styles.detailBox, { backgroundColor: currentTheme.colors.card }]}>
                        <MaterialCommunityIcons name="weather-sunset-down" size={24} color="#5C6BC0" />
                        <Text style={[styles.detailLabel, { color: currentTheme.colors.textSecondary }]}>Sunset</Text>
                        <Text style={[styles.detailValue, { color: currentTheme.colors.text }]}>{new Date(daily.sunset[0]).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
                    </View>
                    <View style={[styles.detailBox, { backgroundColor: currentTheme.colors.card }]}>
                        <MaterialCommunityIcons name="gauge" size={24} color="#4CAF50" />
                        <Text style={[styles.detailLabel, { color: currentTheme.colors.textSecondary }]}>Pressure</Text>
                        <Text style={[styles.detailValue, { color: currentTheme.colors.text }]}>{Math.round(current.surface_pressure)} hPa</Text>
                    </View>
                    <View style={[styles.detailBox, { backgroundColor: currentTheme.colors.card }]}>
                        <MaterialCommunityIcons name="eye-outline" size={24} color="#00BCD4" />
                        <Text style={[styles.detailLabel, { color: currentTheme.colors.textSecondary }]}>Visibility</Text>
                        {/* Convert meters to km */}
                        <Text style={[styles.detailValue, { color: currentTheme.colors.text }]}>{(current.visibility / 1000).toFixed(1)} km</Text>
                    </View>
                </View>

            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    scrollContent: { paddingBottom: 40 },

    // Main Card
    mainCard: {
        margin: 20,
        borderRadius: 25,
        padding: 20,
        elevation: 5,
    },
    mainHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    locationText: {
        color: '#FFF',
        fontSize: 18,
        fontWeight: 'bold',
    },
    dateText: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: 14,
        marginTop: 5,
    },
    tempContainer: {
        alignItems: 'center',
        marginVertical: 10,
    },
    mainTemp: {
        fontSize: 64,
        fontWeight: 'bold',
        color: '#FFF',
    },
    minMaxContainer: {
        flexDirection: 'row',
        gap: 15,
    },
    minMaxText: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: '600',
    },
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 20,
        backgroundColor: 'rgba(255,255,255,0.2)',
        borderRadius: 15,
        padding: 15,
    },
    statItem: {
        alignItems: 'center',
    },
    statText: {
        color: '#FFF',
        fontWeight: 'bold',
        fontSize: 14,
        marginTop: 5,
    },
    statLabel: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: 12,
    },

    // Hourly
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginLeft: 20,
        marginBottom: 10,
        marginTop: 10,
    },
    hourlyScroll: {
        paddingLeft: 20,
        paddingRight: 10,
        marginBottom: 20,
    },
    hourlyItem: {
        borderRadius: 15,
        padding: 15,
        marginRight: 10,
        alignItems: 'center',
        minWidth: 70,
        elevation: 2,
    },
    hourlyTime: {
        fontSize: 12,
        fontWeight: '600',
    },
    hourlyTemp: {
        fontSize: 16,
        fontWeight: 'bold',
        marginVertical: 5,
    },

    // Advisories
    advisoryGrid: {
        paddingHorizontal: 20,
        marginBottom: 20,
    },
    advisoryCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 15,
        borderRadius: 15,
        marginBottom: 10,
        elevation: 2,
    },
    iconCircle: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15,
    },
    advTextContainer: {
        flex: 1,
    },
    advTitle: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    advDesc: {
        fontSize: 13,
    },

    // Chart
    chartCard: {
        marginHorizontal: 20,
        borderRadius: 16,
        padding: 10,
        alignItems: 'center',
        elevation: 2,
    },

    // Extra Details
    detailsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        marginTop: 20,
    },
    detailBox: {
        width: '48%', // 2 per row
        padding: 15,
        borderRadius: 15,
        marginBottom: 15,
        elevation: 2,
        alignItems: 'center',
    },
    detailLabel: {
        fontSize: 12,
        marginTop: 5,
    },
    detailValue: {
        fontSize: 16,
        fontWeight: 'bold',
        marginTop: 2,
    }
});
