import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform,
  ScrollView, Alert
} from 'react-native';
import { useState } from 'react';
import { router } from 'expo-router';

// Step indicator component
function Steps({ current }: { current: number }) {
  return (
    <View style={s.stepsRow}>
      {[1, 2, 3].map(i => (
        <View key={i} style={[s.stepDot, i <= current && s.stepDotDone]} />
      ))}
    </View>
  );
}

export default function RegisterScreen() {
  const [step, setStep]         = useState(1);
  // Step 1
  const [fname, setFname]       = useState('');
  const [lname, setLname]       = useState('');
  const [email, setEmail]       = useState('');
  const [phone, setPhone]       = useState('');
  // Step 2
  const [password, setPassword] = useState('');
  const [confirm, setConfirm]   = useState('');
  const [address, setAddress]   = useState('');
  // Step 3
  const [role, setRole]         = useState('owner');
  const [terms, setTerms]       = useState(false);
  const [loading, setLoading]   = useState(false);

  const roles = [
    { key: 'owner',   icon: '🏠', label: 'Home Owner',    sub: 'Monitor my home' },
    { key: 'family',  icon: '👨‍👩‍👧', label: 'Family Member', sub: 'Shared access' },
    { key: 'manager', icon: '🏢', label: 'Property Mgr',  sub: 'Multiple homes' },
    { key: 'tech',    icon: '🔧', label: 'Technician',    sub: 'Install & maintain' },
  ];

  function nextStep() {
    // Validate step 1
    if (step === 1) {
      if (!fname || !lname || !email || !phone) {
        Alert.alert('Error', 'Please fill all fields'); return;
      }
      if (!email.includes('@')) {
        Alert.alert('Error', 'Enter a valid email'); return;
      }
    }
    // Validate step 2
    if (step === 2) {
      if (!password || password.length < 6) {
        Alert.alert('Error', 'Password must be at least 6 characters'); return;
      }
      if (password !== confirm) {
        Alert.alert('Error', 'Passwords do not match'); return;
      }
      if (!address) {
        Alert.alert('Error', 'Please enter your home address'); return;
      }
    }
    setStep(prev => prev + 1);
  }

  async function handleRegister() {
    if (!terms) {
      Alert.alert('Error', 'Please accept the Terms of Service');
      return;
    }
    setLoading(true);
    try {
      // TODO: connect to Django API
      // const res = await fetch('http://your-api.com/api/auth/register/', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({ fname, lname, email, phone, password, address, role })
      // });
      await new Promise(r => setTimeout(r, 1500)); // simulate API
      Alert.alert('Success! 🎉', 'Account created. Welcome to Vigihome!', [
        { text: 'Go to Login', onPress: () => router.replace('/(auth)/login') }
      ]);
    } catch {
      Alert.alert('Error', 'Registration failed. Try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={s.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView showsVerticalScrollIndicator={false}>

        {/* LOGO */}
        <Text style={s.logo}>🛡️ VigiHome</Text>
        <Text style={s.logoSub}>HOME SECURITY SYSTEM</Text>

        {/* STEP INDICATOR */}
        <Steps current={step} />
        <Text style={s.stepLabel}>
          Step {step} of 3 — {step===1?'Identity':step===2?'Security':'Setup'}
        </Text>

        {/* ── STEP 1 ── */}
        {step === 1 && (
          <View>
            <Text style={s.title}>Create account</Text>
            <Text style={s.sub}>Tell us who you are</Text>
            <View style={s.row2}>
              <View style={[s.field, { flex: 1 }]}>
                <Text style={s.label}>First name</Text>
                <TextInput style={s.input} placeholder="Fedoun"
                  placeholderTextColor="#5A7080" value={fname} onChangeText={setFname}/>
              </View>
              <View style={[s.field, { flex: 1 }]}>
                <Text style={s.label}>Last name</Text>
                <TextInput style={s.input} placeholder="Abdel"
                  placeholderTextColor="#5A7080" value={lname} onChangeText={setLname}/>
              </View>
            </View>
            <View style={s.field}>
              <Text style={s.label}>Email address</Text>
              <TextInput style={s.input} placeholder="you@example.com"
                placeholderTextColor="#5A7080" value={email} onChangeText={setEmail}
                keyboardType="email-address" autoCapitalize="none"/>
            </View>
            <View style={s.field}>
              <Text style={s.label}>Phone number</Text>
              <TextInput style={s.input} placeholder="+237 6XX XXX XXX"
                placeholderTextColor="#5A7080" value={phone} onChangeText={setPhone}
                keyboardType="phone-pad"/>
            </View>
          </View>
        )}

        {/* ── STEP 2 ── */}
        {step === 2 && (
          <View>
            <Text style={s.title}>Secure your account</Text>
            <Text style={s.sub}>Set a strong password</Text>
            <View style={s.field}>
              <Text style={s.label}>Password</Text>
              <TextInput style={s.input} placeholder="Create a strong password"
                placeholderTextColor="#5A7080" value={password}
                onChangeText={setPassword} secureTextEntry/>
            </View>
            <View style={s.field}>
              <Text style={s.label}>Confirm password</Text>
              <TextInput style={s.input} placeholder="Repeat your password"
                placeholderTextColor="#5A7080" value={confirm}
                onChangeText={setConfirm} secureTextEntry/>
            </View>
            <View style={s.field}>
              <Text style={s.label}>Home address</Text>
              <TextInput style={s.input} placeholder="Yaoundé, Bastos..."
                placeholderTextColor="#5A7080" value={address}
                onChangeText={setAddress}/>
            </View>
          </View>
        )}

        {/* ── STEP 3 ── */}
        {step === 3 && (
          <View>
            <Text style={s.title}>Your role</Text>
            <Text style={s.sub}>How will you use Vigihome?</Text>
            <View style={s.roleGrid}>
              {roles.map(r => (
                <TouchableOpacity key={r.key}
                  style={[s.roleCard, role === r.key && s.roleCardActive]}
                  onPress={() => setRole(r.key)}
                >
                  <Text style={s.roleIcon}>{r.icon}</Text>
                  <Text style={s.roleLabel}>{r.label}</Text>
                  <Text style={s.roleSub}>{r.sub}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={s.checkRow}>
              <TouchableOpacity onPress={() => setTerms(!terms)}
                style={[s.checkbox, terms && s.checkboxOn]}>
                {terms && <Text style={{ color: '#000', fontSize: 10 }}>✓</Text>}
              </TouchableOpacity>
              <Text style={s.checkText}>
                I agree to the Terms of Service and Privacy Policy
              </Text>
            </View>
          </View>
        )}

        {/* BUTTONS */}
        <View style={s.btnRow}>
          {step > 1 && (
            <TouchableOpacity style={[s.btn, s.btnOutline]}
              onPress={() => setStep(p => p - 1)}>
              <Text style={s.btnOutlineText}>← Back</Text>
            </TouchableOpacity>
          )}
          {step < 3 ? (
            <TouchableOpacity style={[s.btn, s.btnPrimary, step > 1 && { flex: 2 }]}
              onPress={nextStep}>
              <Text style={s.btnText}>Continue →</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={[s.btn, s.btnPrimary, { flex: 2 }]}
              onPress={handleRegister} disabled={loading}>
              <Text style={s.btnText}>
                {loading ? 'Creating...' : '🛡️  Create Account'}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        <TouchableOpacity onPress={() => router.push('/(auth)/login')}>
          <Text style={s.link}>Already have an account? Sign in →</Text>
        </TouchableOpacity>

      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  container:      { flex:1, backgroundColor:'#080C10', padding:24, paddingTop:50 },
  logo:           { fontSize:26, fontWeight:'800', color:'#00D4FF', textAlign:'center' },
  logoSub:        { fontSize:10, color:'#5A7080', textAlign:'center', letterSpacing:2, marginBottom:24 },
  stepsRow:       { flexDirection:'row', gap:6, marginBottom:6 },
  stepDot:        { flex:1, height:3, borderRadius:2, backgroundColor:'#1E2B38' },
  stepDotDone:    { backgroundColor:'#00D4FF' },
  stepLabel:      { fontSize:11, color:'#00D4FF', letterSpacing:1, textTransform:'uppercase', marginBottom:20 },
  title:          { fontSize:20, fontWeight:'700', color:'#E8F0F8', marginBottom:4 },
  sub:            { fontSize:13, color:'#5A7080', marginBottom:20 },
  field:          { marginBottom:14 },
  label:          { fontSize:11, color:'#5A7080', letterSpacing:1.5, textTransform:'uppercase', marginBottom:7 },
  input:          { backgroundColor:'#0E1318', borderWidth:1, borderColor:'#1E2B38', borderRadius:10, padding:13, color:'#E8F0F8', fontSize:14 },
  row2:           { flexDirection:'row', gap:10 },
  roleGrid:       { flexDirection:'row', flexWrap:'wrap', gap:8, marginBottom:18 },
  roleCard:       { width:'48%', backgroundColor:'#0E1318', borderWidth:1, borderColor:'#1E2B38', borderRadius:10, padding:12, alignItems:'center' },
  roleCardActive: { borderColor:'#00D4FF', backgroundColor:'rgba(0,212,255,0.06)' },
  roleIcon:       { fontSize:22, marginBottom:4 },
  roleLabel:      { fontSize:12, fontWeight:'600', color:'#E8F0F8' },
  roleSub:        { fontSize:10, color:'#5A7080', marginTop:2 },
  checkRow:       { flexDirection:'row', alignItems:'flex-start', gap:10, marginBottom:16 },
  checkbox:       { width:18, height:18, borderRadius:4, borderWidth:1, borderColor:'#1E2B38', alignItems:'center', justifyContent:'center', marginTop:2 },
  checkboxOn:     { backgroundColor:'#00D4FF', borderColor:'#00D4FF' },
  checkText:      { flex:1, fontSize:12, color:'#5A7080', lineHeight:18 },
  btnRow:         { flexDirection:'row', gap:10, marginBottom:16 },
  btn:            { flex:1, padding:14, borderRadius:10, alignItems:'center' },
  btnPrimary:     { backgroundColor:'#00D4FF' },
  btnOutline:     { borderWidth:1, borderColor:'#1E2B38' },
  btnText:        { color:'#000', fontWeight:'700', fontSize:14 },
  btnOutlineText: { color:'#E8F0F8', fontSize:14 },
  link:           { color:'#00D4FF', textAlign:'center', fontSize:13, marginBottom:30 },
});