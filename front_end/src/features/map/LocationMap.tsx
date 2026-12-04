import { useEffect, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import MapView, { Marker, Polygon } from 'react-native-maps';

import { Radius, Ratio } from '@/shared/constants/theme';
import { useTheme } from '@/shared/hooks/useTheme';

import type { LocationMapProps } from './locationMapTypes';

// GeoJSON rings are [lon, lat] pairs; react-native-maps wants { latitude, longitude }.
function toLatLngs(ring: number[][]) {
  return ring.map(([longitude, latitude]) => ({ latitude, longitude }));
}

// Expo resolves LocationMap.web.tsx instead when this is imported in the browser.
export function LocationMap({ buildings, selected, onSelect }: LocationMapProps) {
  const map = useRef<MapView>(null);
  const [ready, setReady] = useState(false);
  const theme = useTheme();

  useEffect(() => {
    if (!ready) return;
    if (selected) {
      map.current?.animateToRegion({ ...selected, latitudeDelta: 0.004, longitudeDelta: 0.004 });
    } else if (buildings.length) {
      map.current?.fitToCoordinates(buildings, {
        edgePadding: { top: 50, right: 50, bottom: 50, left: 50 },
        animated: false,
      });
    }
  }, [buildings, selected, ready]);

  return (
    <MapView
      ref={map}
      style={styles.map}
      initialRegion={{
        latitude: 43.583,
        longitude: -84.775,
        latitudeDelta: 0.025,
        longitudeDelta: 0.025,
      }}
      onMapReady={() => setReady(true)}
      rotateEnabled={false}
      pitchEnabled={false}
    >
      {buildings.flatMap((building) =>
        (building.outline?.coordinates ?? []).map(([outside, ...holes], index) => (
          <Polygon
            key={`${building.id}-${index}`}
            coordinates={toLatLngs(outside)}
            holes={holes.map(toLatLngs)}
            // 8-digit hex: the last two digits are the fill's opacity.
            fillColor={theme.primary + (selected?.id === building.id ? '66' : '22')}
            strokeColor={theme.primary}
            strokeWidth={1}
            tappable
            onPress={() => onSelect(building.id)}
          />
        )),
      )}
      {buildings.map((building) => (
        <Marker
          key={building.id}
          coordinate={building}
          title={building.name}
          pinColor={selected?.id === building.id ? theme.primary : theme.textSecondary}
          onPress={() => onSelect(building.id)}
        />
      ))}
    </MapView>
  );
}

const styles = StyleSheet.create({
  map: { width: '100%', aspectRatio: Ratio.mapWidthToHeight, borderRadius: Radius.map },
});
