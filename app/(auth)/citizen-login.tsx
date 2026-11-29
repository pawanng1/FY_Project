import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, Alert, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../src/store/authStore';
import { Colors } from '../../src/constants/colors';

export default function CitizenLoginScreen() {
    const router = useRouter();
    const { login, isLoading } = useAuthStore();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPw, setShowPw] = useState(false);

    const handleSubmit = async () => {
        if (!email || !password) {
            Alert.alert('Missing fields', 'Please enter your email and password.');
            return;
        }
        const ok = await login(email.trim(), password);
        if (!ok) {
            Alert.alert(
                'Login Failed',
                'Invalid email or password. If you just created your account, please try again in a moment.'
            );
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView keyboardShouldPersistTaps="handled">
                <Pressable onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color={Colors.mutedForeground} />
                </Pressable>

                <Text style={styles.title}>Welcome Back</Text>
                <Text style={styles.subtitle}>Sign in to your citizen account</Text>

                <View style={styles.form}>
                    <View style={styles.field}>
                        <Text style={styles.label}>Email Address</Text>
                        <TextInput
                            style={styles.input}
                            value={email}
                            onChangeText={setEmail}
                            placeholder="citizen@demo.com"
                            placeholderTextColor={Colors.mutedForeground}
                            keyboardType="email-address"
                            autoCapitalize="none"
                        />
                    </View>

                    <View style={styles.field}>
                        <Text style={styles.label}>Password</Text>
                        <View style={styles.passwordContainer}>
                            <TextInput
                                style={[styles.input, { flex: 1, borderWidth: 0, paddingRight: 44 }]}
                                value={password}
                                onChangeText={setPassword}
                                placeholder="Enter password"
                                placeholderTextColor={Colors.mutedForeground}
                                secureTextEntry={!showPw}
                            />
                            <Pressable onPress={() => setShowPw(!showPw)} style={styles.eyeIcon}>
                                <Ionicons name={showPw ? 'eye-off' : 'eye'} size={20} color={Colors.mutedForeground} />
                            </Pressable>
                        </View>
                    </View>

                    <Pressable
                        onPress={handleSubmit}
                        disabled={isLoading}
                        style={[styles.submitButton, isLoading && { opacity: 0.6 }]}
                    >
                        <Text style={styles.submitButtonText}>
                            {isLoading ? 'Signing In...' : 'Sign In'}
                        </Text>
                    </Pressable>

                    <Text style={styles.bottomText}>
                        Don't have an account?{' '}
                        <Text style={styles.link} onPress={() => router.push('/(auth)/citizen-signup')}>
                            Sign Up
                        </Text>
                    </Text>

                    <View style={styles.demoBox}>
                        <Text style={styles.demoText}>
                            <Text style={{ fontWeight: '700' }}>Demo: </Text>
                            citizen@demo.com / demo1234
                        </Text>
                    </View>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
        paddingHorizontal: 24,
        paddingTop: 8,
    },
    backButton: {
        marginBottom: 24,
        padding: 4,
        alignSelf: 'flex-start',
    },
    title: {
        fontSize: 24,
        fontWeight: '700',
        color: Colors.foreground,
        marginBottom: 4,
    },
    subtitle: {
        fontSize: 15,
        color: Colors.mutedForeground,
        marginBottom: 32,
    },
    form: {
        gap: 20,
    },
    field: {
        gap: 6,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.foreground,
    },
    input: {
        height: 48,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 10,
        paddingHorizontal: 16,
        backgroundColor: Colors.card,
        fontSize: 15,
        color: Colors.foreground,
    },
    passwordContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 10,
        backgroundColor: Colors.card,
    },
    eyeIcon: {
        position: 'absolute',
        right: 12,
        padding: 4,
    },
    submitButton: {
        height: 48,
        backgroundColor: Colors.primary,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
    },
    submitButtonText: {
        fontSize: 16,
        fontWeight: '700',
        color: Colors.white,
    },
    bottomText: {
        textAlign: 'center',
        fontSize: 14,
        color: Colors.mutedForeground,
    },
    link: {
        color: Colors.primary,
        fontWeight: '600',
        textDecorationLine: 'underline',
    },
    demoBox: {
        backgroundColor: Colors.muted,
        borderRadius: 10,
        padding: 12,
    },
    demoText: {
        fontSize: 13,
        color: Colors.mutedForeground,
    },
});
