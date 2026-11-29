import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function WelcomeScreen() {
    const router = useRouter();

    return (
        <LinearGradient colors={['#1B5E20', '#0D3B10']} style={styles.container}>
            <SafeAreaView style={styles.safe}>
                <View style={styles.center}>
                    <View style={styles.iconBox}>
                        <Ionicons name="business" size={40} color="#FFFFFF" />
                    </View>
                    <Text style={styles.title}>AreaVoice</Text>
                    <Text style={styles.tagline}>Your Area. Your Issue. Your Voice.</Text>
                </View>

                <View style={styles.bottom}>
                    <Pressable
                        onPress={() => router.push('/(auth)/role-select')}
                        style={styles.primaryButton}
                    >
                        <Text style={styles.primaryButtonText}>Get Started</Text>
                        <Ionicons name="arrow-forward" size={20} color="#1B5E20" />
                    </Pressable>
                    <Pressable onPress={() => router.push({ pathname: '/(auth)/role-select', params: { signin: 'true' } })}>
                        <Text style={styles.signInLink}>
                            Already have an account? <Text style={styles.underline}>Sign In</Text>
                        </Text>
                    </Pressable>
                </View>
            </SafeAreaView>
        </LinearGradient>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    safe: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 24,
    },
    center: {
        alignItems: 'center',
        flex: 1,
        justifyContent: 'center',
    },
    iconBox: {
        width: 80,
        height: 80,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 24,
    },
    title: {
        fontSize: 36,
        fontWeight: '800',
        color: '#FFFFFF',
        marginBottom: 8,
    },
    tagline: {
        fontSize: 16,
        color: 'rgba(255,255,255,0.7)',
    },
    bottom: {
        width: '100%',
        paddingBottom: 32,
        gap: 12,
        alignItems: 'center',
    },
    primaryButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        width: '100%',
        height: 56,
        backgroundColor: '#FFFFFF',
        borderRadius: 14,
    },
    primaryButtonText: {
        fontSize: 18,
        fontWeight: '700',
        color: '#1B5E20',
    },
    signInLink: {
        fontSize: 14,
        color: 'rgba(255,255,255,0.7)',
    },
    underline: {
        textDecorationLine: 'underline',
        color: 'rgba(255,255,255,0.9)',
    },
});
