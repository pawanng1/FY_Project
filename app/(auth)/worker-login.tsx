import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, Alert, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../src/store/authStore';
import { Colors } from '../../src/constants/colors';

export default function WorkerLoginScreen() {
    const router = useRouter();
    const { loginAsWorker, isLoading } = useAuthStore();
    const [workerId, setWorkerId] = useState('');
    const [password, setPassword] = useState('');
    const [showPw, setShowPw] = useState(false);

    const handleSubmit = async () => {
        const ok = await loginAsWorker(workerId, password);
        if (!ok) {
            Alert.alert('Invalid credentials', 'Contact your supervisor if you forgot your password');
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView keyboardShouldPersistTaps="handled">
                <Pressable onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="rgba(255,255,255,0.5)" />
                </Pressable>

                <View style={styles.iconRow}>
                    <View style={styles.shieldIcon}>
                        <Ionicons name="shield-checkmark" size={24} color={Colors.white} />
                    </View>
                </View>

                <Text style={styles.title}>Field Worker Login</Text>
                <Text style={styles.subtitle}>Use credentials provided by your supervisor</Text>

                <View style={styles.form}>
                    <View style={styles.field}>
                        <Text style={styles.label}>Worker ID</Text>
                        <TextInput
                            style={styles.input}
                            value={workerId}
                            onChangeText={setWorkerId}
                            placeholder="e.g. WRK-001"
                            placeholderTextColor="rgba(255,255,255,0.4)"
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
                                placeholderTextColor="rgba(255,255,255,0.4)"
                                secureTextEntry={!showPw}
                            />
                            <Pressable onPress={() => setShowPw(!showPw)} style={styles.eyeIcon}>
                                <Ionicons name={showPw ? 'eye-off' : 'eye'} size={20} color="rgba(255,255,255,0.5)" />
                            </Pressable>
                        </View>
                    </View>

                    <Pressable
                        onPress={handleSubmit}
                        disabled={isLoading}
                        style={[styles.submitButton, isLoading && { opacity: 0.6 }]}
                    >
                        <Text style={styles.submitButtonText}>
                            {isLoading ? 'Logging In...' : 'Login'}
                        </Text>
                    </Pressable>

                    <Text style={styles.forgotText}>Forgot Password? Contact your Admin</Text>

                    <View style={styles.demoBox}>
                        <Text style={styles.demoText}>
                            <Text style={{ fontWeight: '700' }}>Demo: </Text>
                            Worker ID: WRK-001 / Password: worker1234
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
        backgroundColor: Colors.foreground,
        paddingHorizontal: 24,
        paddingTop: 8,
    },
    backButton: {
        marginBottom: 24,
        padding: 4,
        alignSelf: 'flex-start',
    },
    iconRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginBottom: 24,
    },
    shieldIcon: {
        width: 48,
        height: 48,
        borderRadius: 14,
        backgroundColor: Colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
    },
    title: {
        fontSize: 24,
        fontWeight: '700',
        color: Colors.white,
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
        color: 'rgba(255,255,255,0.8)',
    },
    input: {
        height: 48,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.2)',
        borderRadius: 10,
        paddingHorizontal: 16,
        backgroundColor: 'rgba(255,255,255,0.1)',
        fontSize: 15,
        color: Colors.white,
    },
    passwordContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.2)',
        borderRadius: 10,
        backgroundColor: 'rgba(255,255,255,0.1)',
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
    forgotText: {
        textAlign: 'center',
        fontSize: 13,
        color: 'rgba(255,255,255,0.5)',
    },
    demoBox: {
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderRadius: 10,
        padding: 12,
    },
    demoText: {
        fontSize: 13,
        color: 'rgba(255,255,255,0.6)',
    },
});
