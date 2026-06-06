import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  StatusBar, Modal, RefreshControl, Animated, Switch
} from 'react-native';
import { useState, useEffect, useRef } from 'react';
import { router } from 'expo-router';

// ── TYPES ──────────────────────────────────────────
type SecurityMode = 'ARMED' | 'DISARMED' | 'HOME' | 'AWAY' | 'NIGHT' | 'PANIC';

interface Device {
  id: number;
  name: string;
  type: 'camera' | 'sensor' | 'lock' | 'alarm';
  location: string;
  isOnline: boolean;
  isActive: boolean;
  battery?: number;
  iotId: string;
}

// ── MOCK DATA ──────────────────────────────────────
const DEVICES: Device[] = [
  { id:1, name:'Front Door Camera', type:'camera', location:'Entrance',    isOnline:true,  isActive:true,  battery:undefined, iotId:'CAM-001' },
  { id:2, name:'Backyard Camera',   type:'camera', location:'Outside',     isOnline:true,  isActive:true,  battery:undefined, iotId:'CAM-002' },
  { id:3, name:'Garage Camera',     type:'camera', location:'Garage',      isOnline:true,  isActive:true,  battery:undefined, iotId:'CAM-003' },
  { id:4, name:'Staircase Camera',  type:'camera', location:'Inside',      isOnline:false, isActive:false, battery:undefined, iotId:'CAM-006' },
  { id:5, name:'Front Door Sensor', type:'sensor', location:'Entrance',    isOnline:true,  isActive:true,  battery:85,        iotId:'SNS-001' },
  { id:6, name:'Backyard Sensor',   type:'sensor', location:'Outside',     isOnline:true,  isActive:true,  battery:62,        iotId:'SNS-002' },
  { id:7, name:'Side Gate Sensor',  type:'sensor', location:'Side Gate',   isOnline:true,  isActive:true,  battery:12,        iotId:'SNS-003' },
  { id:8, name:'Front Door Lock',   type:'lock',   location:'Entrance',    isOnline:true,  isActive:true,  battery:91,        iotId:'LCK-001' },
  { id:9, name:'Main Alarm',        type:'alarm',  location:'Living Room', isOnline:true,  isActive:false, battery:undefined, iotId:'ALM-001' },
];

// ── HELPERS ────────────────────────────────────────
const modeConfig: Record<SecurityMode, {
  color: string; bg: string; icon: string;
  label: string; desc: string;
}> = {
  ARMED:    { color:'#00E5A0', bg:'#0D1F0A', icon:'🛡️', label:'Armed',    desc:'Full protection — all sensors active' },
  DISARMED: { color:'#00D4FF', bg:'#0D1520', icon:'🔓', label:'Disarmed', desc:'System off — no alerts will be sent' },
  HOME:     { color:'#FFA500', bg:'#1A0E00', icon:'🏠', label:'Home',     desc:'Inside sensors off — perimeter active' },
  AWAY:     { color:'#00D4FF', bg:'#0D1520', icon:'✈️', label:'Away',     desc:'Full protection + AI face detection' },
  NIGHT:    { color:'#A78BFA', bg:'#0F0D1A', icon:'🌙', label:'Night',    desc:'Perimeter only — indoor sensors off' },
  PANIC:    { color:'#FF4757', bg:'#1F0A0A', icon:'🚨', label:'Panic',    desc:'EMERGENCY — ARC Agent notified now' },
};

const typeIcon: Record<string, string> = {
  camera: '📹',
  sensor: '📡',
  lock:   '🔒',
  alarm:  '🔔',
};

// ── PIN MODAL ──────────────────────────────────────
function PinModal({
  visible, title, sub, onClose, onConfirm
}: {
  visible: boolean; title: string; sub: string;
  onClose: () => void; onConfirm: () => void;
}) {
  const [pin, setPin] = useState('');
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const digits = ['1','2','3','4','5','6','7','8','9','⌫','0','✓'];

  function shake() {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10,  duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 6,   duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0,   duration: 60, useNativeDriver: true }),
    ]).start();
  }

  function press(d: string) {
    if (d === '⌫') { setPin(p => p.slice(0, -1)); return; }
    if (d === '✓') {
      if (pin.length < 4) { shake(); return; }
      onConfirm();
      setPin('');
      return;
    }
    if (pin.length < 6) setPin(p => p + d);
  }

  return (
    <Modal visible={visible} animationType="fade" transparent>
      <View style={p.overlay}>
        <View style={p.box}>
          <Text style={p.title}>{title}</Text>
          <Text style={p.sub}>{sub}</Text>
          {/* PIN dots */}
          <Animated.View style={[p.dotsRow, { transform: [{ translateX: shakeAnim }] }]}>
            {[0,1,2,3,4,5].map(i => (
              <View key={i} style={[p.dot, i < pin.length && p.dotFilled]} />
            ))}
          </Animated.View>
          {/* Keypad */}
          <View style={p.keypad}>
            {digits.map((d, i) => (
              <TouchableOpacity
                key={i}
                style={[
                  p.key,
                  d === '✓' && { backgroundColor:'#00E5A0' },
                  d === '⌫' && { backgroundColor:'#1E2B38' },
                ]}
                onPress={() => press(d)}
                activeOpacity={0.7}
              >
                <Text style={[p.keyTxt, d === '✓' && { color:'#000', fontWeight:'800' }]}>
                  {d}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity style={p.cancelBtn} onPress={() => { setPin(''); onClose(); }}>
            <Text style={p.cancelTxt}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

// ── MODE CARD ──────────────────────────────────────
function ModeCard({
  mode, current, onPress
}: {
  mode: SecurityMode; current: SecurityMode; onPress: () => void;
}) {
  const cfg      = modeConfig[mode];
  const isActive = current === mode;
  return (
    <TouchableOpacity
      style={[
        ms.modeCard,
        { borderColor: isActive ? cfg.color : '#1E2B38',
          backgroundColor: isActive ? cfg.color + '18' : '#0E1318' }
      ]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      {isActive && <View style={[ms.modeActiveDot, { backgroundColor: cfg.color }]} />}
      <Text style={ms.modeIcon}>{cfg.icon}</Text>
      <Text style={[ms.modeLabel, isActive && { color: cfg.color }]}>{cfg.label}</Text>
      <Text style={ms.modeDesc} numberOfLines={2}>{cfg.desc}</Text>
    </TouchableOpacity>
  );
}

// ── DEVICE ROW ─────────────────────────────────────
function DeviceRow({
  device, onToggle
}: {
  device: Device; onToggle: (id: number, val: boolean) => void;
}) {
  const batteryColor =
    !device.battery ? '#5A7080' :
    device.battery > 50 ? '#00E5A0' :
    device.battery > 20 ? '#FFA500' : '#FF4757';

  return (
    <View style={[
      dv.row,
      !device.isOnline && { opacity: 0.5 }
    ]}>
      <View style={[dv.iconBox, { backgroundColor: device.isOnline ? '#0D1F0A' : '#141A22' }]}>
        <Text style={dv.icon}>{typeIcon[device.type]}</Text>
      </View>
      <View style={dv.body}>
        <Text style={dv.name}>{device.name}</Text>
        <View style={dv.metaRow}>
          <Text style={dv.meta}>📍 {device.location}</Text>
          <Text style={[dv.meta, { color: device.isOnline ? '#00E5A0' : '#FF4757' }]}>
            {device.isOnline ? '● Online' : '● Offline'}
          </Text>
          {device.battery !== undefined && (
            <Text style={[dv.meta, { color: batteryColor }]}>
              🔋 {device.battery}%
            </Text>
          )}
        </View>
        <Text style={dv.iotId}>🔌 {device.iotId}</Text>
      </View>
      <Switch
        value={device.isActive}
        onValueChange={val => onToggle(device.id, val)}
        trackColor={{ false: '#1E2B38', true: '#00E5A044' }}
        thumbColor={device.isActive ? '#00E5A0' : '#3A5060'}
        disabled={!device.isOnline}
      />
    </View>
  );
}

// ── MAIN SCREEN ────────────────────────────────────
export default function ManageScreen() {
  const [mode, setMode]             = useState<SecurityMode>('ARMED');
  const [pendingMode, setPending]   = useState<SecurityMode | null>(null);
  const [devices, setDevices]       = useState<Device[]>(DEVICES);
  const [pinVisible, setPin]        = useState(false);
  const [pinAction, setPinAction]   = useState<'deactivate' | 'mode'>('deactivate');
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab]               = useState<'control' | 'devices'>('control');
  const pulseAnim                   = useRef(new Animated.Value(1)).current;
  const cfg                         = modeConfig[mode];

  // Pulse for PANIC mode
  useEffect(() => {
    if (mode !== 'PANIC') return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue:1.02, duration:400, useNativeDriver:true }),
        Animated.timing(pulseAnim, { toValue:1,    duration:400, useNativeDriver:true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [mode]);

  async function onRefresh() {
    setRefreshing(true);
    // TODO: fetch from Django API
    // const status = await getHomeStatus();
    // const devs   = await getDevices();
    await new Promise(r => setTimeout(r, 1200));
    setRefreshing(false);
  }

  function handleActivate() {
    // No PIN needed to ARM
    setMode('ARMED');
  }

  function handleDeactivate() {
    setPinAction('deactivate');
    setPin(true);
  }

  function handleModePress(m: SecurityMode) {
    if (m === 'DISARMED' || m === 'PANIC') {
      setPendingMode(m);
      setPinAction('mode');
      setPin(true);
    } else {
      setMode(m);
    }
  }

  function onPinConfirm() {
    setPin(false);
    if (pinAction === 'deactivate') {
      setMode('DISARMED');
    } else if (pinAction === 'mode' && pendingMode) {
      setMode(pendingMode);
      setPendingMode(null);
    }
  }

  function toggleDevice(id: number, val: boolean) {
    setDevices(prev =>
      prev.map(d => d.id === id ? { ...d, isActive: val } : d)
    );
    // TODO: call Django API
    // await toggleDevice(id, val);
  }

  const onlineCount  = devices.filter(d => d.isOnline).length;
  const activeCount  = devices.filter(d => d.isActive).length;
  const lowBattery   = devices.filter(d => d.battery !== undefined && d.battery < 20);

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
            <Text style={s.headerSub}>IOT Control Panel</Text>
            <Text style={s.headerTitle}>Manage System</Text>
          </View>
          <View style={[s.modePill, { backgroundColor: cfg.color + '22', borderColor: cfg.color + '55' }]}>
            <Text style={[s.modePillTxt, { color: cfg.color }]}>{cfg.icon} {mode}</Text>
          </View>
        </View>
        {/* IOT Badge */}
        <View style={s.apiRow}>
          <View style={s.apiBadge}>
            <Text style={s.apiBadgeTxt}>🔌 IOT API — CONNECTED</Text>
          </View>
          <View style={[s.apiBadge, s.apiBadgeAI]}>
            <Text style={[s.apiBadgeTxt, { color:'#A78BFA' }]}>🤖 AI — ACTIVE</Text>
          </View>
        </View>
        {/* Tabs */}
        <View style={s.tabRow}>
          <TouchableOpacity
            style={[s.tabBtn, tab === 'control' && s.tabBtnActive]}
            onPress={() => setTab('control')}
          >
            <Text style={[s.tabTxt, tab === 'control' && s.tabTxtActive]}>⚙️ Control</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[s.tabBtn, tab === 'devices' && s.tabBtnActive]}
            onPress={() => setTab('devices')}
          >
            <Text style={[s.tabTxt, tab === 'devices' && s.tabTxtActive]}>
              🔌 Devices ({onlineCount}/{devices.length})
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#00D4FF" />
        }
      >
        <View style={s.body}>

          {tab === 'control' && (
            <>
              {/* ── STATUS CARD ── */}
              <Animated.View style={[
                s.statusCard,
                { borderColor: cfg.color + '55', backgroundColor: cfg.bg },
                mode === 'PANIC' && { transform: [{ scale: pulseAnim }] }
              ]}>
                <View style={s.statusTop}>
                  <View>
                    <Text style={[s.statusMain, { color: cfg.color }]}>
                      {cfg.icon} {mode}
                    </Text>
                    <Text style={s.statusDesc}>{cfg.desc}</Text>
                  </View>
                  <View style={[s.statusBadge, { backgroundColor: cfg.color + '22', borderColor: cfg.color + '44' }]}>
                    <Text style={[s.statusBadgeTxt, { color: cfg.color }]}>ACTIVE</Text>
                  </View>
                </View>
                <View style={s.progressBar}>
                  <View style={[s.progressFill, {
                    width: `${(onlineCount / devices.length) * 100}%` as any,
                    backgroundColor: cfg.color,
                  }]} />
                </View>
                <Text style={s.progressLbl}>
                  {onlineCount}/{devices.length} devices online · {activeCount} active
                </Text>
              </Animated.View>

              {/* ── MAIN ACTIONS ── */}
              <Text style={s.secTitle}>System Control</Text>
              <TouchableOpacity style={s.activateBtn} onPress={handleActivate} activeOpacity={0.85}>
                <Text style={s.activateTxt}>🟢  ACTIVATE SYSTEM</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.deactivateBtn} onPress={handleDeactivate} activeOpacity={0.85}>
                <Text style={s.deactivateTxt}>🔴  DEACTIVATE SYSTEM</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={s.alarmBtn}
                onPress={() => router.push('/(tabs)/alerts')}
                activeOpacity={0.85}
              >
                <Text style={s.alarmTxt}>🔕  Stop Alarm</Text>
              </TouchableOpacity>

              {/* ── SECURITY MODES ── */}
              <Text style={[s.secTitle, { marginTop: 8 }]}>Security Mode</Text>
              <View style={ms.modeGrid}>
                {(Object.keys(modeConfig) as SecurityMode[]).map(m => (
                  <ModeCard
                    key={m}
                    mode={m}
                    current={mode}
                    onPress={() => handleModePress(m)}
                  />
                ))}
              </View>

              {/* ── STATS GRID ── */}
              <Text style={[s.secTitle, { marginTop: 8 }]}>System Stats</Text>
              <View style={s.statsGrid}>
                <View style={s.statBox}>
                  <Text style={[s.statNum, { color:'#00E5A0' }]}>{onlineCount}</Text>
                  <Text style={s.statLbl}>Online</Text>
                </View>
                <View style={s.statBox}>
                  <Text style={[s.statNum, { color:'#00D4FF' }]}>{activeCount}</Text>
                  <Text style={s.statLbl}>Active</Text>
                </View>
                <View style={s.statBox}>
                  <Text style={[s.statNum, { color:'#FF4757' }]}>
                    {devices.filter(d => !d.isOnline).length}
                  </Text>
                  <Text style={s.statLbl}>Offline</Text>
                </View>
                <View style={s.statBox}>
                  <Text style={[s.statNum, { color:'#FFA500' }]}>{lowBattery.length}</Text>
                  <Text style={s.statLbl}>Low Battery</Text>
                </View>
              </View>

              {/* ── LOW BATTERY WARNING ── */}
              {lowBattery.length > 0 && (
                <View style={s.batteryWarn}>
                  <Text style={s.batteryWarnTxt}>
                    🔋 {lowBattery.length} device{lowBattery.length > 1 ? 's' : ''} low battery:{' '}
                    {lowBattery.map(d => d.name).join(', ')}
                  </Text>
                </View>
              )}
            </>
          )}

          {tab === 'devices' && (
            <>
              {/* ── DEVICE LIST ── */}
              <Text style={s.secTitle}>Cameras</Text>
              {devices.filter(d => d.type === 'camera').map(d => (
                <DeviceRow key={d.id} device={d} onToggle={toggleDevice} />
              ))}

              <Text style={[s.secTitle, { marginTop: 8 }]}>Sensors</Text>
              {devices.filter(d => d.type === 'sensor').map(d => (
                <DeviceRow key={d.id} device={d} onToggle={toggleDevice} />
              ))}

              <Text style={[s.secTitle, { marginTop: 8 }]}>Locks & Alarms</Text>
              {devices.filter(d => d.type === 'lock' || d.type === 'alarm').map(d => (
                <DeviceRow key={d.id} device={d} onToggle={toggleDevice} />
              ))}
            </>
          )}

          <View style={{ height: 20 }} />
        </View>
      </ScrollView>

      {/* ── PIN MODAL ── */}
      <PinModal
        visible={pinVisible}
        title={pinAction === 'deactivate' ? '🔴 Deactivate System' : `${modeConfig[pendingMode ?? 'DISARMED'].icon} ${pendingMode} Mode`}
        sub="Enter your security PIN to confirm"
        onClose={() => setPin(false)}
        onConfirm={onPinConfirm}
      />
    </View>
  );
}

// ── STYLES ─────────────────────────────────────────
const s = StyleSheet.create({
  container:      { flex:1, backgroundColor:'#080C10' },
  header:         { paddingTop:50, paddingHorizontal:16, paddingBottom:12, backgroundColor:'#0D1520' },
  headerRow:      { flexDirection:'row', alignItems:'center', gap:10, marginBottom:12 },
  backBtn:        { width:34, height:34, borderRadius:10, backgroundColor:'#0E1318', borderWidth:1, borderColor:'#1E2B38', alignItems:'center', justifyContent:'center' },
  backTxt:        { color:'#5A7080', fontSize:18 },
  headerSub:      { fontSize:11, color:'#5A7080' },
  headerTitle:    { fontSize:18, fontWeight:'700', color:'#E8F0F8' },
  modePill:       { marginLeft:'auto', borderRadius:20, borderWidth:1, paddingHorizontal:10, paddingVertical:5 },
  modePillTxt:    { fontSize:11, fontWeight:'700', letterSpacing:0.5 },
  apiRow:         { flexDirection:'row', gap:8, marginBottom:12 },
  apiBadge:       { flex:1, backgroundColor:'rgba(0,229,160,0.08)', borderWidth:1, borderColor:'rgba(0,229,160,0.2)', borderRadius:8, padding:7, alignItems:'center' },
  apiBadgeAI:     { backgroundColor:'rgba(167,139,250,0.08)', borderColor:'rgba(167,139,250,0.2)' },
  apiBadgeTxt:    { fontSize:9, fontWeight:'700', color:'#00E5A0', letterSpacing:0.5 },
  tabRow:         { flexDirection:'row', gap:6 },
  tabBtn:         { flex:1, padding:9, borderRadius:10, backgroundColor:'#0E1318', borderWidth:1, borderColor:'#1E2B38', alignItems:'center' },
  tabBtnActive:   { backgroundColor:'#00D4FF22', borderColor:'#00D4FF55' },
  tabTxt:         { fontSize:12, color:'#5A7080', fontWeight:'500' },
  tabTxtActive:   { color:'#00D4FF', fontWeight:'700' },
  body:           { padding:14 },
  statusCard:     { borderRadius:16, padding:16, marginBottom:14, borderWidth:1.5, overflow:'hidden' },
  statusTop:      { flexDirection:'row', justifyContent:'space-between', alignItems:'flex-start', marginBottom:12 },
  statusMain:     { fontSize:26, fontWeight:'800', letterSpacing:-0.5 },
  statusDesc:     { fontSize:11, color:'#5A7080', marginTop:3, maxWidth:180 },
  statusBadge:    { borderRadius:8, borderWidth:1, paddingHorizontal:8, paddingVertical:4 },
  statusBadgeTxt: { fontSize:9, fontWeight:'700', letterSpacing:1 },
  progressBar:    { height:3, backgroundColor:'#1E2B38', borderRadius:2, marginBottom:6 },
  progressFill:   { height:'100%', borderRadius:2 },
  progressLbl:    { fontSize:10, color:'#5A7080' },
  secTitle:       { fontSize:11, fontWeight:'600', color:'#5A7080', letterSpacing:1, textTransform:'uppercase', marginBottom:10 },
  activateBtn:    { backgroundColor:'rgba(0,229,160,0.12)', borderWidth:1.5, borderColor:'rgba(0,229,160,0.35)', borderRadius:12, padding:15, alignItems:'center', marginBottom:8 },
  activateTxt:    { fontSize:14, fontWeight:'700', color:'#00E5A0', letterSpacing:0.5 },
  deactivateBtn:  { backgroundColor:'rgba(255,71,87,0.12)', borderWidth:1.5, borderColor:'rgba(255,71,87,0.35)', borderRadius:12, padding:15, alignItems:'center', marginBottom:8 },
  deactivateTxt:  { fontSize:14, fontWeight:'700', color:'#FF4757', letterSpacing:0.5 },
  alarmBtn:       { backgroundColor:'#141A22', borderWidth:1, borderColor:'#1E2B38', borderRadius:12, padding:15, alignItems:'center', marginBottom:8 },
  alarmTxt:       { fontSize:14, fontWeight:'600', color:'#5A7080' },
  statsGrid:      { flexDirection:'row', gap:6, marginBottom:12 },
  statBox:        { flex:1, backgroundColor:'#0E1318', borderWidth:1, borderColor:'#1E2B38', borderRadius:12, padding:10, alignItems:'center' },
  statNum:        { fontSize:20, fontWeight:'700' },
  statLbl:        { fontSize:9, color:'#5A7080', marginTop:2, textAlign:'center' },
  batteryWarn:    { backgroundColor:'rgba(255,165,0,0.1)', borderWidth:1, borderColor:'rgba(255,165,0,0.3)', borderRadius:10, padding:12, marginBottom:8 },
  batteryWarnTxt: { fontSize:12, color:'#FFA500', fontWeight:'500', lineHeight:18 },
});

// ── MODE CARD STYLES ───────────────────────────────
const ms = StyleSheet.create({
  modeGrid:      { flexDirection:'row', flexWrap:'wrap', gap:8, marginBottom:8 },
  modeCard:      { width:'31%', backgroundColor:'#0E1318', borderWidth:1.5, borderRadius:14, padding:12, alignItems:'center', position:'relative' },
  modeActiveDot: { position:'absolute', top:8, right:8, width:8, height:8, borderRadius:4 },
  modeIcon:      { fontSize:22, marginBottom:6 },
  modeLabel:     { fontSize:12, fontWeight:'700', color:'#E8F0F8', marginBottom:4 },
  modeDesc:      { fontSize:9, color:'#5A7080', textAlign:'center', lineHeight:13 },
});

// ── DEVICE ROW STYLES ──────────────────────────────
const dv = StyleSheet.create({
  row:     { flexDirection:'row', alignItems:'center', gap:12, backgroundColor:'#0E1318', borderWidth:1, borderColor:'#1E2B38', borderRadius:14, padding:12, marginBottom:8 },
  iconBox: { width:40, height:40, borderRadius:10, alignItems:'center', justifyContent:'center' },
  icon:    { fontSize:18 },
  body:    { flex:1 },
  name:    { fontSize:13, fontWeight:'600', color:'#E8F0F8', marginBottom:3 },
  metaRow: { flexDirection:'row', gap:8, flexWrap:'wrap', marginBottom:2 },
  meta:    { fontSize:10, color:'#5A7080' },
  iotId:   { fontSize:9, color:'#3A5060', fontFamily:'monospace' },
});

// ── PIN MODAL STYLES ───────────────────────────────
const p = StyleSheet.create({
  overlay:   { flex:1, backgroundColor:'rgba(0,0,0,0.9)', alignItems:'center', justifyContent:'center', padding:24 },
  box:       { backgroundColor:'#0E1318', borderRadius:20, padding:24, width:'100%', borderWidth:1, borderColor:'rgba(0,212,255,0.2)', alignItems:'center' },
  title:     { fontSize:18, fontWeight:'800', color:'#E8F0F8', marginBottom:6 },
  sub:       { fontSize:13, color:'#5A7080', marginBottom:24, textAlign:'center' },
  dotsRow:   { flexDirection:'row', gap:12, marginBottom:24 },
  dot:       { width:14, height:14, borderRadius:7, backgroundColor:'#1E2B38', borderWidth:1, borderColor:'#3A5060' },
  dotFilled: { backgroundColor:'#00D4FF', borderColor:'#00D4FF' },
  keypad:    { flexDirection:'row', flexWrap:'wrap', gap:10, width:'100%', marginBottom:16 },
  key:       { width:'30%', aspectRatio:1.6, backgroundColor:'#141A22', borderRadius:12, alignItems:'center', justifyContent:'center', borderWidth:1, borderColor:'#1E2B38' },
  keyTxt:    { fontSize:18, fontWeight:'600', color:'#E8F0F8' },
  cancelBtn: { padding:12 },
  cancelTxt: { fontSize:13, color:'#5A7080' },
});