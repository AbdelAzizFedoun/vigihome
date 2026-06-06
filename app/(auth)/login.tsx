import { View, Text, TextInput, TouchableOpacity,
         StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { useState } from 'react';
import { router } from 'expo-router';

export default function LoginScreen() {
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading]   = useState(false);

  async function handleLogin() {
    setLoading(true);
    // TODO: connect to Django API
    setTimeout(() => {
      setLoading(false);
      router.replace('/(tabs)');
    }, 1500);
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <Text style={styles.logo}>🛡️ VigiHome</Text>
      <Text style={styles.title}>Welcome back</Text>
      <Text style={styles.sub}>Sign in to monitor your home</Text>

      <TextInput
        style={styles.input}
        placeholder="Email"
        placeholderTextColor="#5A7080"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
      />
      <TextInput
        style={styles.input}
        placeholder="Password"
        placeholderTextColor="#5A7080"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />

      <TouchableOpacity style={styles.btn} onPress={handleLogin}>
        <Text style={styles.btnText}>
          {loading ? 'Signing in...' : 'Sign In'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => router.push('/(auth)/register')}>
        <Text style={styles.link}>No account? Register →</Text>
      </TouchableOpacity>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container:  { flex:1, backgroundColor:'#080C10', padding:24, justifyContent:'center' },
  logo:       { fontSize:28, fontWeight:'800', color:'#00D4FF', textAlign:'center', marginBottom:8 },
  title:      { fontSize:22, fontWeight:'700', color:'#E8F0F8', textAlign:'center' },
  sub:        { fontSize:14, color:'#5A7080', textAlign:'center', marginBottom:32 },
  input:      { backgroundColor:'#0E1318', borderWidth:1, borderColor:'#1E2B38', borderRadius:10, padding:14, color:'#E8F0F8', fontSize:14, marginBottom:14 },
  btn:        { backgroundColor:'#00D4FF', borderRadius:10, padding:15, alignItems:'center', marginBottom:16 },
  btnText:    { color:'#000', fontWeight:'700', fontSize:15 },
  link:       { color:'#00D4FF', textAlign:'center', fontSize:13 },
});