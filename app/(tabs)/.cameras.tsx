import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  StatusBar, FlatList, Modal, Dimensions, RefreshControl
} from 'react-native';
import { useState, useEffect, useRef } from 'react';
import { router } from 'expo-router';

const { width: W } = Dimensions.get('window');

// ── TYPES ──────────────────────────────────────────
type CameraStatus = 'live' | 'offline' | 'recording';

interface Camera {
  id: number;
  name: string;
  location: string;
  status: CameraStatus;
  emoji: string;         // placeholder until real stream
  motionDetected: boolean;
  aiConfidence?: number;
  lastSeen: string;
  bg: string;
}

// ── MOCK DATA (replace with API) ───────────────────
const CAMERAS: Camera[] = [
  { id:1, name:'Front Door',   location:'Entrance',  status:'live',      emoji:'📹', motionDetected:true,  aiConfidence:94, lastSeen:'Now',   bg:'#0D1A2A' },
  { id:2, name:'Backyard',     location:'Outside',   status:'live',      emoji:'📹', motionDetected:true,  aiConfidence:71, lastSeen:'Now',   bg:'#1A0D2A' },
  { id:3, name:'Garage',       location:'Outside',   status:'recording', emoji:'📹', motionDetected:false, lastSeen:'Now',   bg:'#0D1A1A' },
  { id:4, name:'Living Room',  location:'Inside',    status:'live',      emoji:'📹', motionDetected:false, lastSeen:'2m',    bg:'#1A1A0D' },
  { id:5, name:'Side Gate',    location:'Outside',   status:'live',      emoji:'📹', motionDetected:false, lastSeen:'5m',    bg:'#1A0D0D' },
  { id:6, name:'Staircase',    location:'Inside',    status:'offline',   emoji:'📵', motionDetected:false, lastSeen:'2h',    bg:'#111' },
];

// ── STATUS BADGE ───────────────────────────────────
function StatusBadge({ status }: { status: CameraStatus }) {
  const map = {
    live:      { label: 'LIVE',      bg: '#FF4757', color: '#fff' },
    recording: { label: 'REC ●',    bg: '#FF4757', color: '#fff' },
    offline:   { label: 'OFFLINE',  bg: '#3A5060', color: '#8A9BB0' },
  };
  const { label, bg, color } = map[status];
  return (
    <View style={[sb.badge, { backgroundColor: bg }]}>
      <Text style={[sb.text, { color }]}>{label}</Text>
    </View>
  );
}
const sb = StyleSheet.create({
  badge: { borderRadius: 5, paddingHorizontal: 6, paddingVertical: 2 },
  text:  { fontSize: 8, fontWeight: '700', letterSpacing: 1 },
});

// ── CAMERA CARD (grid) ─────────────────────────────
function CameraCard({ cam, onPress }: { cam: Camera; onPress: () => void }) {
  return (
    <TouchableOpacity style={s.camCard} onPress={onPress} activeOpacity={0.85}>
      {/* Feed placeholder */}
      <View style={[s.camFeed, { backgroundColor: cam.bg }]}>
        <Text style={s.camEmoji}>{cam.emoji}</Text>
        {cam.motionDetected && (
          <View style={s.motionOverlay}>
            <Text style={s.motionText}>⚠ MOTION</Text>
          </View>
        )}
        <View style={s.camTopRow}>
          <StatusBadge status={cam.status} />
        </View>
        {/* Scan line for live cams */}
        {cam.status === 'live' && (
          <View style={s.scanStrip} />
        )}
      </View>
      <View style={s.camInfo}>
        <Text style={s.camName}>{cam.name}</Text>
        <Text style={s.camLoc}>{cam.location} · {cam.lastSeen}</Text>
        {cam.motionDetected && cam.aiConfidence && (
          <Text style={s.camAI}>🤖 AI {cam.aiConfidence}% confidence</Text>
        )}
      </View>
    </TouchableOpacity>
  );
}

// ── CAMERA DETAIL MODAL ────────────────────────────
function CameraModal({
  cam, visible, onClose
}: {
  cam: Camera | null; visible: boolean; onClose: () => void;
}) {
  if (!cam) return null;
  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={m.overlay}>
        <View style={m.sheet}>
          {/* Full feed */}
          <View style={[m.fullFeed, { backgroundColor: cam.bg }]}>
            <Text style={m.feedEmoji}>{cam.emoji}</Text>
            <View style={m.feedTopRow}>
              <StatusBadge status={cam.status} />
              {cam.motionDetected && (
                <View style={m.motionBadge}>
                  <Text style={m.motionBadgeText}>⚠ MOTION DETECTED</Text>
                </View>
              )}
            </View>
            {/* Scan animation strip */}
            {cam.status === 'live' && <View style={m.scanLine} />}
            {/* Close */}
            <TouchableOpacity style={m.closeBtn} onPress={onClose}>
              <Text style={m.closeTxt}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* Info */}
          <View style={m.body}>
            <View style={m.titleRow}>
              <View>
                <Text style={m.camTitle}>{cam.name}</Text>
                <Text style={m.camLoc}>📍 {cam.location}</Text>
              </View>
              <Text style={m.lastSeen}>Last seen: {cam.lastSeen}</Text>
            </View>

            {/* AI Analysis */}
            {cam.motionDetected && (
              <View style={m.aiCard}>
                <Text style={m.aiTitle}>🤖 AI Module Analysis</Text>
                <Text style={m.aiText}>
                  Person detected at {cam.name} with {cam.aiConfidence}% confidence.
                  {'\n'}Checking against known residents...
                </Text>
                <View style={m.aiBar}>
                  <View style={[m.aiBarFill, { width: `${cam.aiConfidence ?? 0}%` as any }]} />
                </View>
                <Text style={m.aiConfTxt}>Confidence: {cam.aiConfidence}%</Text>
              </View>
            )}

            {/* Actions */}
            <View style={m.actRow}>
              <TouchableOpacity style={[m.actBtn, m.actBlue]}>
                <Text style={m.actBtnIcon}>📸</Text>
                <Text style={m.actBtnTxt}>Snapshot</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[m.actBtn, m.actGreen]}>
                <Text style={m.actBtnIcon}>⏺</Text>
                <Text style={m.actBtnTxt}>Record</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[m.actBtn, m.actOrange]}>
                <Text style={m.actBtnIcon}>🔊</Text>
                <Text style={m.actBtnTxt}>Speak</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[m.actBtn, m.actRed]}>
                <Text style={m.actBtnIcon}>🚨</Text>
                <Text style={m.actBtnTxt}>Alert</Text>
              </TouchableOpacity>
            </View>

            {/* IOT Info */}
            <View style={m.iotRow}>
              <Text style={m.iotTxt}>🔌 IOT Device ID: CAM-{String(cam.id).padStart(3,'0')}</Text>
              <View style={[m.iotDot, {
                backgroundColor: cam.status !== 'offline' ? '#00E5A0' : '#FF4757'
              }]} />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

// ── MAIN SCREEN ────────────────────────────────────
export default function CamerasScreen() {
  const [cameras, setCameras]       = useState<Camera[]>(CAMERAS);
  const [selected, setSelected]     = useState<Camera | null>(null);
  const [modalVisible, setModal]    = useState(false);
  const [filter, setFilter]         = useState<'all' | 'live' | 'motion' | 'offline'>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [viewMode, setViewMode]     = useState<'grid' | 'list'>('grid');

  const filtered = cameras.filter(c => {
    if (filter === 'live')    return c.status === 'live' || c.status === 'recording';
    if (filter === 'motion')  return c.motionDetected;
    if (filter === 'offline') return c.status === 'offline';
    return true;
  });

  async function onRefresh() {
    setRefreshing(true);
    // TODO: fetch from Django API
    // const data = await getCameras();
    // setCameras(data);
    await new Promise(r => setTimeout(r, 1200));
    setRefreshing(false);
  }

  function openCamera(cam: Camera) {
    setSelected(cam);
    setModal(true);
  }

  const liveCount    = cameras.filter(c => c.status !== 'offline').length;
  const motionCount  = cameras.filter(c => c.motionDetected).length;
  const offlineCount = cameras.filter(c => c.status === 'offline').length;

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
            <Text style={s.headerSub}>IOT Camera Feeds</Text>
            <Text style={s.headerTitle}>View Snapshots</Text>
          </View>
          <TouchableOpacity
            style={s.viewToggle}
            onPress={() => setViewMode(v => v === 'grid' ? 'list' : 'grid')}
          >
            <Text style={s.viewToggleTxt}>{viewMode === 'grid' ? '☰' : '⊞'}</Text>
          </TouchableOpacity>
        </View>

        {/* API STATUS */}
        <View style={s.apiRow}>
          <View style={s.apiBadge}>
            <Text style={s.apiBadgeTxt}>🔌 IOT API — STREAMING</Text>
          </View>
          <View style={[s.apiBadge, s.apiBadgeAI]}>
            <Text style={[s.apiBadgeTxt, { color: '#A78BFA' }]}>🤖 AI — ANALYZING</Text>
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

          {/* ── STATS ── */}
          <View style={s.statsRow}>
            <View style={s.statCard}>
              <Text style={[s.statNum, { color: '#00E5A0' }]}>{liveCount}</Text>
              <Text style={s.statLbl}>Online</Text>
            </View>
            <View style={s.statCard}>
              <Text style={[s.statNum, { color: '#FF4757' }]}>{motionCount}</Text>
              <Text style={s.statLbl}>Motion</Text>
            </View>
            <View style={s.statCard}>
              <Text style={[s.statNum, { color: '#5A7080' }]}>{offlineCount}</Text>
              <Text style={s.statLbl}>Offline</Text>
            </View>
            <View style={s.statCard}>
              <Text style={[s.statNum, { color: '#00D4FF' }]}>{cameras.length}</Text>
              <Text style={s.statLbl}>Total</Text>
            </View>
          </View>

          {/* ── MOTION ALERT BANNER ── */}
          {motionCount > 0 && (
            <View style={s.motionBanner}>
              <Text style={s.motionBannerTxt}>
                🚨 {motionCount} camera{motionCount > 1 ? 's' : ''} detected motion — AI analyzing
              </Text>
            </View>
          )}

          {/* ── FILTERS ── */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.filterScroll}>
            {(['all', 'live', 'motion', 'offline'] as const).map(f => (
              <TouchableOpacity
                key={f}
                style={[s.filterBtn, filter === f && s.filterBtnActive]}
                onPress={() => setFilter(f)}
              >
                <Text style={[s.filterTxt, filter === f && s.filterTxtActive]}>
                  {f === 'all'     ? `All (${cameras.length})` :
                   f === 'live'    ? `Live (${liveCount})` :
                   f === 'motion'  ? `Motion (${motionCount})` :
                                    `Offline (${offlineCount})`}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* ── CAMERA GRID / LIST ── */}
          {viewMode === 'grid' ? (
            <View style={s.grid}>
              {filtered.map(cam => (
                <CameraCard key={cam.id} cam={cam} onPress={() => openCamera(cam)} />
              ))}
            </View>
          ) : (
            <View>
              {filtered.map(cam => (
                <TouchableOpacity
                  key={cam.id}
                  style={s.listRow}
                  onPress={() => openCamera(cam)}
                  activeOpacity={0.8}
                >
                  <View style={[s.listThumb, { backgroundColor: cam.bg }]}>
                    <Text style={{ fontSize: 20 }}>{cam.emoji}</Text>
                  </View>
                  <View style={s.listBody}>
                    <Text style={s.listName}>{cam.name}</Text>
                    <Text style={s.listLoc}>📍 {cam.location}</Text>
                    {cam.motionDetected && (
                      <Text style={s.listMotion}>⚠ Motion · AI {cam.aiConfidence}%</Text>
                    )}
                  </View>
                  <View style={s.listRight}>
                    <StatusBadge status={cam.status} />
                    <Text style={s.listTime}>{cam.lastSeen}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* ── AI DETECTIONS ── */}
          <Text style={[s.secTitle, { marginTop: 8 }]}>🤖 AI Module Detections</Text>
          <View style={s.aiCard}>
            <View style={s.aiRow}>
              <View style={s.aiDot} />
              <View style={{ flex: 1 }}>
                <Text style={s.aiRowTitle}>Person at Front Door</Text>
                <Text style={s.aiRowSub}>Cam 01 · Confidence 94% · Unknown face</Text>
              </View>
              <Text style={s.aiTime}>2m</Text>
            </View>
            <View style={s.aiRow}>
              <View style={[s.aiDot, { backgroundColor: '#FFA500' }]} />
              <View style={{ flex: 1 }}>
                <Text style={s.aiRowTitle}>Moving object — Backyard</Text>
                <Text style={s.aiRowSub}>Cam 02 · Confidence 71% · Possibly animal</Text>
              </View>
              <Text style={s.aiTime}>8m</Text>
            </View>
          </View>

          <View style={{ height: 20 }} />
        </View>
      </ScrollView>

      {/* ── CAMERA DETAIL MODAL ── */}
      <CameraModal
        cam={selected}
        visible={modalVisible}
        onClose={() => setModal(false)}
      />
    </View>
  );
}

// ── STYLES ─────────────────────────────────────────
const s = StyleSheet.create({
  container:        { flex: 1, backgroundColor: '#080C10' },
  header:           { paddingTop: 50, paddingHorizontal: 16, paddingBottom: 12, backgroundColor: '#0D1520' },
  headerRow:        { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  backBtn:          { width: 34, height: 34, borderRadius: 10, backgroundColor: '#0E1318', borderWidth: 1, borderColor: '#1E2B38', alignItems: 'center', justifyContent: 'center' },
  backTxt:          { color: '#5A7080', fontSize: 18 },
  headerSub:        { fontSize: 11, color: '#5A7080' },
  headerTitle:      { fontSize: 18, fontWeight: '700', color: '#E8F0F8' },
  viewToggle:       { width: 34, height: 34, borderRadius: 10, backgroundColor: '#0E1318', borderWidth: 1, borderColor: '#1E2B38', alignItems: 'center', justifyContent: 'center', marginLeft: 'auto' },
  viewToggleTxt:    { color: '#00D4FF', fontSize: 16 },
  apiRow:           { flexDirection: 'row', gap: 8 },
  apiBadge:         { flex: 1, backgroundColor: 'rgba(0,229,160,0.08)', borderWidth: 1, borderColor: 'rgba(0,229,160,0.2)', borderRadius: 8, padding: 7, alignItems: 'center' },
  apiBadgeAI:       { backgroundColor: 'rgba(167,139,250,0.08)', borderColor: 'rgba(167,139,250,0.2)' },
  apiBadgeTxt:      { fontSize: 9, fontWeight: '700', color: '#00E5A0', letterSpacing: 0.5 },
  body:             { paddingHorizontal: 14 },
  statsRow:         { flexDirection: 'row', gap: 6, marginVertical: 12 },
  statCard:         { flex: 1, backgroundColor: '#0E1318', borderWidth: 1, borderColor: '#1E2B38', borderRadius: 12, padding: 10, alignItems: 'center' },
  statNum:          { fontSize: 18, fontWeight: '700' },
  statLbl:          { fontSize: 9, color: '#5A7080', marginTop: 2 },
  motionBanner:     { backgroundColor: 'rgba(255,71,87,0.12)', borderWidth: 1, borderColor: 'rgba(255,71,87,0.3)', borderRadius: 10, padding: 10, marginBottom: 12 },
  motionBannerTxt:  { fontSize: 12, color: '#FF4757', fontWeight: '600', textAlign: 'center' },
  filterScroll:     { marginBottom: 12 },
  filterBtn:        { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1, borderColor: '#1E2B38', marginRight: 8, backgroundColor: '#0E1318' },
  filterBtnActive:  { backgroundColor: '#00D4FF', borderColor: '#00D4FF' },
  filterTxt:        { fontSize: 12, color: '#5A7080', fontWeight: '500' },
  filterTxtActive:  { color: '#000', fontWeight: '700' },
  secTitle:         { fontSize: 11, fontWeight: '600', color: '#5A7080', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 10 },

  // GRID
  grid:             { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  camCard:          { width: (W - 28 - 10) / 2, backgroundColor: '#0E1318', borderWidth: 1, borderColor: '#1E2B38', borderRadius: 14, overflow: 'hidden', marginBottom: 4 },
  camFeed:          { height: 110, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  camEmoji:         { fontSize: 30 },
  camTopRow:        { position: 'absolute', top: 6, right: 6 },
  motionOverlay:    { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(255,71,87,0.7)', padding: 3, alignItems: 'center' },
  motionText:       { fontSize: 9, color: '#fff', fontWeight: '700', letterSpacing: 1 },
  scanStrip:        { position: 'absolute', bottom: 0, left: 0, right: 0, height: 1, backgroundColor: '#00D4FF', opacity: 0.5 },
  camInfo:          { padding: 10 },
  camName:          { fontSize: 12, fontWeight: '600', color: '#E8F0F8' },
  camLoc:           { fontSize: 10, color: '#5A7080', marginTop: 2 },
  camAI:            { fontSize: 10, color: '#A78BFA', marginTop: 4 },

  // LIST
  listRow:          { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, backgroundColor: '#0E1318', borderRadius: 14, borderWidth: 1, borderColor: '#1E2B38', marginBottom: 8 },
  listThumb:        { width: 56, height: 56, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  listBody:         { flex: 1 },
  listName:         { fontSize: 13, fontWeight: '600', color: '#E8F0F8' },
  listLoc:          { fontSize: 11, color: '#5A7080', marginTop: 2 },
  listMotion:       { fontSize: 10, color: '#A78BFA', marginTop: 3 },
  listRight:        { alignItems: 'flex-end', gap: 4 },
  listTime:         { fontSize: 10, color: '#5A7080', marginTop: 4 },

  // AI CARD
  aiCard:           { backgroundColor: 'rgba(167,139,250,0.06)', borderWidth: 1, borderColor: 'rgba(167,139,250,0.2)', borderRadius: 14, padding: 12, marginBottom: 8 },
  aiRow:            { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  aiDot:            { width: 8, height: 8, borderRadius: 4, backgroundColor: '#FF4757', flexShrink: 0 },
  aiRowTitle:       { fontSize: 12, fontWeight: '600', color: '#E8F0F8' },
  aiRowSub:         { fontSize: 10, color: '#5A7080', marginTop: 1 },
  aiTime:           { fontSize: 10, color: '#5A7080', flexShrink: 0 },
});

// ── MODAL STYLES ───────────────────────────────────
const m = StyleSheet.create({
  overlay:          { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'flex-end' },
  sheet:            { backgroundColor: '#0E1318', borderRadius: 24, overflow: 'hidden', maxHeight: '90%' },
  fullFeed:         { height: 220, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  feedEmoji:        { fontSize: 56 },
  feedTopRow:       { position: 'absolute', top: 10, left: 10, flexDirection: 'row', gap: 8 },
  motionBadge:      { backgroundColor: 'rgba(255,71,87,0.85)', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  motionBadgeText:  { fontSize: 9, color: '#fff', fontWeight: '700', letterSpacing: 1 },
  scanLine:         { position: 'absolute', bottom: 0, left: 0, right: 0, height: 2, backgroundColor: '#00D4FF', opacity: 0.6 },
  closeBtn:         { position: 'absolute', top: 10, right: 10, width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' },
  closeTxt:         { color: '#fff', fontSize: 14, fontWeight: '700' },
  body:             { padding: 16 },
  titleRow:         { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 },
  camTitle:         { fontSize: 18, fontWeight: '700', color: '#E8F0F8' },
  camLoc:           { fontSize: 12, color: '#5A7080', marginTop: 2 },
  lastSeen:         { fontSize: 11, color: '#5A7080' },
  aiCard:           { backgroundColor: 'rgba(167,139,250,0.08)', borderWidth: 1, borderColor: 'rgba(167,139,250,0.25)', borderRadius: 12, padding: 12, marginBottom: 14 },
  aiTitle:          { fontSize: 12, fontWeight: '700', color: '#A78BFA', marginBottom: 6 },
  aiText:           { fontSize: 12, color: '#8A9BB0', lineHeight: 18, marginBottom: 8 },
  aiBar:            { height: 4, backgroundColor: '#1E2B38', borderRadius: 2, marginBottom: 4 },
  aiBarFill:        { height: '100%', backgroundColor: '#A78BFA', borderRadius: 2 },
  aiConfTxt:        { fontSize: 10, color: '#A78BFA' },
  actRow:           { flexDirection: 'row', gap: 8, marginBottom: 14 },
  actBtn:           { flex: 1, padding: 10, borderRadius: 10, alignItems: 'center', gap: 4 },
  actBtnIcon:       { fontSize: 18 },
  actBtnTxt:        { fontSize: 9, fontWeight: '600', letterSpacing: 0.3 },
  actBlue:          { backgroundColor: 'rgba(0,212,255,0.12)', borderWidth: 1, borderColor: 'rgba(0,212,255,0.25)' },
  actGreen:         { backgroundColor: 'rgba(0,229,160,0.12)', borderWidth: 1, borderColor: 'rgba(0,229,160,0.25)' },
  actOrange:        { backgroundColor: 'rgba(255,165,0,0.12)', borderWidth: 1, borderColor: 'rgba(255,165,0,0.25)' },
  actRed:           { backgroundColor: 'rgba(255,71,87,0.12)', borderWidth: 1, borderColor: 'rgba(255,71,87,0.25)' },
  actBlueTxt:       { color: '#00D4FF' },
  actGreenTxt:      { color: '#00E5A0' },
  actOrangeTxt:     { color: '#FFA500' },
  actRedTxt:        { color: '#FF4757' },
  iotRow:           { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#141A22', borderRadius: 10, padding: 10 },
  iotTxt:           { fontSize: 11, color: '#5A7080', fontFamily: 'monospace' },
  iotDot:           { width: 8, height: 8, borderRadius: 4 },
});