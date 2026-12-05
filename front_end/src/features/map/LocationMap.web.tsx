import type { Map as WebMap } from 'maplibre-gl';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import 'maplibre-gl/dist/maplibre-gl.css';

import { StatePanel } from '@/shared/components/StatePanel';
import { Radius, Ratio, Size } from '@/shared/constants/theme';
import { useTheme } from '@/shared/hooks/useTheme';

import type { LocationMapProps } from './locationMapTypes';

export function LocationMap({ buildings, selected, onSelect }: LocationMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<WebMap | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const theme = useTheme();

  useEffect(() => {
    let disposed = false;
    let instance: WebMap | undefined;

    // Only load the browser library after mounting; Expo also renders this screen on the server.
    void import('maplibre-gl')
      .then((lib) => {
        if (disposed || !container.current) return;
        setReady(false);
        setFailed(false);
        instance = new lib.Map({
          container: container.current,
          style: 'https://tiles.openfreemap.org/styles/positron',
          center: [-84.775, 43.583],
          zoom: 14,
          attributionControl: { compact: false },
          dragRotate: false,
          pitchWithRotate: false,
        });
        map.current = instance;
        instance.addControl(new lib.NavigationControl({ showCompass: false }), 'top-right');
        // After the style loads, errors are single tiles (e.g. a brief network drop), not a dead map.
        instance.on('error', () => {
          if (!disposed && !instance?.isStyleLoaded()) setFailed(true);
        });
        instance.on('load', () => {
          if (disposed || !instance) return;
          instance.addSource('buildings', {
            type: 'geojson',
            data: {
              type: 'FeatureCollection',
              features: buildings.flatMap((building) =>
                building.outline
                  ? [
                      {
                        type: 'Feature',
                        properties: { id: building.id },
                        geometry: building.outline,
                      },
                    ]
                  : [],
              ),
            },
          });
          const fill = { 'fill-color': theme.mapHighlight };
          instance.addLayer({
            id: 'building-fill',
            type: 'fill',
            source: 'buildings',
            paint: { ...fill, 'fill-opacity': 0.12 },
          });
          instance.addLayer({
            id: 'building-edge',
            type: 'line',
            source: 'buildings',
            paint: { 'line-color': theme.mapHighlight, 'line-width': 1 },
          });
          // Only the selected building; its filter is updated when the selection changes.
          instance.addLayer({
            id: 'building-selected',
            type: 'fill',
            source: 'buildings',
            paint: { ...fill, 'fill-opacity': 0.4 },
            filter: ['==', ['get', 'id'], -1],
          });
          instance.on('click', 'building-fill', (event) => {
            const id = event.features?.[0]?.properties?.id;
            if (typeof id === 'number') onSelect(id);
          });
          setReady(true);
        });

        const bounds = new lib.LngLatBounds();
        for (const building of buildings) {
          bounds.extend([building.longitude, building.latitude]);
          const button = document.createElement('button');
          button.type = 'button';
          button.setAttribute('aria-label', building.name);
          button.title = building.name;
          // A generous transparent hit area surrounds the visible dot.
          Object.assign(button.style, {
            width: `${Size.touchTargetMin}px`,
            height: `${Size.touchTargetMin}px`,
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            display: 'grid',
            placeItems: 'center',
          });
          const dot = document.createElement('span');
          Object.assign(dot.style, {
            width: '16px',
            height: '16px',
            borderRadius: '50%',
            background: theme.primary,
            border: '2px solid white',
            boxShadow: '0 1px 4px #0008',
          });
          button.append(dot);
          button.addEventListener('click', () => onSelect(building.id));
          new lib.Marker({ element: button })
            .setLngLat([building.longitude, building.latitude])
            .addTo(instance);
        }
        if (!bounds.isEmpty())
          instance.fitBounds(bounds, { padding: 45, maxZoom: 16, duration: 0 });
      })
      .catch(() => {
        if (!disposed) setFailed(true);
      });

    return () => {
      disposed = true;
      map.current = null;
      instance?.remove();
    };
  }, [buildings, onSelect, theme.primary, attempt]);

  useEffect(() => {
    if (!ready) return;
    map.current?.setFilter('building-selected', ['==', ['get', 'id'], selected?.id ?? -1]);
    if (selected) {
      map.current?.jumpTo({ center: [selected.longitude, selected.latitude], zoom: 17 });
    }
  }, [ready, selected]);

  return (
    <View>
      <div
        ref={container}
        aria-label="Campus building map"
        style={{
          width: '100%',
          aspectRatio: Ratio.mapWidthToHeight,
          borderRadius: Radius.map,
          overflow: 'hidden',
        }}
      />
      {failed && (
        <StatePanel
          variant="error"
          title="Map background couldn't load"
          message="You can still search the building list. Check your connection and try again."
          actionLabel="Reload map"
          onAction={() => setAttempt((value) => value + 1)}
        />
      )}
    </View>
  );
}
