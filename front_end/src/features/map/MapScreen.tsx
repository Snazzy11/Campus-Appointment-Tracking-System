import { Link, router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { getSavedPlaces, savePlace, unsavePlace } from '@/features/locations/locationService';
import type { Location } from '@/features/locations/types';
import { ActionRow } from '@/shared/components/ActionRow';
import { Button } from '@/shared/components/Button';
import { DetailCard } from '@/shared/components/DetailCard';
import { Screen } from '@/shared/components/Screen';
import { ScreenHeader } from '@/shared/components/ScreenHeader';
import { StatePanel } from '@/shared/components/StatePanel';
import { TextField } from '@/shared/components/TextField';
import { ThemedText } from '@/shared/components/ThemedText';
import { Spacing } from '@/shared/constants/theme';
import { useIsWideScreen } from '@/shared/hooks/useIsWideScreen';

import { LocationMap } from './LocationMap';
import { getCampusBuildings } from './mapService';

export function MapScreen() {
  const { destination } = useLocalSearchParams<{ destination?: string }>();
  const [buildings, setBuildings] = useState<Location[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);
  const [search, setSearch] = useState('');
  const [savedIds, setSavedIds] = useState<number[]>([]);
  const [saveFailed, setSaveFailed] = useState(false);
  const isWide = useIsWideScreen();

  useEffect(() => {
    let active = true;
    getCampusBuildings()
      .then((data) => {
        if (!active) return;
        setBuildings(data);
        setStatus('ready');
      })
      .catch(() => {
        if (active) setStatus('error');
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  // Ensure if saved request fails the map still works
  useEffect(() => {
    getSavedPlaces()
      .then((places) => setSavedIds(places.map((place) => place.id)))
      .catch(() => {});
  }, []);

  const selectBuilding = useCallback((id: number) => {
    setSaveFailed(false);
    router.setParams({ destination: String(id) });
  }, []);

  // Updates the button right away, and puts it back if the request fails.
  async function toggleSaved(id: number) {
    const wasSaved = savedIds.includes(id);
    const without = (ids: number[]) => ids.filter((savedId) => savedId !== id);
    setSaveFailed(false);
    setSavedIds((ids) => (wasSaved ? without(ids) : [...ids, id]));
    try {
      await (wasSaved ? unsavePlace(id) : savePlace(id));
    } catch {
      setSavedIds((ids) => (wasSaved ? [...ids, id] : without(ids)));
      setSaveFailed(true);
    }
  }

  // Keep older saved-place URLs working while new links use database IDs.
  const legacyName =
    destination === 'library'
      ? 'CMU Park Library'
      : destination === 'student-union'
        ? 'Bovee University Center'
        : undefined;
  const selected = buildings.find(
    (building) => String(building.id) === destination || building.name === legacyName,
  );
  const matches = buildings.filter((building) =>
    building.name.toLowerCase().includes(search.trim().toLowerCase()),
  );

  function retry() {
    setStatus('loading');
    setAttempt((value) => value + 1);
  }

  return (
    <Screen width="wide" hasTabBar>
      <ScreenHeader
        eyebrow="CATS / CAMPUS COMPANION"
        title="Find your way"
        subtitle="Explore campus buildings and choose your next stop."
      />
      {status === 'loading' && <StatePanel variant="loading" title="Loading campus buildings" />}
      {status === 'error' && (
        <StatePanel
          variant="error"
          title="Buildings couldn't load"
          message="Check your connection and try again."
          actionLabel="Try again"
          onAction={retry}
        />
      )}
      {status === 'ready' && buildings.length === 0 && (
        <StatePanel
          variant="empty"
          title="No campus buildings available yet"
          actionLabel="Try again"
          onAction={retry}
        />
      )}
      {status === 'ready' && buildings.length > 0 && (
        <View style={[styles.content, isWide && styles.wide]}>
          <View style={styles.map}>
            <LocationMap buildings={buildings} selected={selected} onSelect={selectBuilding} />
            <ThemedText type="caption" themeColor="textSecondary">
              Building locations:{' '}
              <Link href="https://www.openstreetmap.org/copyright">
                © OpenStreetMap contributors
              </Link>
              .
            </ThemedText>
          </View>
          <View style={styles.details}>
            {selected ? (
              <DetailCard title={selected.name}>
                <ThemedText type="caption">
                  Selected building. Its marker is centered on the map.
                </ThemedText>
                <Button
                  label={savedIds.includes(selected.id) ? 'Saved · Tap to remove' : 'Save place'}
                  variant="secondary"
                  onPress={() => toggleSaved(selected.id)}
                />
                {saveFailed && (
                  <ThemedText type="caption" themeColor="danger">
                    Couldn’t update your saved places. Try again.
                  </ThemedText>
                )}
              </DetailCard>
            ) : destination ? (
              <StatePanel
                variant="empty"
                title="Building not found"
                message="Search for another campus building below."
              />
            ) : (
              <ThemedText type="body">Tap a marker or choose a building below.</ThemedText>
            )}
            <TextField
              label="Find a building"
              placeholder="Search by building name"
              value={search}
              onChangeText={setSearch}
            />
            {matches.slice(0, 8).map((building) => (
              <ActionRow
                key={building.id}
                title={building.name}
                subtitle={selected?.id === building.id ? 'Selected' : 'Show on map'}
                onPress={() => selectBuilding(building.id)}
              />
            ))}
            <ThemedText type="caption" themeColor="textSecondary">
              {matches.length === 0
                ? 'No matching buildings.'
                : `Showing ${Math.min(matches.length, 8)} of ${matches.length} buildings. Type to narrow the list.`}
            </ThemedText>
            <Button
              label="View saved places"
              variant="secondary"
              onPress={() => router.push('/saved-places')}
            />
          </View>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: Spacing.xl },
  wide: { flexDirection: 'row', alignItems: 'flex-start' },
  map: { flex: 3, gap: Spacing.sm },
  details: { flex: 2, gap: Spacing.md },
});
