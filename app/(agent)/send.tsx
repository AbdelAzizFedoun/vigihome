import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, StatusBar, TextInput, Alert
} from 'react-native';
import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';

// ── TYPES ──────────────────────────────────────────
type AlertType     = 'intrusion' | 'fire' | 'system' | 'motion' | 'custom';
type AlertPriority = 'high' | 'medium' | 'low';

interface AlertTarget {
  id: string; name: string; homeId: string; phone: string;
}

// ── MOCK CLIENTS ───────────────────────────────────
const CLIENTS: AlertTarget[] = [
  { id:'1', name:'Fedoun Abdel-Aziz', homeId:'HOME-001', phone:'+237 699 123 456' },
  { id:'2', name:'Marie Ngo',         homeId:'HOME-007', phone:'+237 677 234 567' },
  { id:'3', name:'Jean Paul Mbarga',  homeId:'HOME-012', phone:'+237 655 345 678' },
  { id:'4', name:'Amina Bello',       homeId:'HOME-003', phone:'+237 699 456 789' },
];

// ── ALERT TYPE CARD ────────────────────────────────
function AlertTypeCard({
  type, icon, label, desc, color,
  selected, onPress
}: {
  type: AlertType; icon: string; label: string;
  desc: string; color: string;
  selected: boolean; onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={[
        at.card,
        { borderColor: selected ? color : '#1E2B38',
          backgroundColor: selected ? color + '18' : '#0E1318' }
      ]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      {selected && <View style={[at.activeDot, { backgroundColor: color }]} />}
      <Text style={at.icon}>{icon}</Text>
      <Text style={[at.label, selected && { color }]}>{label}</Text>
      <Text style={at.desc}>{desc}</Text>
    </TouchableOpacity>
  );
}

// ── MAIN SCREEN ────────────────────────────────────
export default function SendAlertScreen() {
  const params = useLocalSearchParams<{ clientName?: string; homeId?: string }>();

  const [selectedClient, setClient] = useState<AlertTarget | null>(
    params.clientName
      ? CLIENTS.find(c => c.name === params.clientName) ?? null
      : null
  );
  const [alertType, setType]     = useState<AlertType>('intrusion');
  const [priority, setPriority]  = useState<AlertPriority>('high');
  const [message, setMessage]    = useState('');
  const [broadcast, setBroadcast]= useState(false);
  const [sending, setSending]    = useState(false);
  const [showClients, setShowC]  = useState(false);

  const alertTypes: {
    type: AlertType; icon: string; label: string; desc: string; color: string;
  }[] = [
    { type:'intrusion', icon:'🚨', label:'Intrusion',  desc:'Break-in detected',   color:'#FF4757' },
    { type:'fire',      icon:'🔥', label:'Fire',       desc:'Smoke/heat alert',     color:'#FF5722' },
    { type:'system',    icon:'📡', label:'System',     desc:'Device offline',       color:'#00D4FF' },
    { type:'motion',    icon:'🏃', label:'Motion',     desc:'Movement detected',    color:'#FFA500' },
    { type:'custom',    icon:'✏️', label:'Custom',     desc:'Write your own',       color:'#A78BFA' },
  ];

  const priorityConfig: Record<AlertPriority, { color: string; label: string }> = {
    high:   { color:'#FF4757', label:'🔴 High — Immediate' },
    medium: { color:'#FFA500', label:'🟡 Medium — Standard' },
    low:    { color:'#00E5A0', label:'🟢 Low — Informational' },
  };

  async function handleSend() {
    if (!selectedClient && !broadcast) {
      Alert.alert('Error', 'Please select a client or enable broadcast'); return;
    }
    if (!message.trim()) {
      Alert.alert('Error', 'Please write an alert message'); return;
    }
    setSending(true);
    try {
      // TODO: call Django API
      // await sendAlert({
      //   clientId: selectedClient?.id,
      //   broadcast,
      //   alertType,
      //   priority,
      //   message,
      // });
      await new Promise(r => setTimeout(r, 1500));
      Alert.alert(
        '✅ Alert Sent!',
        `Alert sent to ${broadcast ? 'all clients' : selectedClient?.name}`,
        [{ text: 'OK', onPress: () => router.back() }]
      );
    } catch {
      Alert.alert('Error', 'Failed to send alert. Try again.');
    } finally {
      setSending(false);
    }
  }

  return (
    <View style={s.container}>
      <StatusBar barStyle="light-content" backgroundColor="#080C10" />

      {/* ── HEADER ── */}
      <View style={s.header}>
        <View style={s.headerRow}>
          <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
            <Text style={s.backTxt}>←</Text>
          </TouchableOpacity>
          <View>
            <Text style={s.headerSub}>ARC Agent Panel</Text>
            <Text style={s.headerTitle}>🚨 Send Alert</Text>
          </View>
          <View style={s.aiBadge}>
            <Text style={s.aiBadgeTxt}>🤖 AI</Text>
          </View>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={s.body}>

          {/* ── TARGET CLIENT ── */}
          <Text style={s.secTitle}>Target Client</Text>

          {/* Broadcast toggle */}
          <TouchableOpacity
            style={[s.broadcastBtn, broadcast && s.broadcastBtnActive]}
            onPress={() => { setBroadcast(!broadcast); setClient(null); }}
          >
            <Text style={s.broadcastIcon}>📢</Text>
            <View style={{ flex: 1 }}>
              <Text style={[s.broadcastLabel, broadcast && { color: '#FF4757' }]}>
                Broadcast to ALL clients
              </Text>
              <Text style={s.broadcastSub}>Send this alert to all {CLIENTS.length} registered homes</Text>
            </View>
            <View style={[s.toggle, broadcast && s.toggleOn]}>
              <View style={[s.toggleThumb, broadcast && s.toggleThumbOn]} />
            </View>
          </TouchableOpacity>

          {/* Client selector */}
          {!broadcast && (
            <>
              <TouchableOpacity
                style={s.clientSelector}
                onPress={() => setShowC(!showClients)}
              >
                {selectedClient ? (
                  <View style={s.selectedClient}>
                    <View style={s.clientAvatar}>
                      <Text style={s.clientAvatarTxt}>{selectedClient.name.charAt(0)}</Text>
                    </View>
                    <View>
                      <Text style={s.clientName}>{selectedClient.name}</Text>
                      <Text style={s.clientHome}>🏠 {selectedClient.homeId}</Text>
                    </View>
                    <Text style={s.chevron}>{showClients ? '▲' : '▼'}</Text>
                  </View>
                ) : (
                  <Text style={s.clientPlaceholder}>
                    Select target client... {showClients ? '▲' : '▼'}
                  </Text>
                )}
              </TouchableOpacity>

              {showClients && (
                <View style={s.clientDropdown}>
                  {CLIENTS.map(c => (
                    <TouchableOpacity
                      key={c.id}
                      style={[
                        s.clientOption,
                        selectedClient?.id === c.id && s.clientOptionActive
                      ]}
                      onPress={() => { setClient(c); setShowC(false); }}
                    >
                      <View style={s.clientAvatar}>
                        <Text style={s.clientAvatarTxt}>{c.name.charAt(0)}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={s.clientOptionName}>{c.name}</Text>
                        <Text style={s.clientOptionSub}>🏠 {c.homeId} · {c.phone}</Text>
                      </View>
                      {selectedClient?.id === c.id && (
                        <Text style={{ color: '#A78BFA' }}>✓</Text>
                      )}
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </>
          )}

          {/* ── ALERT TYPE ── */}
          <Text style={[s.secTitle, { marginTop: 8 }]}>Alert Type</Text>
          <View style={at.grid}>
            {alertTypes.map(t => (
              <AlertTypeCard
                key={t.type}
                {...t}
                selected={alertType === t.type}
                onPress={() => setType(t.type)}
              />
            ))}
          </View>

          {/* ── MESSAGE ── */}
          <Text style={[s.secTitle, { marginTop: 4 }]}>Message</Text>
          <TextInput
            style={s.msgInput}
            placeholder="Write the alert message for the client..."
            placeholderTextColor="#3A5060"
            value={message}
            onChangeText={setMessage}
            multiline
            numberOfLines={4}
          />

          {/* ── AI SUGGESTION ── */}
          <TouchableOpacity
            style={s.aiSuggest}
            onPress={() => setMessage(
              alertType === 'intrusion'
                ? 'URGENT: An intrusion has been detected at your property. Please contact authorities immediately and do not enter the premises.'
                : alertType === 'fire'
                ? 'URGENT: Smoke/fire detected at your property. Please evacuate immediately and call emergency services.'
                : 'Security alert: Please check your Vigihome app for details about an issue at your property.'
            )}
          >
            <Text style={s.aiSuggestTxt}>🤖 Generate AI message</Text>
          </TouchableOpacity>

          {/* ── PRIORITY ── */}
          <Text style={[s.secTitle, { marginTop: 4 }]}>Priority</Text>
          <View style={s.priorityRow}>
            {(['high','medium','low'] as AlertPriority[]).map(p => (
              <TouchableOpacity
                key={p}
                style={[
                  s.priorityBtn,
                  { borderColor: priorityConfig[p].color + (priority === p ? 'FF' : '44'),
                    backgroundColor: priority === p ? priorityConfig[p].color + '18' : '#0E1318' }
                ]}
                onPress={() => setPriority(p)}
              >
                <Text style={[
                  s.priorityTxt,
                  { color: priority === p ? priorityConfig[p].color : '#5A7080' }
                ]}>
                  {priorityConfig[p].label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* ── PREVIEW ── */}
          {(selectedClient || broadcast) && message.trim() !== '' && (
            <View style={s.preview}>
              <Text style={s.previewTitle}>📱 Preview</Text>
              <View style={s.previewCard}>
                <Text style={s.previewHeader}>🛡️ Vigihome Security Alert</Text>
                <Text style={s.previewTarget}>
                  To: {broadcast ? 'All clients' : selectedClient?.name}
                </Text>
                <Text style={s.previewMsg}>{message}</Text>
                <Text style={s.previewMeta}>
                  Priority: {priority.toUpperCase()} · Type: {alertType.toUpperCase()}
                </Text>
              </View>
            </View>
          )}

          {/* ── SEND BUTTON ── */}
          <TouchableOpacity
            style={[s.sendBtn, sending && { opacity: 0.7 }]}
            onPress={handleSend}
            disabled={sending}
          >
            <Text style={s.sendBtnTxt}>
              {sending ? '📡 Sending...' : '🚨 Send Alert Now'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={s.callBtn}>
            <Text style={s.callBtnTxt}>📞 Call Client Instead</Text>
          </TouchableOpacity>

          <View style={{ height: 30 }} />
        </View>
      </ScrollView>
    </View>
  );
}

// ── STYLES ─────────────────────────────────────────
const s = StyleSheet.create({
  container:           { flex:1, backgroundColor:'#080C10' },
  header:              { paddingTop:50, paddingHorizontal:16, paddingBottom:14, backgroundColor:'#0D0D1A' },
  headerRow:           { flexDirection:'row', alignItems:'center', gap:10 },
  backBtn:             { width:34, height:34, borderRadius:10, backgroundColor:'#0E1318', borderWidth:1, borderColor:'#1E2B38', alignItems:'center', justifyContent:'center' },
  backTxt:             { color:'#5A7080', fontSize:18 },
  headerSub:           { fontSize:11, color:'#5A7080' },
  headerTitle:         { fontSize:18, fontWeight:'700', color:'#E8F0F8' },
  aiBadge:             { marginLeft:'auto', backgroundColor:'rgba(167,139,250,0.15)', borderWidth:1, borderColor:'rgba(167,139,250,0.3)', borderRadius:8, paddingHorizontal:10, paddingVertical:5 },
  aiBadgeTxt:          { fontSize:11, fontWeight:'700', color:'#A78BFA' },
  body:                { padding:16 },
  secTitle:            { fontSize:11, fontWeight:'600', color:'#5A7080', letterSpacing:1, textTransform:'uppercase', marginBottom:10 },
  broadcastBtn:        { flexDirection:'row', alignItems:'center', gap:12, backgroundColor:'#0E1318', borderWidth:1, borderColor:'#1E2B38', borderRadius:14, padding:14, marginBottom:10 },
  broadcastBtnActive:  { borderColor:'rgba(255,71,87,0.4)', backgroundColor:'rgba(255,71,87,0.06)' },
  broadcastIcon:       { fontSize:22 },
  broadcastLabel:      { fontSize:13, fontWeight:'600', color:'#E8F0F8', marginBottom:2 },
  broadcastSub:        { fontSize:11, color:'#5A7080' },
  toggle:              { width:44, height:24, borderRadius:12, backgroundColor:'#1E2B38', justifyContent:'center', padding:2 },
  toggleOn:            { backgroundColor:'rgba(255,71,87,0.3)' },
  toggleThumb:         { width:20, height:20, borderRadius:10, backgroundColor:'#3A5060' },
  toggleThumbOn:       { backgroundColor:'#FF4757', transform:[{translateX:20}] },
  clientSelector:      { backgroundColor:'#0E1318', borderWidth:1, borderColor:'#1E2B38', borderRadius:12, padding:14, marginBottom:8 },
  clientPlaceholder:   { fontSize:13, color:'#3A5060' },
  selectedClient:      { flexDirection:'row', alignItems:'center', gap:10 },
  clientAvatar:        { width:36, height:36, borderRadius:18, backgroundColor:'rgba(167,139,250,0.2)', alignItems:'center', justifyContent:'center' },
  clientAvatarTxt:     { fontSize:16, fontWeight:'700', color:'#A78BFA' },
  clientName:          { fontSize:13, fontWeight:'600', color:'#E8F0F8' },
  clientHome:          { fontSize:11, color:'#5A7080' },
  chevron:             { marginLeft:'auto', color:'#5A7080' },
  clientDropdown:      { backgroundColor:'#0E1318', borderWidth:1, borderColor:'#1E2B38', borderRadius:12, marginBottom:8, overflow:'hidden' },
  clientOption:        { flexDirection:'row', alignItems:'center', gap:10, padding:12, borderBottomWidth:1, borderBottomColor:'#141A22' },
  clientOptionActive:  { backgroundColor:'rgba(167,139,250,0.08)' },
  clientOptionName:    { fontSize:13, fontWeight:'600', color:'#E8F0F8' },
  clientOptionSub:     { fontSize:11, color:'#5A7080', marginTop:1 },
  msgInput:            { backgroundColor:'#0E1318', borderWidth:1, borderColor:'#1E2B38', borderRadius:12, padding:14, color:'#E8F0F8', fontSize:13, minHeight:100, textAlignVertical:'top', marginBottom:8 },
  aiSuggest:           { backgroundColor:'rgba(167,139,250,0.08)', borderWidth:1, borderColor:'rgba(167,139,250,0.2)', borderRadius:10, padding:10, alignItems:'center', marginBottom:14 },
  aiSuggestTxt:        { fontSize:12, color:'#A78BFA', fontWeight:'600' },
  priorityRow:         { gap:8, marginBottom:14 },
  priorityBtn:         { padding:12, borderRadius:12, borderWidth:1, alignItems:'center' },
  priorityTxt:         { fontSize:13, fontWeight:'600' },
  preview:             { marginBottom:14 },
  previewTitle:        { fontSize:11, color:'#5A7080', letterSpacing:1, textTransform:'uppercase', marginBottom:8 },
  previewCard:         { backgroundColor:'#141A22', borderRadius:12, padding:14, borderWidth:1, borderColor:'#1E2B38' },
  previewHeader:       { fontSize:13, fontWeight:'700', color:'#A78BFA', marginBottom:6 },
  previewTarget:       { fontSize:11, color:'#5A7080', marginBottom:8 },
  previewMsg:          { fontSize:13, color:'#C8D4E0', lineHeight:20, marginBottom:8 },
  previewMeta:         { fontSize:10, color:'#3A5060' },
  sendBtn:             { backgroundColor:'#FF4757', borderRadius:14, padding:16, alignItems:'center', marginBottom:10 },
  sendBtnTxt:          { fontSize:15, fontWeight:'800', color:'#fff', letterSpacing:0.5 },
  callBtn:             { backgroundColor:'rgba(0,212,255,0.1)', borderWidth:1, borderColor:'rgba(0,212,255,0.25)', borderRadius:14, padding:14, alignItems:'center' },
  callBtnTxt:          { fontSize:13, fontWeight:'600', color:'#00D4FF' },
});

const at = StyleSheet.create({
  grid:      { flexDirection:'row', flexWrap:'wrap', gap:8, marginBottom:14 },
  card:      { width:'31%', backgroundColor:'#0E1318', borderWidth:1.5, borderRadius:14, padding:12, alignItems:'center', position:'relative' },
  activeDot: { position:'absolute', top:8, right:8, width:7, height:7, borderRadius:4 },
  icon:      { fontSize:22, marginBottom:6 },
  label:     { fontSize:11, fontWeight:'700', color:'#E8F0F8', marginBottom:3 },
  desc:      { fontSize:9, color:'#5A7080', textAlign:'center' },
});