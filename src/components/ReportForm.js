import React, { useRef, useState } from 'react';
import { Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { ROUTE_COLOR, TYPE_META } from '../theme';

export default function ReportForm({ coordinate, incident, onClose, onPublish }) {
  const [type, setType] = useState('jam');
  const [location, setLocation] = useState('');
  const [duration, setDuration] = useState('');
  const [error, setError] = useState(null);
  const [photo, setPhoto] = useState(null);
  const [capturing, setCapturing] = useState(false);
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);

  async function takePhoto() {
    if (pending.current) return;
    pending.current = true;
    setCapturing(true);
    setError(null);
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        setError(permission.canAskAgain
          ? 'Autorisez l’accès à la caméra pour prendre la photo.'
          : 'Activez l’accès à la caméra dans les réglages du téléphone.');
        return;
      }
      const result = await ImagePicker.launchCameraAsync({ base64: true, quality: 0.4 });
      if (result.canceled) return;
      const asset = result.assets[0];
      if (!asset?.base64 || asset.base64.length > 6 * 1024 * 1024) {
        setError('Impossible d’utiliser cette photo. Prenez-en une autre.');
        return;
      }
      setPhoto(asset);
    } catch {
      setError('Impossible d’ouvrir la caméra. Réessayez.');
    } finally {
      pending.current = false;
      setCapturing(false);
    }
  }

  async function submit() {
    if (pending.current) return;
    if (!incident && !location.trim()) return setError('Indiquez le nom de la route ou un repère.');
    const resolutionMin = Number(duration.trim());
    if (!incident && (!/^\d+$/.test(duration.trim()) || resolutionMin < 1 || resolutionMin > 10080)) {
      return setError('Indiquez une durée de 1 à 10 080 minutes.');
    }
    if (!photo) return setError('Prenez une photo pour continuer.');
    pending.current = true;
    setSaving(true);
    setError(null);
    try {
      await onPublish(incident
        ? { photo: photo.base64 }
        : { coordinate, type, location: location.trim(), resolutionMin, photo: photo.base64 });
    } catch (failure) {
      setError(failure.message || 'Impossible de publier le signalement.');
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  const busy = saving || capturing;

  return (
    <Modal animationType="slide" onRequestClose={() => { if (!pending.current) onClose(); }}>
      <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>{incident ? 'Retirer le signalement' : 'Signaler un incident'}</Text>
          {incident ? (
            <Text>{TYPE_META[incident.type].label} · {incident.location}</Text>
          ) : (
            <>
              <Text style={styles.label}>Type d’incident</Text>
              <View style={styles.types}>
                {Object.entries(TYPE_META).map(([key, meta]) => (
                  <Pressable key={key} accessibilityRole="button"
                    accessibilityState={{ selected: type === key }} disabled={busy}
                    onPress={() => setType(key)} style={[styles.chip, type === key && styles.active]}>
                    <Text>{meta.icon} {meta.label}</Text>
                  </Pressable>
                ))}
              </View>
              <Text style={styles.label}>Route ou repère</Text>
              <TextInput accessibilityLabel="Route ou repère" placeholder="Ex. boulevard de la Liberté, Douala"
                style={styles.input} maxLength={120} editable={!busy} value={location} onChangeText={setLocation} />
              <Text style={styles.label}>Temps estimé avant résolution (en minutes)</Text>
              <TextInput accessibilityLabel="Temps estimé avant résolution en minutes" placeholder="Ex. 30"
                style={styles.input} keyboardType="number-pad" maxLength={5} editable={!busy}
                value={duration} onChangeText={setDuration} />
            </>
          )}
          <Text style={styles.label}>Photo obligatoire</Text>
          <Text>{incident ? 'Prenez une photo de la route dégagée.' : 'Prenez une photo de l’incident.'}</Text>
          {!incident && <Text>La photo est analysée par OpenAI pour vérifier le type d’incident.</Text>}
          {photo && <Image source={{ uri: photo.uri }} style={styles.preview} accessibilityLabel="Photo prise" />}
          <Pressable accessibilityRole="button" disabled={busy} onPress={takePhoto} style={styles.chip}>
            <Text>{photo ? 'Reprendre la photo' : 'Prendre une photo'}</Text>
          </Pressable>
          {error && <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>}
          <Pressable accessibilityRole="button" disabled={busy} onPress={submit} style={styles.publish}>
            <Text style={styles.publishText}>{saving ? (incident ? 'Envoi…' : 'Vérification de la photo…') : (incident ? 'Confirmer le retrait' : 'Publier le signalement')}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" disabled={busy} onPress={onClose} style={styles.cancel}>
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
  preview: { width: '100%', height: 160, borderRadius: 10, backgroundColor: '#f1f3f5' },
  error: { color: '#b71c1c' },
  publish: { backgroundColor: ROUTE_COLOR, padding: 14, alignItems: 'center', borderRadius: 10 },
  publishText: { color: 'white', fontWeight: '700' },
  cancel: { padding: 12, alignItems: 'center' },
});
