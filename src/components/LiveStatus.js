import React from 'react';
import { View, Text, Pressable, StyleSheet, ActivityIndicator } from 'react-native';

function fmtTime(ts) {
  const d = new Date(ts);
  return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

function fmtCountdown(s) {
  const m = Math.floor(s / 60);
  const r = String(s % 60).padStart(2, '0');
  return `${m}:${r}`;
}

export default function LiveStatus({ lastUpdated, secondsLeft, loading, error, onRefresh }) {
  return (
    <View style={styles.wrap}>
      <View style={styles.left}>
        <View style={[styles.dot, { backgroundColor: error ? '#D32F2F' : '#2E7D32' }]} />
        <View>
          <Text style={styles.title}>{error ? 'Signalements indisponibles' : 'Signalements en direct'}</Text>
          <Text style={styles.sub}>
            {error || (lastUpdated ? `MAJ ${fmtTime(lastUpdated)}` : 'Chargement…')}
            {secondsLeft !== null ? ` · prochaine dans ${fmtCountdown(secondsLeft)}` : ''}
          </Text>
        </View>
      </View>
      <Pressable onPress={onRefresh} style={styles.btn} hitSlop={8}>
        {loading ? <ActivityIndicator size="small" /> : <Text style={styles.btnText}>⟳</Text>}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'white',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  left: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  title: { fontWeight: '700', fontSize: 15 },
  sub: { color: '#555', fontSize: 12, marginTop: 1 },
  btn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontSize: 22 },
});
