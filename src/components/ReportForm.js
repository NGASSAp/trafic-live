import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { ROUTE_COLOR, TYPE_META } from '../theme';

export default function ReportForm({ coordinate, onClose, onPublish }) {
  const [type, setType] = useState('jam');
  const [location, setLocation] = useState('');
  const [duration, setDuration] = useState('');
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);

  async function submit() {
    if (pending.current) return;
    if (!location.trim()) return setError('Indiquez le nom de la route ou un repère.');
    const resolutionMin = Number(duration.trim());
    if (!/^\d+$/.test(duration.trim()) || resolutionMin < 1 || resolutionMin > 10080) {
      return setError('Indiquez une durée de 1 à 10 080 minutes.');
    }
    pending.current = true;
    setSaving(true);
    setError(null);
    try {
      await onPublish({ coordinate, type, location: location.trim(), resolutionMin });
    } catch (failure) {
      setError(failure.message || 'Impossible de publier le signalement.');
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  return (
    <Modal animationType="slide" onRequestClose={() => { if (!pending.current) onClose(); }}>
      <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>Signaler un incident</Text>
          <Text style={styles.label}>Type d’incident</Text>
          <View style={styles.types}>
            {Object.entries(TYPE_META).map(([key, meta]) => (
              <Pressable key={key} accessibilityRole="button"
                accessibilityState={{ selected: type === key }} disabled={saving}
                onPress={() => setType(key)} style={[styles.chip, type === key && styles.active]}>
                <Text>{meta.icon} {meta.label}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={styles.label}>Route ou repère</Text>
          <TextInput accessibilityLabel="Route ou repère" placeholder="Ex. boulevard de la Liberté, Douala"
            style={styles.input} maxLength={120} editable={!saving} value={location} onChangeText={setLocation} />
          <Text style={styles.label}>Temps estimé avant résolution (en minutes)</Text>
          <TextInput accessibilityLabel="Temps estimé avant résolution en minutes" placeholder="Ex. 30"
            style={styles.input} keyboardType="number-pad" maxLength={5} editable={!saving}
            value={duration} onChangeText={setDuration} />
          {error && <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>}
          <Pressable accessibilityRole="button" disabled={saving} onPress={submit} style={styles.publish}>
            <Text style={styles.publishText}>{saving ? 'Publication…' : 'Publier le signalement'}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" disabled={saving} onPress={onClose} style={styles.cancel}>
            <Text>Annuler</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'white' },
  content: { padding: 20, paddingTop: Platform.OS === 'ios' ? 64 : 32, gap: 12 },
  title: { fontSize: 24, fontWeight: '700' },
  label: { fontWeight: '600', marginTop: 8 },
  types: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { backgroundColor: '#f1f3f5', padding: 10, borderRadius: 16 },
  active: { backgroundColor: '#d3eaff' },
  input: { borderWidth: 1, borderColor: '#aaa', borderRadius: 10, padding: 12 },
  error: { color: '#b71c1c' },
  publish: { backgroundColor: ROUTE_COLOR, padding: 14, alignItems: 'center', borderRadius: 10 },
  publishText: { color: 'white', fontWeight: '700' },
  cancel: { padding: 12, alignItems: 'center' },
});
