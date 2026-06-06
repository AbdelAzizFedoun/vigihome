import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useEffect } from 'react';
import { router } from 'expo-router';
import { clearAuthUser } from '../../constants/auth';

export default function LogoutScreen() {
  useEffect(() => {
    // Clear local auth state
    clearAuthUser();
    // Always go back to login
    router.replace('/(auth)/login');
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Logging out...</Text>
      <TouchableOpacity onPress={() => router.replace('/(auth)/login')}>
        <Text style={styles.link}>Go to Login</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#080C10', alignItems: 'center', justifyContent: 'center', padding: 24 },
  title: { color: '#E8F0F8', fontSize: 16, fontWeight: '700', marginBottom: 16 },
  link: { color: '#00D4FF', fontSize: 14, fontWeight: '600' },
});

