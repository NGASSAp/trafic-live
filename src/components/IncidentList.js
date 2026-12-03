import React from 'react';
import { FlatList, Pressable, Text, View, StyleSheet } from 'react-native';
import { SEVERITY_COLORS, CLOSURE_COLOR, TYPE_META, severityLabel } from '../theme';

export default function IncidentList({ incidents, selectedId, onSelect }) {
  if (!incidents.length) {
    return (
      <View style={[styles.card, styles.empty]}>
        <Text style={styles.title}>✅ Aucun incident signalé</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={incidents}
      horizontal
      keyExtractor={(i) => i.id}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: 12, gap: 10 }}
      renderItem={({ item }) => {
        const meta = TYPE_META[item.type];
        const color = item.type === 'closure' ? CLOSURE_COLOR : SEVERITY_COLORS[item.severity];
        return (
          <Pressable
            onPress={() => onSelect(item)}
            style={[styles.card, item.id === selectedId && styles.selected]}
          >
            <View style={[styles.bar, { backgroundColor: color }]} />
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>
                {meta.icon} {meta.label}
              </Text>
              <Text style={styles.loc} numberOfLines={2}>
                {item.location}
              </Text>
              <Text style={styles.meta}>
                {item.type === 'jam' ? `${severityLabel(item.severity)} · ` : ''}
                {item.delayMin > 0 ? `+${item.delayMin} min` : ''}
                {item.detour ? ' · déviation dispo' : ''}
              </Text>
            </View>
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  card: {
    width: 260,
    flexDirection: 'row',
    gap: 10,
    backgroundColor: 'white',
    borderRadius: 14,
    padding: 12,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  empty: { alignSelf: 'center', width: 'auto', marginHorizontal: 12 },
  selected: { borderWidth: 2, borderColor: '#1E88E5' },
  bar: { width: 5, borderRadius: 3 },
  title: { fontWeight: '700', fontSize: 15 },
  loc: { color: '#333', marginTop: 3, fontSize: 13 },
  meta: { color: '#666', marginTop: 4, fontSize: 12 },
});
