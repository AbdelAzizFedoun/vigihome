import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  RefreshControl,
  Animated,
} from 'react-native';
import { useEffect, useState, useRef } from 'react';
import { router } from 'expo-router';

type SecurityMode = 'ARMED' | 'DISARMED' | 'HOME' | 'AWAY' | 'NIGHT' | 'PANIC';

interface HomeStatus {
  mode: SecurityMode;
  devicesOnline: number;
  devicesTotal: number;
  unreadAlerts: number;
  iotConnected: boolean;
  aiConnected: boolean;
}

function StatCard({ num, label, color }: { num: string; label: string; color: string }) {
  return (
    <View style={styles.statCard}>
      <Text style={[styles.statNum, { color }]}>{num}</Text>
      <Text style={styles.statLbl}>{label}</Text>
    </View>
  );
}

function ActionCard({
  icon,
  title,
  sub,
  value,
  color,
  onPress,
}: {
  icon: string;
  title: string;
  sub: string;
  value: string;
  color: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={styles.actCard} onPress={onPress} activeOpacity={0.8}>
      <View style={[styles.actTop, { backgroundColor: color + '22' }]}>
        <Text style={styles.actIcon}>{icon}</Text>
      </View>
      <Text style={styles.actTitle}>{title}</Text>
      <Text style={styles.actSub}>{sub}</Text>
      <Text style={[styles.actVal, { color }]}>{value}</Text>
    </TouchableOpacity>
  );
}

function AlertRow({
  dot,
  title,
  sub,
  time,
  unread,
}: {
  dot: string;
  title: string;
  sub: string;
  time: string;
  unread?: boolean;
}) {
  return (
    <View style={[styles.alertRow, unread && styles.alertRowUnread]}>
      <View style={[styles.alertDot, { backgroundColor: dot }]} />
      <View style={styles.alertBody}>
        <Text style={styles.alertTitle}>{title}</Text>
        <Text style={styles.alertSub}>{sub}</Text>
      </View>
      <Text style={styles.alertTime}>{time}</Text>
    </View>
  );
}

export default function HomeScreen() {
  const [status, setStatus] = useState<HomeStatus>({
    mode: 'ARMED',
    devicesOnline: 8,
    devicesTotal: 9,
    unreadAlerts: 3,
    iotConnected: true,
    aiConnected: true,
  });

  const [refreshing, setRefreshing] = useState(false);
  const scanAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.timing(scanAnim, {
        toValue: 1,
        duration: 2500,
        useNativeDriver: true,
      })
    ).start();
  }, [scanAnim]);

  const scanTranslate = scanAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-300, 300],
  });

  async function onRefresh() {
    setRefreshing(true);
    await new Promise((r) => setTimeout(r, 1200));
    setRefreshing(false);
  }

  const modeColor: Record<SecurityMode, string> = {
    ARMED: '#00E5A0',
    DISARMED: '#00D4FF',
    HOME: '#FFA500',
    AWAY: '#00D4FF',
    NIGHT: '#A78BFA',
    PANIC: '#FF4757',
  };

  const modeIcon: Record<SecurityMode, string> = {
    ARMED: '🛡️',
    DISARMED: '🔓',
    HOME: '🏠',
    AWAY: '✈️',
    NIGHT: '🌙',
    PANIC: '🚨',
  };

  const currentColor = modeColor[status.mode];

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#080C10" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#00D4FF" />
        }
      >
        <View style={styles.header}>
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.greeting}>Good morning,</Text>
              <Text style={styles.name}>Fedoun 👋</Text>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <TouchableOpacity style={styles.bellBtn} onPress={() => router.push('/(tabs)/alerts')}>
                <Text style={styles.bellIcon}>🔔</Text>
                {status.unreadAlerts > 0 && (
                  <View style={styles.bellBadge}>
                    <Text style={styles.bellBadgeText}>{status.unreadAlerts}</Text>
                  </View>
                )}
              </TouchableOpacity>

              <TouchableOpacity style={styles.logoutBtn} onPress={() => router.push('/(tabs)/logout')}>
                <Text style={styles.logoutText}>Logout</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={styles.body}>
          <View style={[styles.statusCard, { borderColor: currentColor + '44' }]}>
            <Animated.View
              style={[styles.scanLine, {
                backgroundColor: currentColor,
                transform: [{ translateX: scanTranslate }],
              }]}
            />

            <View style={styles.statusTop}>
              <View>
                <Text style={[styles.statusMain, { color: currentColor }]}>
                  {modeIcon[status.mode]} {status.mode}
                </Text>
                <Text style={styles.statusSub}>All systems operational</Text>
              </View>
              <View
                style={[
                  styles.modeBadge,
                  {
                    borderColor: currentColor + '44',
                    backgroundColor: currentColor + '15',
                  },
                ]}
              >
                <Text style={[styles.modeBadgeText, { color: currentColor }]}>{status.mode} MODE</Text>
              </View>
            </View>

            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${(status.devicesOnline / status.devicesTotal) * 100}%`,
                    backgroundColor: currentColor,
                  } as any,
                ]}
              />
            </View>

            <Text style={styles.progressLbl}>
              {status.devicesOnline}/{status.devicesTotal} devices online · IOT API {status.iotConnected ? '✓' : '✗'}
            </Text>
          </View>

          <View style={styles.statsRow}>
            <StatCard num="6" label="Cameras" color="#00D4FF" />
            <StatCard num={String(status.unreadAlerts)} label="Alerts" color="#FF4757" />
            <StatCard num="✓" label="Locks" color="#00E5A0" />
            <StatCard num="24°" label="Temp" color="#FFA500" />
          </View>

          <Text style={styles.secTitle}>Quick Actions</Text>
          <View style={styles.actGrid}>
            <ActionCard
              icon="📸"
              title="Snapshots"
              sub="Home cameras"
              value="6 FEEDS"
              color="#00D4FF"
              onPress={() => router.push('/(tabs)/cameras' as any)}
            />
            <ActionCard
              icon="📋"
              title="History"
              sub="Past events"
              value="3 NEW"
              color="#FF4757"
              onPress={() => router.push('/(tabs)/history' as any)}

            />
            <ActionCard
              icon="⚙️"
              title="Manage"
              sub="Arm/Disarm"
              value={status.mode}
              color="#00E5A0"
              onPress={() => router.push('/(tabs)/manage')}
            />
            <ActionCard
              icon="🔔"
              title="Alerts"
              sub="Notifications"
              value={`${status.unreadAlerts} UNREAD`}
              color="#FFA500"
              onPress={() => router.push('/(tabs)/alerts')}
            />
          </View>

          <View style={styles.apiRow}>
            <View style={styles.apiBadge}>
              <Text style={styles.apiBadgeText}>🔌 IOT API — {status.iotConnected ? 'ONLINE' : 'OFFLINE'}</Text>
            </View>
            <View style={[styles.apiBadge, styles.apiBadgeAI]}>
              <Text style={[styles.apiBadgeText, { color: '#A78BFA' }]}>🤖 AI API — {status.aiConnected ? 'ONLINE' : 'OFFLINE'}</Text>
            </View>
          </View>

          <View style={styles.secRow}>
            <Text style={styles.secTitle}>Recent Alerts</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/alerts')}>
              <Text style={styles.seeAll}>See all</Text>
            </TouchableOpacity>
          </View>

          <AlertRow
            dot="#FF4757"
            title="🚨 Intrusion at Front Door"
            sub="Motion + door sensor · Cam 01"
            time="2m"
            unread
          />
          <AlertRow
            dot="#FFA500"
            title="🚪 Backyard gate opened"
            sub="Unrecognized person detected by AI"
            time="15m"
            unread
          />
          <AlertRow
            dot="#00D4FF"
            title="📡 IOT Sensor offline"
            sub="Cam 06 — Staircase disconnected"
            time="1h"
            unread
          />
          <AlertRow
            dot="#00E5A0"
            title="✅ System armed"
            sub="Away mode activated"
            time="3h"
          />

          <View style={{ height: 20 }} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#080C10' },
  header: { padding: 20, paddingTop: 50, backgroundColor: 'transparent' },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  greeting: { fontSize: 12, color: '#5A7080' },
  name: { fontSize: 20, fontWeight: '700', color: '#E8F0F8', marginTop: 2 },

  bellBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#0E1318',
    borderWidth: 1,
    borderColor: '#1E2B38',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  bellIcon: { fontSize: 18 },
  bellBadge: {
    position: 'absolute',
    top: -3,
    right: -3,
    width: 16,
    height: 16,
    backgroundColor: '#FF4757',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#080C10',
  },
  bellBadgeText: { fontSize: 8, color: '#fff', fontWeight: '700' },

  logoutBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#141A22',
    borderWidth: 1,
    borderColor: '#1E2B38',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutText: { color: '#FF4757', fontWeight: '700', fontSize: 12 },

  body: { paddingHorizontal: 16 },

  statusCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    backgroundColor: '#0D1F0A',
    overflow: 'hidden',
  },
  scanLine: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 2, opacity: 0.6 },
  statusTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  statusMain: { fontSize: 24, fontWeight: '800', letterSpacing: -0.5 },
  statusSub: { fontSize: 11, color: '#5A7080', marginTop: 2 },

  modeBadge: { borderRadius: 8, borderWidth: 1, paddingHorizontal: 8, paddingVertical: 4 },
  modeBadgeText: { fontSize: 9, fontWeight: '700', letterSpacing: 1 },

  progressBar: { height: 3, backgroundColor: '#1E2B38', borderRadius: 2, marginBottom: 6 },
  progressFill: { height: '100%', borderRadius: 2 },
  progressLbl: { fontSize: 10, color: '#5A7080' },

  statsRow: { flexDirection: 'row', gap: 6, marginBottom: 16 },
  statCard: {
    flex: 1,
    backgroundColor: '#0E1318',
    borderWidth: 1,
    borderColor: '#1E2B38',
    borderRadius: 12,
    padding: 10,
    alignItems: 'center',
  },
  statNum: { fontSize: 18, fontWeight: '700' },
  statLbl: { fontSize: 9, color: '#5A7080', marginTop: 2, letterSpacing: 0.3 },

  secTitle: {
    fontSize: 11,
    fontWeight: '600',
    color: '#5A7080',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 10,
  },
  secRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  seeAll: { fontSize: 12, color: '#00D4FF' },

  actGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  actCard: {
    width: '48%',
    backgroundColor: '#0E1318',
    borderWidth: 1,
    borderColor: '#1E2B38',
    borderRadius: 14,
    padding: 14,
  },
  actTop: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  actIcon: { fontSize: 20 },
  actTitle: { fontSize: 12, fontWeight: '600', color: '#E8F0F8', marginBottom: 2 },
  actSub: { fontSize: 10, color: '#5A7080' },
  actVal: { fontSize: 11, fontWeight: '700', marginTop: 6, letterSpacing: 0.5 },

  apiRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  apiBadge: {
    flex: 1,
    backgroundColor: 'rgba(0,229,160,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(0,229,160,0.2)',
    borderRadius: 8,
    padding: 8,
    alignItems: 'center',
  },
  apiBadgeAI: { backgroundColor: 'rgba(167,139,250,0.08)', borderColor: 'rgba(167,139,250,0.2)' },
  apiBadgeText: { fontSize: 9, fontWeight: '700', color: '#00E5A0', letterSpacing: 0.5 },

  alertRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    backgroundColor: '#0E1318',
    borderRadius: 12,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: '#1E2B38',
  },
  alertRowUnread: { borderColor: '#FF475733', backgroundColor: '#150505' },
  alertDot: { width: 8, height: 8, borderRadius: 4, flexShrink: 0 },
  alertBody: { flex: 1 },
  alertTitle: { fontSize: 12, fontWeight: '600', color: '#E8F0F8' },
  alertSub: { fontSize: 10, color: '#5A7080', marginTop: 1 },
  alertTime: { fontSize: 10, color: '#5A7080', flexShrink: 0 },
});

