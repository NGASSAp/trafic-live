import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, Pressable, StyleSheet, Platform, StatusBar } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import * as Location from 'expo-location';

import { CONFIG } from './src/config';
import { useTraffic } from './src/hooks/useTraffic';
import { incidentsOnRoute } from './src/services/routing';
import { DEMO_ROUTE } from './src/services/demoRoute';
import {
  SEVERITY_COLORS,
  CLOSURE_COLOR,
  DETOUR_COLOR,
  ROUTE_COLOR,
  TYPE_META,
} from './src/theme';
import LiveStatus from './src/components/LiveStatus';
import IncidentList from './src/components/IncidentList';
import RouteBanner from './src/components/RouteBanner';
import ReportForm from './src/components/ReportForm';

export default function App() {
  const mapRef = useRef(null);
  const { incidents, lastUpdated, loading, error, secondsLeft, refresh, submitReport, removeReport } = useTraffic();
  const [selectedId, setSelectedId] = useState(null);
  const [routeOn, setRouteOn] = useState(false);
  const [hasLocation, setHasLocation] = useState(false);

  const [pickingLocation, setPickingLocation] = useState(false);
  const [reportCoordinate, setReportCoordinate] = useState(null);
  const [removingIncident, setRemovingIncident] = useState(null);
  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      setHasLocation(status === 'granted');
    })();
  }, []);

  const routeIssues = useMemo(
    () => (routeOn ? incidentsOnRoute(DEMO_ROUTE.coordinates, incidents) : []),
    [routeOn, incidents]
  );

  const selected = incidents.find((i) => i.id === selectedId);

  function focusIncident(incident) {
    setSelectedId(incident.id);
    mapRef.current?.animateToRegion(
      { ...incident.coordinate, latitudeDelta: 0.02, longitudeDelta: 0.02 },
      400
    );
  }

  function toggleRoute() {
    const next = !routeOn;
    setRouteOn(next);
    if (next) {
      mapRef.current?.fitToCoordinates(DEMO_ROUTE.coordinates, {
        edgePadding: { top: 220, right: 60, bottom: 220, left: 60 },
        animated: true,
      });
    }
  }

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={CONFIG.DEFAULT_REGION}
        showsUserLocation={hasLocation}
        showsTraffic={false}
        onPress={({ nativeEvent }) => {
          if (pickingLocation) {
            setReportCoordinate(nativeEvent.coordinate);
            setPickingLocation(false);
          } else {
            setSelectedId(null);
          }
        }}
      >
        {/* Trajet */}
        {routeOn && (
          <Polyline coordinates={DEMO_ROUTE.coordinates} strokeColor={ROUTE_COLOR} strokeWidth={6} />
        )}

        {/* Tronçons touchés : on voit EXACTEMENT où ça bloque */}
        {incidents.map((inc) =>
          inc.segment.length > 1 ? (
            <Polyline
              key={`seg-${inc.id}`}
              coordinates={inc.segment}
              strokeColor={inc.type === 'closure' ? CLOSURE_COLOR : SEVERITY_COLORS[inc.severity]}
              strokeWidth={8}
              lineDashPattern={inc.type === 'closure' ? [10, 8] : undefined}
              zIndex={2}
            />
          ) : null
        )}

        {/* Déviations proposées (affichées pour l'incident sélectionné ou sur le trajet) */}
        {incidents
          .filter((i) => i.detour && (i.id === selectedId || routeIssues.some((r) => r.id === i.id)))
          .map((inc) => (
            <Polyline
              key={`detour-${inc.id}`}
              coordinates={inc.detour}
              strokeColor={DETOUR_COLOR}
              strokeWidth={6}
              lineDashPattern={[2, 10]}
              lineCap="round"
              zIndex={3}
            />
          ))}

        {/* Marqueurs */}
        {incidents.map((inc) => (
          <Marker
            key={inc.id}
            coordinate={inc.coordinate}
            title={TYPE_META[inc.type].label}
            description={inc.location + ' · Résolution estimée : ' + inc.resolutionMin + ' min'}
            onPress={() => { if (!pickingLocation) focusIncident(inc); }}
          >
            <View style={styles.pin}>
              <Text style={{ fontSize: 18 }}>{TYPE_META[inc.type].icon}</Text>
            </View>
          </Marker>
        ))}
      </MapView>

      {/* Haut : statut live + trajet */}
      <View style={styles.top} pointerEvents="box-none">
        <LiveStatus
          lastUpdated={lastUpdated}
          secondsLeft={secondsLeft}
          loading={loading}
          error={error}
          onRefresh={refresh}
        />
        {pickingLocation && <Text style={styles.mapHint}>Touchez la route concernée sur la carte.</Text>}
        <Pressable accessibilityRole="button" style={styles.routeBtn} onPress={() => {
          if (!pickingLocation) setRouteOn(false);
          setPickingLocation(!pickingLocation);
        }}>
          <Text style={styles.routeBtnText}>
            {pickingLocation ? 'Annuler le choix du lieu' : 'Signaler un incident'}
          </Text>
        </Pressable>
        {!pickingLocation && routeOn && <RouteBanner routeName={DEMO_ROUTE.name} issues={routeIssues} />}
        {!pickingLocation && <Pressable style={styles.routeBtn} onPress={toggleRoute}>
          <Text style={styles.routeBtnText}>
            {routeOn ? 'Masquer le trajet' : `Tester un trajet : ${DEMO_ROUTE.name}`}
          </Text>
        </Pressable>}
      </View>

      {/* Bas : liste des incidents */}
      {!pickingLocation && (
        <View style={styles.bottom}>
          {selected && (
            <Pressable
              accessibilityRole="button"
              style={[styles.routeBtn, styles.removeBtn]}
              onPress={() => setRemovingIncident(selected)}
            >
              <Text style={styles.routeBtnText}>Retirer le signalement</Text>
            </Pressable>
          )}
          <IncidentList incidents={incidents} selectedId={selected?.id} onSelect={focusIncident} />
        </View>
      )}
      {removingIncident && (
        <ReportForm
          incident={removingIncident}
          onClose={() => setRemovingIncident(null)}
          onPublish={async ({ photo }) => {
            await removeReport(removingIncident.id, photo);
            setRemovingIncident(null);
            setSelectedId(null);
          }}
        />
      )}
      {reportCoordinate && (
        <ReportForm
          coordinate={reportCoordinate}
          onClose={() => setReportCoordinate(null)}
          onPublish={async (report) => {
            const incident = await submitReport(report);
            setReportCoordinate(null);
            focusIncident(incident);
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  top: {
    position: 'absolute',
    left: 12,
    right: 12,
    top: Platform.OS === 'ios' ? 56 : (StatusBar.currentHeight || 24) + 8,
  },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 28 },
  pin: {
    backgroundColor: 'white',
    borderRadius: 18,
    padding: 5,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  mapHint: { backgroundColor: 'white', padding: 12, borderRadius: 12, marginTop: 8 },
  routeBtn: {
    alignSelf: 'flex-start',
    marginTop: 8,
    backgroundColor: ROUTE_COLOR,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 20,
  },
  removeBtn: { backgroundColor: CLOSURE_COLOR, marginLeft: 12, marginBottom: 8 },
  routeBtnText: { color: 'white', fontWeight: '600' },
});
