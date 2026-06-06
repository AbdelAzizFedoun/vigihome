import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  StatusBar, Modal, RefreshControl, TextInput, Animated
} from 'react-native';
import { useState, useRef } from 'react';
import { router } from 'expo-router';

// ── TYPES ──────────────────────────────────────────
type ComplaintStatus   = 'open' | 'inprogress' | 'resolved' | 'escalated';
type ComplaintPriority = 'urgent' | 'high' | 'medium' | 'low';

interface Complaint {
  id: number;
  clientName: string;
  homeId: string;
  phone: string;
  message: string;
  status: ComplaintStatus;
  priority: ComplaintPriority;
  time: string;
  cameraId?: string;
  location?: string;
  notes?: string;
}

// ── MOCK DATA ──────────────────────────────────────
const COMPLAINTS: Complaint[] = [
  {
    id: 1,
    clientName: 'Fedoun Abdel-Aziz',
    homeId: 'HOME-001',
    phone: '+237 699 123 456',
    message: 'Alarm keeps triggering falsely every hour. Cannot sleep. Please investigate immediately.',
    status: 'open',
    priority: 'urgent',
    time: '5m',
    cameraId: 'CAM-001',
    location: 'Front Door',
  },
  {
    id: 2,
    clientName: 'Marie Ngo',
    homeId: 'HOME-007',
    phone: '+237 677 234 567',
    message: 'Camera 3 offline for 2 days. Need urgent repair. I feel unsafe without it.',
    status: 'inprogress',
    priority: 'high',
    time: '2h',
    cameraId: 'CAM-003',
    location: 'Garage',
    notes: 'Technician dispatched — ETA 3pm',
  },
  {
    id: 3,
    clientName: 'Jean Paul Mbarga',
    homeId: 'HOME-012',
    phone: '+237 655 345 678',
    message: 'App notifications delayed 10+ minutes. Missing real-time security alerts.',
    status: 'open',
    priority: 'medium',
    time: '5h',
  },
  {
    id: 4,
    clientName: 'Amina Bello',
    homeId: 'HOME-003',
    phone: '+237 699 456 789',
    message: 'Sensor battery died — no replacement was sent after I reported it last week.',
    status: 'escalated',
    priority: 'high',
    time: '1d',
    location: 'Side Gate',
    notes: 'Escalated to senior technician',
  },
  {
    id: 5,
    clientName: 'Kouam Thierry',
    homeId: 'HOME-019',
    phone: '+237 677 567 890',
    message: 'Everything working perfectly! Very happy with the system. Great service.',
    status: 'resolved',
    priority: 'low',
    time: '2d',
  },
];

// ── HELPERS ────────────────────────────────────────
const priorityColor: Record<ComplaintPriority, string> = {
  urgent: '#FF4757',
  high:   '#FFA500',
  medium: '#00D4FF',
  low:    '#00E5A0',
};

const statusConfig: Record<ComplaintStatus, { label: string; color: string; bg: string }> = {
  open:       { label: 'OPEN',        color: '#FF4757', bg: 'rgba(255,71,87,0.12)'   },
  inprogress: { label: 'IN PROGRESS', color: '#FFA500', bg: 'rgba(255,165,0,0.12)'   },
  resolved:   { label: 'RESOLVED',    color: '#00E5A0', bg: 'rgba(0,229,160,0.12)'   },
  escalated:  { label: 'ESCALATED',   color: '#A78BFA', bg: 'rgba(167,139,250,0.12)' },
};

// ── COMPLAINT CARD ─────────────────────────────────
function ComplaintCard({
  item, onPress
}: {
  item: Complaint; onPress: () => void;
}) {
  const pColor = priorityColor[item.priority];
  const sCfg   = statusConfig[item.status];
  const slideAnim = useRef(new Animated.Value(1)).current;

  return (
    <TouchableOpacity
      style={[
        cc.card,
        { borderLeftColor: pColor, borderLeftWidth: 3 },
        item.status === 'open' && { backgroundColor: pColor + '08' },
      ]}
      onPress={onPress}
      activeOpacity={0.85}
    >
      {/* Top row */}
      <View style={cc.topRow}>
        <View style={cc.clientInfo}>
          <View style={[cc.avatar, { backgroundColor: pColor + '22' }]}>
            <Text style={[cc.avatarTxt, { color: pColor }]}>
              {item.clientName.charAt(0)}
            </Text>
          </View>
          <View>
            <Text style={cc.clientName}>{item.clientName}</Text>
            <Text style={cc.homeId}>🏠 {item.homeId} · {item.time} ago</Text>
          </View>
        </View>
        <View style={[cc.statusBadge, { backgroundColor: sCfg.bg, borderColor: sCfg.color + '44' }]}>
          <Text style={[cc.statusTxt, { color: sCfg.color }]}>{sCfg.label}</Text>
        </View>
      </View>

      {/* Message */}
      <Text style={cc.message} numberOfLines={2}>{item.message}</Text>

      {/* Meta */}
      <View style={cc.metaRow}>
        {item.cameraId && <Text style={cc.meta}>📹 {item.cameraId}</Text>}
        {item.location  && <Text style={cc.meta}>📍 {item.location}</Text>}
        <View style={[cc.priorityBadge, { backgroundColor: pColor + '22' }]}>
          <Text style={[cc.priorityTxt, { color: pColor }]}>
            {item.priority.toUpperCase()}
          </Text>
        </View>
      </View>

      {/* Notes */}
      {item.notes && (
        <View style={cc.notesRow}>
          <Text style={cc.notesTxt}>📝 {item.notes}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

// ── COMPLAINT DETAIL MODAL ─────────────────────────
function ComplaintModal({
  item, visible, onClose,
  onResolve, onEscalate, onSendAlert
}: {
  item: Complaint | null; visible: boolean; onClose: () => void;
  onResolve: (id: number) => void;
  onEscalate: (id: number) => void;
  onSendAlert: (item: Complaint) => void;
}) {
  const [note, setNote] = useState('');
  if (!item) return null;
  const pColor = priorityColor[item.priority];
  const sCfg   = statusConfig[item.status];

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={cm.overlay}>
        <View style={cm.sheet}>
          {/* Header */}
          <View style={[cm.header, { borderBottomColor: pColor + '33' }]}>
            <View style={cm.headerLeft}>
              <View style={[cm.avatar, { backgroundColor: pColor + '22' }]}>
                <Text style={[cm.avatarTxt, { color: pColor }]}>
                  {item.clientName.charAt(0)}
                </Text>
              </View>
              <View>
                <Text style={cm.name}>{item.clientName}</Text>
                <Text style={cm.homeid}>🏠 {item.homeId}</Text>
              </View>
            </View>
            <TouchableOpacity style={cm.closeBtn} onPress={onClose}>
              <Text style={cm.closeTxt}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={cm.body}>
            {/* Status + Priority */}
            <View style={cm.badgeRow}>
              <View style={[cm.badge, { backgroundColor: sCfg.bg, borderColor: sCfg.color + '44' }]}>
                <Text style={[cm.badgeTxt, { color: sCfg.color }]}>{sCfg.label}</Text>
              </View>
              <View style={[cm.badge, { backgroundColor: pColor + '22', borderColor: pColor + '44' }]}>
                <Text style={[cm.badgeTxt, { color: pColor }]}>{item.priority.toUpperCase()}</Text>
              </View>
              <Text style={cm.time}>{item.time} ago</Text>
            </View>

            {/* Message */}
            <View style={cm.messageBox}>
              <Text style={cm.messageLabel}>Client Message</Text>
              <Text style={cm.messageText}>{item.message}</Text>
            </View>

            {/* Details grid */}
            <View style={cm.detailGrid}>
              <View style={cm.detailBox}>
                <Text style={cm.detailLbl}>Phone</Text>
                <Text style={cm.detailVal}>{item.phone}</Text>
              </View>
              <View style={cm.detailBox}>
                <Text style={cm.detailLbl}>Home ID</Text>
                <Text style={cm.detailVal}>{item.homeId}</Text>
              </View>
              {item.cameraId && (
                <View style={cm.detailBox}>
                  <Text style={cm.detailLbl}>Camera</Text>
                  <Text style={cm.detailVal}>{item.cameraId}</Text>
                </View>
              )}
              {item.location && (
                <View style={cm.detailBox}>
                  <Text style={cm.detailLbl}>Location</Text>
                  <Text style={cm.detailVal}>{item.location}</Text>
                </View>
              )}
            </View>

            {/* Notes */}
            {item.notes && (
              <View style={cm.existingNote}>
                <Text style={cm.existingNoteLbl}>📝 Agent Notes</Text>
                <Text style={cm.existingNoteTxt}>{item.notes}</Text>
              </View>
            )}

            {/* Add note */}
            <Text style={cm.addNoteLbl}>Add Note</Text>
            <TextInput
              style={cm.noteInput}
              placeholder="Write a note about this complaint..."
              placeholderTextColor="#3A5060"
              value={note}
              onChangeText={setNote}
              multiline
              numberOfLines={3}
            />

            {/* Actions */}
            <View style={cm.actGrid}>
              <TouchableOpacity
                style={cm.actBtn}
                onPress={() => { onSendAlert(item); onClose(); }}
              >
                <Text style={cm.actIcon}>🚨</Text>
                <Text style={[cm.actTxt, { color: '#FF4757' }]}>Send Alert</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={cm.actBtn}
                onPress={() => onClose()}
              >
                <Text style={cm.actIcon}>📞</Text>
                <Text style={[cm.actTxt, { color: '#00D4FF' }]}>Call Client</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={cm.actBtn}
                onPress={() => { onEscalate(item.id); onClose(); }}
              >
                <Text style={cm.actIcon}>⬆️</Text>
                <Text style={[cm.actTxt, { color: '#A78BFA' }]}>Escalate</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={cm.actBtn}
                onPress={() => { onResolve(item.id); onClose(); }}
              >
                <Text style={cm.actIcon}>✅</Text>
                <Text style={[cm.actTxt, { color: '#00E5A0' }]}>Resolve</Text>
              </TouchableOpacity>
            </View>

            <View style={{ height: 20 }} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

// ── MAIN SCREEN ────────────────────────────────────
export default function ComplaintsScreen() {
  const [complaints, setComplaints] = useState<Complaint[]>(COMPLAINTS);
  const [selected, setSelected]     = useState<Complaint | null>(null);
  const [modalVisible, setModal]    = useState(false);
  const [filter, setFilter]         = useState<'all' | 'open' | 'inprogress' | 'escalated' | 'resolved'>('all');
  const [refreshing, setRefreshing] = useState(false);

  const filtered = complaints.filter(c => {
    if (filter === 'all') return true;
    return c.status === filter;
  });

  const openCount     = complaints.filter(c => c.status === 'open').length;
  const urgentCount   = complaints.filter(c => c.priority === 'urgent').length;
  const resolvedCount = complaints.filter(c => c.status === 'resolved').length;

  async function onRefresh() {
    setRefreshing(true);
    // TODO: fetch from Django API
    await new Promise(r => setTimeout(r, 1200));
    setRefreshing(false);
  }

  function openComplaint(item: Complaint) {
    setSelected(item);
    setModal(true);
  }

  function resolveComplaint(id: number) {
    setComplaints(prev =>
      prev.map(c => c.id === id ? { ...c, status: 'resolved' } : c)
    );
  }

  function escalateComplaint(id: number) {
    setComplaints(prev =>
      prev.map(c => c.id === id ? { ...c, status: 'escalated' } : c)
    );
  }

  function goToSendAlert(item: Complaint) {
    // Navigate to send alert with prefilled client
    router.push({ pathname: '/(agent)/send', params: { clientName: item.clientName, homeId: item.homeId } });
  }

  return (
    <View style={s.container}>
      <StatusBar barStyle="light-content" backgroundColor="#080C10" />

      {/* ── HEADER ── */}
      <View style={s.header}>
        <View style={s.headerRow}>
          <View style={s.agentBadge}>
            <Text style={s.agentBadgeTxt}>👮 ARC AGENT</Text>
          </View>
          <View style={s.headerRight}>
            <TouchableOpacity
              style={s.sendAlertBtn}
              onPress={() => router.push('/(agent)/send')}
            >
              <Text style={s.sendAlertTxt}>🚨 Send Alert</Text>
            </TouchableOpacity>
          </View>
        </View>
        <Text style={s.headerTitle}>Client Complaints</Text>
        <Text style={s.headerSub}>Manage and resolve client security issues</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#A78BFA" />
        }
      >
        <View style={s.body}>

          {/* ── STATS ── */}
          <View style={s.statsRow}>
            <View style={s.statCard}>
              <Text style={[s.statNum, { color: '#FF4757' }]}>{openCount}</Text>
              <Text style={s.statLbl}>Open</Text>
            </View>
            <View style={s.statCard}>
              <Text style={[s.statNum, { color: '#FF4757' }]}>{urgentCount}</Text>
              <Text style={s.statLbl}>Urgent</Text>
            </View>
            <View style={s.statCard}>
              <Text style={[s.statNum, { color: '#A78BFA' }]}>
                {complaints.filter(c => c.status === 'escalated').length}
              </Text>
              <Text style={s.statLbl}>Escalated</Text>
            </View>
            <View style={s.statCard}>
              <Text style={[s.statNum, { color: '#00E5A0' }]}>{resolvedCount}</Text>
              <Text style={s.statLbl}>Resolved</Text>
            </View>
          </View>

          {/* ── URGENT BANNER ── */}
          {urgentCount > 0 && (
            <View style={s.urgentBanner}>
              <Text style={s.urgentTxt}>
                🚨 {urgentCount} urgent complaint{urgentCount > 1 ? 's' : ''} require immediate attention
              </Text>
            </View>
          )}

          {/* ── FILTERS ── */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.filterScroll}>
            {(['all','open','inprogress','escalated','resolved'] as const).map(f => (
              <TouchableOpacity
                key={f}
                style={[s.filterBtn, filter === f && s.filterBtnActive]}
                onPress={() => setFilter(f)}
              >
                <Text style={[s.filterTxt, filter === f && s.filterTxtActive]}>
                  {f === 'all'        ? `All (${complaints.length})` :
                   f === 'open'       ? `Open (${openCount})` :
                   f === 'inprogress' ? 'In Progress' :
                   f === 'escalated'  ? 'Escalated' : 'Resolved'}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* ── LIST ── */}
          {filtered.length === 0 ? (
            <View style={s.empty}>
              <Text style={s.emptyIcon}>✅</Text>
              <Text style={s.emptyTitle}>All clear!</Text>
              <Text style={s.emptySub}>No complaints in this category</Text>
            </View>
          ) : (
            filtered.map(item => (
              <ComplaintCard key={item.id} item={item} onPress={() => openComplaint(item)} />
            ))
          )}

          <View style={{ height: 20 }} />
        </View>
      </ScrollView>

      {/* ── BOTTOM NAV ── */}
      <View style={s.bnav}>
        <TouchableOpacity style={s.bnavItem}>
          <Text style={s.bnavIcon}>📋</Text>
          <Text style={[s.bnavLbl, { color: '#A78BFA' }]}>Cases</Text>
          <View style={s.bnavDot} />
        </TouchableOpacity>
        <TouchableOpacity style={s.bnavItem} onPress={() => router.push('/(agent)/send')}>
          <Text style={s.bnavIcon}>🚨</Text>
          <Text style={s.bnavLbl}>Send Alert</Text>
        </TouchableOpacity>
        <TouchableOpacity style={s.bnavItem}>
          <Text style={s.bnavIcon}>📊</Text>
          <Text style={s.bnavLbl}>Reports</Text>
        </TouchableOpacity>
        <TouchableOpacity style={s.bnavItem}>
          <Text style={s.bnavIcon}>⚙️</Text>
          <Text style={s.bnavLbl}>Settings</Text>
        </TouchableOpacity>
      </View>

      {/* ── MODAL ── */}
      <ComplaintModal
        item={selected}
        visible={modalVisible}
        onClose={() => setModal(false)}
        onResolve={resolveComplaint}
        onEscalate={escalateComplaint}
        onSendAlert={goToSendAlert}
      />
    </View>
  );
}

// ── STYLES ─────────────────────────────────────────
const s = StyleSheet.create({
  container:       { flex:1, backgroundColor:'#080C10' },
  header:          { paddingTop:50, paddingHorizontal:16, paddingBottom:14, backgroundColor:'#0D0D1A' },
  headerRow:       { flexDirection:'row', justifyContent:'space-between', alignItems:'center', marginBottom:12 },
  agentBadge:      { backgroundColor:'rgba(167,139,250,0.15)', borderWidth:1, borderColor:'rgba(167,139,250,0.3)', borderRadius:20, paddingHorizontal:12, paddingVertical:5 },
  agentBadgeTxt:   { fontSize:11, fontWeight:'700', color:'#A78BFA', letterSpacing:1 },
  headerRight:     {},
  sendAlertBtn:    { backgroundColor:'rgba(255,71,87,0.15)', borderWidth:1, borderColor:'rgba(255,71,87,0.35)', borderRadius:10, paddingHorizontal:12, paddingVertical:7 },
  sendAlertTxt:    { fontSize:12, fontWeight:'700', color:'#FF4757' },
  headerTitle:     { fontSize:22, fontWeight:'800', color:'#E8F0F8', marginBottom:3 },
  headerSub:       { fontSize:12, color:'#5A7080' },
  body:            { padding:14 },
  statsRow:        { flexDirection:'row', gap:6, marginBottom:12 },
  statCard:        { flex:1, backgroundColor:'#0E1318', borderWidth:1, borderColor:'#1E2B38', borderRadius:12, padding:10, alignItems:'center' },
  statNum:         { fontSize:18, fontWeight:'700' },
  statLbl:         { fontSize:9, color:'#5A7080', marginTop:2 },
  urgentBanner:    { backgroundColor:'rgba(255,71,87,0.1)', borderWidth:1, borderColor:'rgba(255,71,87,0.3)', borderRadius:10, padding:11, marginBottom:12 },
  urgentTxt:       { fontSize:12, color:'#FF4757', fontWeight:'600', textAlign:'center' },
  filterScroll:    { marginBottom:14 },
  filterBtn:       { paddingHorizontal:14, paddingVertical:7, borderRadius:20, borderWidth:1, borderColor:'#1E2B38', marginRight:8, backgroundColor:'#0E1318' },
  filterBtnActive: { backgroundColor:'#A78BFA', borderColor:'#A78BFA' },
  filterTxt:       { fontSize:12, color:'#5A7080', fontWeight:'500' },
  filterTxtActive: { color:'#000', fontWeight:'700' },
  empty:           { alignItems:'center', paddingVertical:48 },
  emptyIcon:       { fontSize:48, marginBottom:12 },
  emptyTitle:      { fontSize:16, fontWeight:'700', color:'#E8F0F8', marginBottom:4 },
  emptySub:        { fontSize:13, color:'#5A7080' },
  bnav:            { flexDirection:'row', backgroundColor:'#0E1318', borderTopWidth:1, borderTopColor:'#1E2B38', paddingVertical:8, paddingBottom:12 },
  bnavItem:        { flex:1, alignItems:'center', gap:3 },
  bnavIcon:        { fontSize:18 },
  bnavLbl:         { fontSize:9, color:'#5A7080', textTransform:'uppercase', letterSpacing:0.3 },
  bnavDot:         { width:4, height:4, borderRadius:2, backgroundColor:'#A78BFA', marginTop:1 },
});

const cc = StyleSheet.create({
  card:          { backgroundColor:'#0E1318', borderWidth:1, borderColor:'#1E2B38', borderRadius:14, padding:14, marginBottom:8, overflow:'hidden' },
  topRow:        { flexDirection:'row', justifyContent:'space-between', alignItems:'flex-start', marginBottom:10 },
  clientInfo:    { flexDirection:'row', alignItems:'center', gap:10, flex:1 },
  avatar:        { width:38, height:38, borderRadius:19, alignItems:'center', justifyContent:'center', flexShrink:0 },
  avatarTxt:     { fontSize:16, fontWeight:'700' },
  clientName:    { fontSize:13, fontWeight:'600', color:'#E8F0F8' },
  homeId:        { fontSize:10, color:'#5A7080', marginTop:1 },
  statusBadge:   { borderRadius:8, borderWidth:1, paddingHorizontal:8, paddingVertical:4, flexShrink:0 },
  statusTxt:     { fontSize:9, fontWeight:'700', letterSpacing:0.5 },
  message:       { fontSize:12, color:'#8A9BB0', lineHeight:18, marginBottom:8 },
  metaRow:       { flexDirection:'row', gap:8, alignItems:'center', flexWrap:'wrap' },
  meta:          { fontSize:10, color:'#3A5060' },
  priorityBadge: { borderRadius:6, paddingHorizontal:7, paddingVertical:2, marginLeft:'auto' },
  priorityTxt:   { fontSize:9, fontWeight:'700', letterSpacing:0.5 },
  notesRow:      { backgroundColor:'#141A22', borderRadius:8, padding:8, marginTop:8 },
  notesTxt:      { fontSize:11, color:'#5A7080', fontStyle:'italic' },
});

const cm = StyleSheet.create({
  overlay:          { flex:1, backgroundColor:'rgba(0,0,0,0.85)', justifyContent:'flex-end' },
  sheet:            { backgroundColor:'#0E1318', borderRadius:24, maxHeight:'90%', overflow:'hidden' },
  header:           { flexDirection:'row', justifyContent:'space-between', alignItems:'center', padding:16, borderBottomWidth:1 },
  headerLeft:       { flexDirection:'row', alignItems:'center', gap:12 },
  avatar:           { width:44, height:44, borderRadius:22, alignItems:'center', justifyContent:'center' },
  avatarTxt:        { fontSize:20, fontWeight:'700' },
  name:             { fontSize:16, fontWeight:'700', color:'#E8F0F8' },
  homeid:           { fontSize:11, color:'#5A7080', marginTop:1 },
  closeBtn:         { width:30, height:30, borderRadius:15, backgroundColor:'#141A22', alignItems:'center', justifyContent:'center' },
  closeTxt:         { color:'#5A7080', fontSize:14, fontWeight:'700' },
  body:             { padding:16 },
  badgeRow:         { flexDirection:'row', gap:8, alignItems:'center', marginBottom:14 },
  badge:            { borderRadius:8, borderWidth:1, paddingHorizontal:8, paddingVertical:4 },
  badgeTxt:         { fontSize:9, fontWeight:'700', letterSpacing:0.5 },
  time:             { fontSize:11, color:'#5A7080', marginLeft:'auto' },
  messageBox:       { backgroundColor:'#141A22', borderRadius:12, padding:12, marginBottom:14 },
  messageLabel:     { fontSize:10, color:'#5A7080', letterSpacing:1, textTransform:'uppercase', marginBottom:6 },
  messageText:      { fontSize:13, color:'#C8D4E0', lineHeight:20 },
  detailGrid:       { flexDirection:'row', flexWrap:'wrap', gap:8, marginBottom:14 },
  detailBox:        { width:'48%', backgroundColor:'#141A22', borderRadius:10, padding:10 },
  detailLbl:        { fontSize:10, color:'#5A7080', textTransform:'uppercase', letterSpacing:0.5, marginBottom:4 },
  detailVal:        { fontSize:13, fontWeight:'600', color:'#E8F0F8' },
  existingNote:     { backgroundColor:'rgba(167,139,250,0.08)', borderWidth:1, borderColor:'rgba(167,139,250,0.2)', borderRadius:10, padding:10, marginBottom:14 },
  existingNoteLbl:  { fontSize:10, color:'#A78BFA', marginBottom:4, fontWeight:'600' },
  existingNoteTxt:  { fontSize:12, color:'#8A9BB0', fontStyle:'italic' },
  addNoteLbl:       { fontSize:11, color:'#5A7080', letterSpacing:1, textTransform:'uppercase', marginBottom:8 },
  noteInput:        { backgroundColor:'#141A22', borderWidth:1, borderColor:'#1E2B38', borderRadius:10, padding:12, color:'#E8F0F8', fontSize:13, marginBottom:14, minHeight:80, textAlignVertical:'top' },
  actGrid:          { flexDirection:'row', gap:8 },
  actBtn:           { flex:1, backgroundColor:'#141A22', borderRadius:12, padding:12, alignItems:'center', gap:6, borderWidth:1, borderColor:'#1E2B38' },
  actIcon:          { fontSize:22 },
  actTxt:           { fontSize:10, fontWeight:'700', letterSpacing:0.3 },
});