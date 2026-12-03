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

export default function App() {
  const mapRef = useRef(null);
  const { incidents, lastUpdated, loading, error, secondsLeft, refresh } = useTraffic();
  const [selectedId, setSelectedId] = useState(null);
  const [routeOn, setRouteOn] = useState(false);
  const [hasLocation, setHasLocation] = useState(false);

  // Position de l'utilisateur (facultative : on reste sur Paris sinon)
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
        onPress={() => setSelectedId(null)}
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
            description={inc.location}
            onPress={() => focusIncident(inc)}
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
        {routeOn && <RouteBanner routeName={DEMO_ROUTE.name} issues={routeIssues} />}
        <Pressable style={styles.routeBtn} onPress={toggleRoute}>
          <Text style={styles.routeBtnText}>
            {routeOn ? 'Masquer le trajet' : `Tester un trajet : ${DEMO_ROUTE.name}`}
          </Text>
        </Pressable>
      </View>

      {/* Bas : liste des incidents */}
      <View style={styles.bottom}>
        <IncidentList incidents={incidents} selectedId={selected?.id} onSelect={focusIncident} />
      </View>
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
  routeBtn: {
    alignSelf: 'flex-start',
    marginTop: 8,
    backgroundColor: ROUTE_COLOR,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 20,
  },
  routeBtnText: { color: 'white', fontWeight: '600' },
});
