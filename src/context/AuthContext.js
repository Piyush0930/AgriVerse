import React, { createContext, useState, useEffect } from 'react';
import * as SecureStore from 'expo-secure-store';
import axios from 'axios';
import { Alert } from 'react-native';
import { API_URL as BASE_URL } from '../config';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [userToken, setUserToken] = useState(null);
    const [userInfo, setUserInfo] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [splashLoading, setSplashLoading] = useState(false);


    const register = (username, email, password, experience) => {
        setIsLoading(true);
        console.log(`Attempting to register at ${BASE_URL}/auth/signup`);
        console.log('Data:', { username, email, password, experience });

        axios.post(`${BASE_URL}/auth/signup`, {
            username,
            email,
            password,
            experience,
        }, { timeout: 10000 })
            .then(res => {
                console.log('Registration Success, auto-logging in...');
                login(email, password);
            })
            .catch(e => {
                console.error(`Register error:`, e.message);
                let errorMessage = 'Something went wrong';
                if (e.code === 'ECONNABORTED') {
                    errorMessage = 'Request timed out. The server might be down or unreachable.';
                } else if (e.response) {
                    console.error('Response data:', e.response.data);
                    errorMessage = e.response.data.message || errorMessage;
                } else if (e.request) {
                    errorMessage = 'Network Error: Could not connect to server. Check your internet connection and IP address (Current: ' + BASE_URL + ').';
                }
                Alert.alert('Registration Failed', errorMessage);
                setIsLoading(false);
            });
    };

    const login = (email, password) => {
        setIsLoading(true);
        console.log(`Attempting to login at ${BASE_URL}/auth/login`);

        axios.post(`${BASE_URL}/auth/login`, {
            email,
            password,
        }, { timeout: 10000 })
            .then(res => {
                let userInfo = res.data.user;
                let token = res.data.token;

                console.log('Login Success:', userInfo);

                setUserInfo(userInfo);
                setUserToken(token);

                SecureStore.setItemAsync('userInfo', JSON.stringify(userInfo));
                SecureStore.setItemAsync('userToken', token);

                setIsLoading(false);
            })
            .catch(e => {
                console.error(`Login error:`, e.message);
                let errorMessage = 'Something went wrong';
                if (e.code === 'ECONNABORTED') {
                    errorMessage = 'Request timed out. Check your server and network.';
                } else if (e.response) {
                    console.error('Response data:', e.response.data);
                    errorMessage = e.response.data.message || errorMessage;
                } else if (e.request) {
                    errorMessage = 'Network Error: Could not connect to server. Check your IP (' + BASE_URL + ').';
                }
                Alert.alert('Login Failed', errorMessage);
                setIsLoading(false);
            });
    };

    const logout = () => {
        setIsLoading(true);
        setUserToken(null);
        SecureStore.deleteItemAsync('userInfo');
        SecureStore.deleteItemAsync('userToken');
        setIsLoading(false);
    };

    const updateProfile = async (updateData) => {
        try {
            setIsLoading(true);
            const response = await axios.post(`${BASE_URL}/users/profile`, updateData, {
                headers: { Authorization: `Bearer ${userToken}` }
            });

            if (response.data.success) {
                const newUserInfo = response.data.data;
                setUserInfo(newUserInfo);
                await SecureStore.setItemAsync('userInfo', JSON.stringify(newUserInfo));
                return { success: true };
            }
            return { success: false, message: response.data.message };
        } catch (e) {
            console.error('Update profile error:', e);
            return { success: false, message: e.response?.data?.message || 'Update failed' };
        } finally {
            setIsLoading(false);
        }
    };

    const isLoggedIn = async () => {
        try {
            setSplashLoading(true);
            let userInfo = await SecureStore.getItemAsync('userInfo');
            let userToken = await SecureStore.getItemAsync('userToken');

            if (userInfo) {
                setUserInfo(JSON.parse(userInfo));
                setUserToken(userToken);
            }

            setSplashLoading(false);
        } catch (e) {
            setSplashLoading(false);
            console.log(`isLogged in error ${e}`);
        }
    };

    useEffect(() => {
        isLoggedIn();
    }, []);

    return (
        <AuthContext.Provider
            value={{
                isLoading,
                userInfo,
                userToken,
                register,
                login,
                logout,
                updateProfile,
                splashLoading,
                BASE_URL,
            }}>
            {children}
        </AuthContext.Provider>
    );
};
