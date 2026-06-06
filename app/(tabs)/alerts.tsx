import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  StatusBar, Modal, RefreshControl, Animated, Vibration
} from 'react-native';
import { useState, useEffect, useRef } from 'react';
import { router } from 'expo-router';

// ── TYPES ──────────────────────────────────────────
type AlertType     = 'intrusion' | 'motion' | 'door' | 'fire' | 'system' | 'ai';
type AlertSeverity = 'high' | 'medium' | 'low' | 'info';

interface Alert {
  id: number;
  type: AlertType;
  severity: AlertSeverity;
  title: string;
  message: string;
  camera?: string;
  location?: string;
  isRead: boolean;
  time: string;
  aiGenerated?: boolean;
}

// ── MOCK DATA ──────────────────────────────────────
const ALERTS: Alert[] = [
  { id:1, type:'intrusion', severity:'high',   title:'🚨 Intrusion Detected',       message:'Unknown person broke into the front entrance. AI confidence 94%. ARC Agent has been notified.',    camera:'Cam 01', location:'Front Door',  isRead:false, time:'2m',  aiGenerated:true  },
  { id:2, type:'motion',    severity:'high',   title:'⚠️ Motion at Backyard',        message:'Moving object detected by AI Module. Confidence 71%. Could be animal or person.',                  camera:'Cam 02', location:'Backyard',    isRead:false, time:'15m', aiGenerated:true  },
  { id:3, type:'system',    severity:'medium', title:'📡 IOT Sensor Offline',        message:'Camera 06 at Staircase has been offline for 2 hours. Check device or contact technician.',         camera:'Cam 06', location:'Staircase',   isRead:false, time:'1h',  aiGenerated:false },
  { id:4, type:'door',      severity:'medium', title:'🚪 Side Gate Opened',          message:'Side gate sensor triggered. No face recognized by AI. Please verify.',                             camera:'Cam 05', location:'Side Gate',   isRead:false, time:'2h',  aiGenerated:true  },
  { id:5, type:'fire',      severity:'high',   title:'🔥 Smoke Detected',            message:'Smoke sensor triggered in Kitchen. Please verify immediately. ARC Agent has been alerted.',        location:'Kitchen',                        isRead:true,  time:'3h',  aiGenerated:false },
  { id:6, type:'ai',        severity:'low',    title:'🤖 AI Face Recognized',        message:'Known resident detected at Front Door. No threat. Entry logged automatically.',                    camera:'Cam 01', location:'Front Door',  isRead:true,  time:'5h',  aiGenerated:true  },
  { id:7, type:'system',    severity:'info',   title:'✅ System Armed — Away Mode',  message:'Security system successfully armed. All 8 sensors active. IOT API connected.',                    isRead:true,  time:'6h',  aiGenerated:false },
  { id:8, type:'motion',    severity:'low',    title:'🏃 Motion — Living Room',      message:'Motion detected inside. System is in Home mode. No alert sent to ARC.',                           camera:'Cam 04', location:'Living Room', isRead:true,  time:'8h',  aiGenerated:true  },
];

// ── HELPERS ────────────────────────────────────────
const severityColor: Record<AlertSeverity, string> = {
  high:   '#FF4757',
  medium: '#FFA500',
  low:    '#00D4FF',
  info:   '#00E5A0',
};

const typeIcon: Record<AlertType, string> = {
  intrusion: '🚨',
  motion:    '🏃',
  door:      '🚪',
  fire:      '🔥',
  system:    '📡',
  ai:        '🤖',
};

const typeBg: Record<AlertType, string> = {
  intrusion: 'rgba(255,71,87,0.12)',
  motion:    'rgba(255,165,0,0.12)',
  door:      'rgba(0,212,255,0.12)',
  fire:      'rgba(255,87,34,0.15)',
  system:    'rgba(90,112,128,0.15)',
  ai:        'rgba(167,139,250,0.12)',
};

// ── ALERT CARD ─────────────────────────────────────
function AlertCard({
  alert, onPress, onDismiss
}: {
  alert: Alert;
  onPress: () => void;
  onDismiss: (id: number) => void;
}) {
  const color = severityColor[alert.severity];
  const slideAnim = useRef(new Animated.Value(0)).current;

  function dismiss() {
    Animated.timing(slideAnim, {
      toValue: 400,
      duration: 300,
      useNativeDriver: true,
    }).start(() => onDismiss(alert.id));
  }

  return (
    <Animated.View style={{ transform: [{ translateX: slideAnim }] }}>
      <TouchableOpacity
        style={[
          a.card,
          !alert.isRead && { borderColor: color + '55', backgroundColor: color + '08' },
          alert.severity === 'high' && !alert.isRead && a.cardHigh,
        ]}
        onPress={onPress}
        activeOpacity={0.85}
      >
        {/* Left color bar */}
        <View style={[a.colorBar, { backgroundColor: color }]} />

        {/* Icon */}
        <View style={[a.iconBox, { backgroundColor: typeBg[alert.type] }]}>
          <Text style={a.iconTxt}>{typeIcon[alert.type]}</Text>
        </View>

        {/* Body */}
        <View style={a.body}>
          <View style={a.titleRow}>
            <Text style={a.title} numberOfLines={1}>{alert.title}</Text>
            {!alert.isRead && <View style={[a.unreadDot, { backgroundColor: color }]} />}
          </View>
          <Text style={a.msg} numberOfLines={2}>{alert.message}</Text>
          <View style={a.metaRow}>
            {alert.camera && (
              <Text style={a.meta}>📹 {alert.camera}</Text>
            )}
            {alert.location && (
              <Text style={a.meta}>📍 {alert.location}</Text>
            )}
            {alert.aiGenerated && (
              <Text style={[a.meta, { color: '#A78BFA' }]}>🤖 AI</Text>
            )}
            <Text style={[a.meta, { marginLeft: 'auto' }]}>{alert.time}</Text>
          </View>
        </View>

        {/* Dismiss */}
        <TouchableOpacity style={a.dismissBtn} onPress={dismiss}>
          <Text style={a.dismissTxt}>✕</Text>
        </TouchableOpacity>
      </TouchableOpacity>
    </Animated.View>
  );
}

// ── ALERT DETAIL MODAL ─────────────────────────────
function AlertModal({
  alert, visible, onClose, onStopAlarm
}: {
  alert: Alert | null;
  visible: boolean;
  onClose: () => void;
  onStopAlarm: () => void;
}) {
  if (!alert) return null;
  const color = severityColor[alert.severity];

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={md.overlay}>
        <View style={md.sheet}>
          {/* Top bar */}
          <View style={[md.topBar, { backgroundColor: color + '22', borderBottomColor: color + '33' }]}>
            <View style={md.topLeft}>
              <Text style={md.topIcon}>{typeIcon[alert.type]}</Text>
              <View>
                <Text style={[md.topSeverity, { color }]}>
                  {alert.severity.toUpperCase()} PRIORITY
                </Text>
                <Text style={md.topTime}>{alert.time} ago</Text>
              </View>
            </View>
            <TouchableOpacity style={md.closeBtn} onPress={onClose}>
              <Text style={md.closeTxt}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={md.body}>
            {/* Title */}
            <Text style={md.title}>{alert.title}</Text>
            <Text style={md.message}>{alert.message}</Text>

            {/* Details grid */}
            <View style={md.detailGrid}>
              {alert.camera && (
                <View style={md.detailBox}>
                  <Text style={md.detailLbl}>Camera</Text>
                  <Text style={md.detailVal}>{alert.camera}</Text>
                </View>
              )}
              {alert.location && (
                <View style={md.detailBox}>
                  <Text style={md.detailLbl}>Location</Text>
                  <Text style={md.detailVal}>{alert.location}</Text>
                </View>
              )}
              <View style={md.detailBox}>
                <Text style={md.detailLbl}>Type</Text>
                <Text style={md.detailVal}>{alert.type.toUpperCase()}</Text>
              </View>
              <View style={md.detailBox}>
                <Text style={md.detailLbl}>Source</Text>
                <Text style={[md.detailVal, { color: alert.aiGenerated ? '#A78BFA' : '#00D4FF' }]}>
                  {alert.aiGenerated ? '🤖 AI Module' : '🔌 IOT Sensor'}
                </Text>
              </View>
            </View>

            {/* AI Analysis block */}
            {alert.aiGenerated && (
              <View style={md.aiBlock}>
                <Text style={md.aiBlockTitle}>🤖 AI Module Analysis</Text>
                <Text style={md.aiBlockTxt}>
                  This alert was generated by the AI Module API after analyzing
                  the camera feed. The system cross-referenced facial recognition
                  and motion patterns to determine threat level.
                </Text>
                <View style={md.aiBlockRow}>
                  <Text style={md.aiBlockLbl}>Threat Assessment</Text>
                  <Text style={[md.aiBlockVal, { color }]}>
                    {alert.severity === 'high' ? 'DANGEROUS' :
                     alert.severity === 'medium' ? 'SUSPICIOUS' : 'NORMAL'}
                  </Text>
                </View>
              </View>
            )}

            {/* Actions */}
            {alert.severity === 'high' && !alert.isRead && (
              <TouchableOpacity style={md.stopBtn} onPress={onStopAlarm}>
                <Text style={md.stopBtnTxt}>🔕 Stop Alarm & Notify ARC Agent</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={md.viewCamBtn}
              onPress={() => { onClose(); router.push('/(tabs)/.cameras'); }}>
              <Text style={md.viewCamTxt}>📹 View Camera Feed</Text>
            </TouchableOpacity>
            <TouchableOpacity style={md.dismissAllBtn} onPress={onClose}>
              <Text style={md.dismissAllTxt}>Mark as Read</Text>
            </TouchableOpacity>

            <View style={{ height: 20 }} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

// ── STOP ALARM MODAL ───────────────────────────────
function StopAlarmModal({
  visible, onClose, onConfirm
}: {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const [pin, setPin] = useState('');
  const digits = ['1','2','3','4','5','6','7','8','9','⌫','0','✓'];

  function press(d: string) {
    if (d === '⌫') { setPin(p => p.slice(0,-1)); return; }
    if (d === '✓') { if (pin.length >= 4) { onConfirm(); setPin(''); } return; }
    if (pin.length < 6) setPin(p => p + d);
  }

  return (
    <Modal visible={visible} animationType="fade" transparent>
      <View style={st.overlay}>
        <View style={st.box}>
          <Text style={st.title}>🔕 Stop Alarm</Text>
          <Text style={st.sub}>Enter your security PIN to disarm</Text>
          {/* PIN dots */}
          <View style={st.dotsRow}>
            {[0,1,2,3,4,5].map(i => (
              <View key={i} style={[st.dot, i < pin.length && st.dotFilled]} />
            ))}
          </View>
          {/* Keypad */}
          <View style={st.keypad}>
            {digits.map((d, i) => (
              <TouchableOpacity
                key={i}
                style={[
                  st.key,
                  d === '✓' && { backgroundColor: '#00E5A0' },
                  d === '⌫' && { backgroundColor: '#1E2B38' },
                ]}
                onPress={() => press(d)}
              >
                <Text style={[
                  st.keyTxt,
                  d === '✓' && { color: '#000', fontWeight: '800' },
                ]}>
                  {d}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity style={st.cancelBtn} onPress={onClose}>
            <Text style={st.cancelTxt}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

// ── MAIN SCREEN ────────────────────────────────────
export default function AlertsScreen() {
  const [alerts, setAlerts]           = useState<Alert[]>(ALERTS);
  const [selected, setSelected]       = useState<Alert | null>(null);
  const [detailVisible, setDetail]    = useState(false);
  const [stopVisible, setStop]        = useState(false);
  const [refreshing, setRefreshing]   = useState(false);
  const [filter, setFilter]           = useState<'all' | 'unread' | 'high' | 'ai'>('all');
  const pulseAnim                     = useRef(new Animated.Value(1)).current;

  const unreadCount  = alerts.filter(a => !a.isRead).length;
  const highCount    = alerts.filter(a => a.severity === 'high' && !a.isRead).length;
  const hasHighAlert = highCount > 0;

  // Pulse animation for emergency banner
  useEffect(() => {
    if (!hasHighAlert) return;
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.02, duration: 600, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1,    duration: 600, useNativeDriver: true }),
      ])
    ).start();
  }, [hasHighAlert]);

  const filtered = alerts.filter(a => {
    if (filter === 'unread') return !a.isRead;
    if (filter === 'high')   return a.severity === 'high';
    if (filter === 'ai')     return a.aiGenerated;
    return true;
  });

  async function onRefresh() {
    setRefreshing(true);
    // TODO: fetch from Django API
    // const data = await getAlerts();
    // setAlerts(data);
    await new Promise(r => setTimeout(r, 1200));
    setRefreshing(false);
  }

  function openAlert(alert: Alert) {
    // Mark as read
    setAlerts(prev => prev.map(a => a.id === alert.id ? { ...a, isRead: true } : a));
    setSelected(alert);
    setDetail(true);
  }

  function dismissAlert(id: number) {
    setAlerts(prev => prev.filter(a => a.id !== id));
  }

  function markAllRead() {
    setAlerts(prev => prev.map(a => ({ ...a, isRead: true })));
  }

  function confirmStopAlarm() {
    setStop(false);
    setDetail(false);
    setAlerts(prev => prev.map(a =>
      a.type === 'intrusion' ? { ...a, isRead: true } : a
    ));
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
            <Text style={s.headerSub}>Push Notifications</Text>
            <Text style={s.headerTitle}>Alert Center</Text>
          </View>
          {unreadCount > 0 && (
            <TouchableOpacity style={s.markAllBtn} onPress={markAllRead}>
              <Text style={s.markAllTxt}>Mark all read</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* API badges */}
        <View style={s.apiRow}>
          <View style={s.apiBadge}>
            <Text style={s.apiBadgeTxt}>🔌 IOT API — LIVE</Text>
          </View>
          <View style={[s.apiBadge, s.apiBadgeAI]}>
            <Text style={[s.apiBadgeTxt, { color: '#A78BFA' }]}>🤖 AI — MONITORING</Text>
          </View>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#00D4FF" />
        }
      >
        <View style={s.body}>

          {/* ── EMERGENCY BANNER ── */}
          {hasHighAlert && (
            <Animated.View style={[s.emergBanner, { transform: [{ scale: pulseAnim }] }]}>
              <View style={s.emergLeft}>
                <Text style={s.emergIcon}>🚨</Text>
                <View>
                  <Text style={s.emergTitle}>ALARM ACTIVE</Text>
                  <Text style={s.emergSub}>{highCount} high priority alert{highCount > 1 ? 's' : ''}</Text>
                </View>
              </View>
              <TouchableOpacity style={s.stopBtn} onPress={() => setStop(true)}>
                <Text style={s.stopBtnTxt}>🔕 STOP</Text>
              </TouchableOpacity>
            </Animated.View>
          )}

          {/* ── STATS ── */}
          <View style={s.statsRow}>
            <View style={s.statCard}>
              <Text style={[s.statNum, { color: '#FF4757' }]}>{unreadCount}</Text>
              <Text style={s.statLbl}>Unread</Text>
            </View>
            <View style={s.statCard}>
              <Text style={[s.statNum, { color: '#FF4757' }]}>{highCount}</Text>
              <Text style={s.statLbl}>High</Text>
            </View>
            <View style={s.statCard}>
              <Text style={[s.statNum, { color: '#A78BFA' }]}>
                {alerts.filter(a => a.aiGenerated).length}
              </Text>
              <Text style={s.statLbl}>AI Generated</Text>
            </View>
            <View style={s.statCard}>
              <Text style={[s.statNum, { color: '#00E5A0' }]}>{alerts.length}</Text>
              <Text style={s.statLbl}>Total</Text>
            </View>
          </View>

          {/* ── FILTERS ── */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.filterScroll}>
            {(['all','unread','high','ai'] as const).map(f => (
              <TouchableOpacity
                key={f}
                style={[s.filterBtn, filter === f && s.filterBtnActive]}
                onPress={() => setFilter(f)}
              >
                <Text style={[s.filterTxt, filter === f && s.filterTxtActive]}>
                  {f === 'all'    ? `All (${alerts.length})` :
                   f === 'unread' ? `Unread (${unreadCount})` :
                   f === 'high'   ? `🔴 High (${highCount})` :
                                   `🤖 AI (${alerts.filter(a=>a.aiGenerated).length})`}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* ── ALERT LIST ── */}
          {filtered.length === 0 ? (
            <View style={s.empty}>
              <Text style={s.emptyIcon}>✅</Text>
              <Text style={s.emptyTitle}>All clear!</Text>
              <Text style={s.emptySub}>No alerts in this category</Text>
            </View>
          ) : (
            filtered.map(alert => (
              <AlertCard
                key={alert.id}
                alert={alert}
                onPress={() => openAlert(alert)}
                onDismiss={dismissAlert}
              />
            ))
          )}

          <View style={{ height: 20 }} />
        </View>
      </ScrollView>

      {/* ── MODALS ── */}
      <AlertModal
        alert={selected}
        visible={detailVisible}
        onClose={() => setDetail(false)}
        onStopAlarm={() => { setDetail(false); setStop(true); }}
      />
      <StopAlarmModal
        visible={stopVisible}
        onClose={() => setStop(false)}
        onConfirm={confirmStopAlarm}
      />
    </View>
  );
}

// ── STYLES ─────────────────────────────────────────
const s = StyleSheet.create({
  container:       { flex:1, backgroundColor:'#080C10' },
  header:          { paddingTop:50, paddingHorizontal:16, paddingBottom:12, backgroundColor:'#0D1520' },
  headerRow:       { flexDirection:'row', alignItems:'center', gap:10, marginBottom:12 },
  backBtn:         { width:34, height:34, borderRadius:10, backgroundColor:'#0E1318', borderWidth:1, borderColor:'#1E2B38', alignItems:'center', justifyContent:'center' },
  backTxt:         { color:'#5A7080', fontSize:18 },
  headerSub:       { fontSize:11, color:'#5A7080' },
  headerTitle:     { fontSize:18, fontWeight:'700', color:'#E8F0F8' },
  markAllBtn:      { marginLeft:'auto', backgroundColor:'rgba(0,212,255,0.1)', borderWidth:1, borderColor:'rgba(0,212,255,0.25)', borderRadius:8, paddingHorizontal:10, paddingVertical:6 },
  markAllTxt:      { fontSize:11, color:'#00D4FF', fontWeight:'600' },
  apiRow:          { flexDirection:'row', gap:8 },
  apiBadge:        { flex:1, backgroundColor:'rgba(0,229,160,0.08)', borderWidth:1, borderColor:'rgba(0,229,160,0.2)', borderRadius:8, padding:7, alignItems:'center' },
  apiBadgeAI:      { backgroundColor:'rgba(167,139,250,0.08)', borderColor:'rgba(167,139,250,0.2)' },
  apiBadgeTxt:     { fontSize:9, fontWeight:'700', color:'#00E5A0', letterSpacing:0.5 },
  body:            { padding:14 },
  emergBanner:     { backgroundColor:'rgba(255,71,87,0.12)', borderWidth:1.5, borderColor:'rgba(255,71,87,0.5)', borderRadius:14, padding:14, flexDirection:'row', alignItems:'center', justifyContent:'space-between', marginBottom:14 },
  emergLeft:       { flexDirection:'row', alignItems:'center', gap:10 },
  emergIcon:       { fontSize:28 },
  emergTitle:      { fontSize:14, fontWeight:'800', color:'#FF4757', letterSpacing:1 },
  emergSub:        { fontSize:11, color:'#FF475799', marginTop:2 },
  stopBtn:         { backgroundColor:'#FF4757', borderRadius:10, paddingHorizontal:14, paddingVertical:8 },
  stopBtnTxt:      { fontSize:11, fontWeight:'700', color:'#fff', letterSpacing:0.5 },
  statsRow:        { flexDirection:'row', gap:6, marginBottom:14 },
  statCard:        { flex:1, backgroundColor:'#0E1318', borderWidth:1, borderColor:'#1E2B38', borderRadius:12, padding:10, alignItems:'center' },
  statNum:         { fontSize:18, fontWeight:'700' },
  statLbl:         { fontSize:9, color:'#5A7080', marginTop:2, textAlign:'center' },
  filterScroll:    { marginBottom:14 },
  filterBtn:       { paddingHorizontal:14, paddingVertical:7, borderRadius:20, borderWidth:1, borderColor:'#1E2B38', marginRight:8, backgroundColor:'#0E1318' },
  filterBtnActive: { backgroundColor:'#00D4FF', borderColor:'#00D4FF' },
  filterTxt:       { fontSize:12, color:'#5A7080', fontWeight:'500' },
  filterTxtActive: { color:'#000', fontWeight:'700' },
  empty:           { alignItems:'center', paddingVertical:48 },
  emptyIcon:       { fontSize:48, marginBottom:12 },
  emptyTitle:      { fontSize:16, fontWeight:'700', color:'#E8F0F8', marginBottom:4 },
  emptySub:        { fontSize:13, color:'#5A7080' },
});

// ── ALERT CARD STYLES ──────────────────────────────
const a = StyleSheet.create({
  card:        { flexDirection:'row', alignItems:'center', gap:10, backgroundColor:'#0E1318', borderWidth:1, borderColor:'#1E2B38', borderRadius:14, padding:12, marginBottom:8, overflow:'hidden' },
  cardHigh:    { backgroundColor:'rgba(255,71,87,0.06)' },
  colorBar:    { width:3, height:'100%', borderRadius:2, position:'absolute', left:0, top:0, bottom:0 },
  iconBox:     { width:40, height:40, borderRadius:10, alignItems:'center', justifyContent:'center', flexShrink:0 },
  iconTxt:     { fontSize:18 },
  body:        { flex:1 },
  titleRow:    { flexDirection:'row', alignItems:'center', gap:6, marginBottom:3 },
  title:       { fontSize:12, fontWeight:'700', color:'#E8F0F8', flex:1 },
  unreadDot:   { width:7, height:7, borderRadius:4, flexShrink:0 },
  msg:         { fontSize:11, color:'#5A7080', lineHeight:16, marginBottom:6 },
  metaRow:     { flexDirection:'row', gap:8, alignItems:'center', flexWrap:'wrap' },
  meta:        { fontSize:10, color:'#3A5060' },
  dismissBtn:  { width:24, height:24, borderRadius:12, backgroundColor:'#141A22', alignItems:'center', justifyContent:'center', flexShrink:0 },
  dismissTxt:  { fontSize:10, color:'#5A7080' },
});

// ── MODAL STYLES ───────────────────────────────────
const md = StyleSheet.create({
  overlay:        { flex:1, backgroundColor:'rgba(0,0,0,0.85)', justifyContent:'flex-end' },
  sheet:          { backgroundColor:'#0E1318', borderRadius:24, maxHeight:'85%', overflow:'hidden' },
  topBar:         { flexDirection:'row', justifyContent:'space-between', alignItems:'center', padding:16, borderBottomWidth:1 },
  topLeft:        { flexDirection:'row', alignItems:'center', gap:12 },
  topIcon:        { fontSize:28 },
  topSeverity:    { fontSize:12, fontWeight:'700', letterSpacing:1 },
  topTime:        { fontSize:11, color:'#5A7080', marginTop:2 },
  closeBtn:       { width:30, height:30, borderRadius:15, backgroundColor:'rgba(255,255,255,0.08)', alignItems:'center', justifyContent:'center' },
  closeTxt:       { color:'#5A7080', fontSize:14, fontWeight:'700' },
  body:           { padding:16 },
  title:          { fontSize:18, fontWeight:'700', color:'#E8F0F8', marginBottom:8 },
  message:        { fontSize:13, color:'#8A9BB0', lineHeight:20, marginBottom:16 },
  detailGrid:     { flexDirection:'row', flexWrap:'wrap', gap:8, marginBottom:16 },
  detailBox:      { width:'48%', backgroundColor:'#141A22', borderRadius:10, padding:10 },
  detailLbl:      { fontSize:10, color:'#5A7080', letterSpacing:0.5, textTransform:'uppercase', marginBottom:4 },
  detailVal:      { fontSize:13, fontWeight:'600', color:'#E8F0F8' },
  aiBlock:        { backgroundColor:'rgba(167,139,250,0.08)', borderWidth:1, borderColor:'rgba(167,139,250,0.2)', borderRadius:12, padding:14, marginBottom:16 },
  aiBlockTitle:   { fontSize:13, fontWeight:'700', color:'#A78BFA', marginBottom:8 },
  aiBlockTxt:     { fontSize:12, color:'#8A9BB0', lineHeight:18, marginBottom:10 },
  aiBlockRow:     { flexDirection:'row', justifyContent:'space-between' },
  aiBlockLbl:     { fontSize:11, color:'#5A7080' },
  aiBlockVal:     { fontSize:11, fontWeight:'700' },
  stopBtn:        { backgroundColor:'rgba(255,71,87,0.15)', borderWidth:1, borderColor:'rgba(255,71,87,0.4)', borderRadius:12, padding:14, alignItems:'center', marginBottom:8 },
  stopBtnTxt:     { fontSize:13, fontWeight:'700', color:'#FF4757', letterSpacing:0.5 },
  viewCamBtn:     { backgroundColor:'rgba(0,212,255,0.1)', borderWidth:1, borderColor:'rgba(0,212,255,0.25)', borderRadius:12, padding:14, alignItems:'center', marginBottom:8 },
  viewCamTxt:     { fontSize:13, fontWeight:'600', color:'#00D4FF' },
  dismissAllBtn:  { backgroundColor:'#141A22', borderRadius:12, padding:14, alignItems:'center' },
  dismissAllTxt:  { fontSize:13, color:'#5A7080' },
});

// ── STOP ALARM STYLES ──────────────────────────────
const st = StyleSheet.create({
  overlay:    { flex:1, backgroundColor:'rgba(0,0,0,0.9)', alignItems:'center', justifyContent:'center', padding:24 },
  box:        { backgroundColor:'#0E1318', borderRadius:20, padding:24, width:'100%', borderWidth:1, borderColor:'rgba(255,71,87,0.3)', alignItems:'center' },
  title:      { fontSize:20, fontWeight:'800', color:'#E8F0F8', marginBottom:6 },
  sub:        { fontSize:13, color:'#5A7080', marginBottom:24, textAlign:'center' },
  dotsRow:    { flexDirection:'row', gap:12, marginBottom:24 },
  dot:        { width:14, height:14, borderRadius:7, backgroundColor:'#1E2B38', borderWidth:1, borderColor:'#3A5060' },
  dotFilled:  { backgroundColor:'#00D4FF', borderColor:'#00D4FF' },
  keypad:     { flexDirection:'row', flexWrap:'wrap', gap:10, width:'100%', marginBottom:16 },
  key:        { width:'30%', aspectRatio:1.6, backgroundColor:'#141A22', borderRadius:12, alignItems:'center', justifyContent:'center', borderWidth:1, borderColor:'#1E2B38' },
  keyTxt:     { fontSize:18, fontWeight:'600', color:'#E8F0F8' },
  cancelBtn:  { padding:12 },
  cancelTxt:  { fontSize:13, color:'#5A7080' },
});