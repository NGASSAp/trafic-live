import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { TYPE_META } from '../theme';

// Résumé du trajet : quels problèmes, où, combien de retard, et la déviation proposée.
export default function RouteBanner({ routeName, issues }) {
  const totalDelay = issues.reduce((s, i) => s + (i.delayMin || 0), 0);

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>🧭 {routeName}</Text>
      {issues.length === 0 ? (
        <Text style={styles.ok}>Trajet fluide, aucun incident détecté.</Text>
      ) : (
        <>
          <Text style={styles.warn}>
            {issues.length} incident{issues.length > 1 ? 's' : ''} sur votre trajet · +{totalDelay} min
          </Text>
          {issues.map((i) => (
            <View key={i.id} style={{ marginTop: 6 }}>
              <Text style={styles.line}>
                {TYPE_META[i.type].icon} {i.location}
              </Text>
              {i.detourLabel ? <Text style={styles.detour}>↪ Déviation : {i.detourLabel}</Text> : null}
            </View>
          ))}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: 'white',
    borderRadius: 14,
    padding: 12,
    marginTop: 8,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  title: { fontWeight: '700', fontSize: 15 },
  ok: { color: '#2E7D32', marginTop: 4 },
  warn: { color: '#D32F2F', fontWeight: '600', marginTop: 4 },
  line: { fontSize: 13, color: '#222' },
  detour: { fontSize: 13, color: '#2E7D32', marginTop: 1 },
});
