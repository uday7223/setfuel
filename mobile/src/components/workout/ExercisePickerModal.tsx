import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import type { CatalogExercise, CatalogFilters } from '../../types';
import { exerciseCatalogService } from '../../services';
import { dashboard, spacing } from '../../theme';

const d = dashboard;

function titleCase(value: string): string {
  return value.replace(/\b\w/g, (c) => c.toUpperCase());
}

type ExercisePickerModalProps = {
  visible: boolean;
  onClose: () => void;
  onSelectExercise: (payload: { name: string; catalogId?: string }) => void | Promise<void>;
  onInspectExercise: (exercise: CatalogExercise) => void;
};

export function ExercisePickerModal({
  visible,
  onClose,
  onSelectExercise,
  onInspectExercise,
}: ExercisePickerModalProps) {
  const [query, setQuery] = useState('');
  const [selectedBodyPart, setSelectedBodyPart] = useState<string>('');
  const [filters, setFilters] = useState<CatalogFilters>({ bodyParts: [], equipment: [] });
  const [items, setItems] = useState<CatalogExercise[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    void exerciseCatalogService.getCatalogFilters().then((res) => {
      if (!cancelled) setFilters(res);
    });
    return () => {
      cancelled = true;
    };
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      setLoading(true);
      void exerciseCatalogService
        .searchCatalog({
          q: query,
          bodyPart: selectedBodyPart,
          limit: 40,
          offset: 0,
        })
        .then((res) => {
          if (!cancelled) {
            setItems(res.items);
            setTotal(res.total);
          }
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [visible, query, selectedBodyPart]);

  const handleAddCustom = useCallback(() => {
    const trimmed = query.trim();
    if (!trimmed) return;
    void onSelectExercise({ name: trimmed });
    setQuery('');
    onClose();
  }, [query, onClose, onSelectExercise]);

  const handlePick = useCallback(
    (item: CatalogExercise) => {
      void onSelectExercise({ name: titleCase(item.name), catalogId: item.id });
      setQuery('');
      onClose();
    },
    [onClose, onSelectExercise],
  );

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        style={[styles.backdrop, { backgroundColor: 'rgba(10,14,26,0.78)' }]}
        onPress={onClose}
      >
        <Pressable
          style={[styles.sheet, { backgroundColor: d.surfaceContainerLowest, borderColor: d.outlineGhost15 }]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={styles.header}>
            <Text style={[styles.title, { color: d.onSurface }]}>Add exercise</Text>
            <Pressable onPress={onClose} hitSlop={10} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={d.onSurfaceVariant} />
            </Pressable>
          </View>

          <View style={[styles.searchBox, { backgroundColor: d.surface, borderColor: d.outlineVariant }]}>
            <Ionicons name="search" size={18} color={d.outline} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search 1,300+ exercises or type custom..."
              placeholderTextColor={d.outline}
              style={[styles.searchInput, { color: d.onSurface }]}
              autoCorrect={false}
              returnKeyType="done"
            />
            {query.length > 0 ? (
              <Pressable onPress={() => setQuery('')} hitSlop={8}>
                <Ionicons name="close-circle" size={18} color={d.outline} />
              </Pressable>
            ) : null}
          </View>

          {filters.bodyParts.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.chipsScroll}
              contentContainerStyle={styles.chipsRow}
            >
              <Pressable
                onPress={() => setSelectedBodyPart('')}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: !selectedBodyPart ? d.primaryContainer : d.surfaceContainerHigh,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    { color: !selectedBodyPart ? '#fff' : d.onSurfaceVariant },
                  ]}
                >
                  All
                </Text>
              </Pressable>
              {filters.bodyParts.map((bp) => {
                const active = selectedBodyPart === bp;
                return (
                  <Pressable
                    key={bp}
                    onPress={() => setSelectedBodyPart(active ? '' : bp)}
                    style={[
                      styles.filterChip,
                      { backgroundColor: active ? d.primaryContainer : d.surfaceContainerHigh },
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        { color: active ? '#fff' : d.onSurfaceVariant },
                      ]}
                    >
                      {titleCase(bp)}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          ) : null}

          {query.trim().length > 0 ? (
            <Pressable
              onPress={handleAddCustom}
              style={[styles.customRow, { borderColor: d.outlineVariant, backgroundColor: d.surface }]}
            >
              <Ionicons name="add-circle-outline" size={20} color={d.primary} />
              <Text style={[styles.customText, { color: d.onSurface }]} numberOfLines={1}>
                Add custom: “{query.trim()}”
              </Text>
            </Pressable>
          ) : null}

          <View style={styles.metaRow}>
            <Text style={[styles.metaText, { color: d.outline }]}>
              {loading ? 'Searching…' : `${total} exercise${total === 1 ? '' : 's'}`}
            </Text>
          </View>

          {loading && items.length === 0 ? (
            <View style={styles.loadingWrap}>
              <ActivityIndicator size="small" color={d.primary} />
            </View>
          ) : (
            <FlatList
              data={items}
              keyExtractor={(item) => item.id}
              keyboardShouldPersistTaps="handled"
              style={styles.list}
              contentContainerStyle={styles.listContent}
              ListEmptyComponent={
                <Text style={[styles.emptyText, { color: d.onSurfaceVariant }]}>
                  No catalog matches. Use “Add custom” above to add it anyway.
                </Text>
              }
              renderItem={({ item }) => (
                <View style={[styles.row, { backgroundColor: d.surface }]}>
                  <Pressable onPress={() => handlePick(item)} style={styles.rowMain}>
                    {item.thumbnailUrl ? (
                      <Image
                        source={{ uri: item.thumbnailUrl }}
                        style={styles.thumb}
                        contentFit="cover"
                        cachePolicy="memory-disk"
                      />
                    ) : (
                      <View style={[styles.thumb, styles.thumbPlaceholder, { backgroundColor: d.surfaceContainerHigh }]}>
                        <Ionicons name="barbell-outline" size={20} color={d.outline} />
                      </View>
                    )}
                    <View style={styles.rowText}>
                      <Text style={[styles.rowTitle, { color: d.onSurface }]} numberOfLines={1}>
                        {titleCase(item.name)}
                      </Text>
                      <Text style={[styles.rowSub, { color: d.onSurfaceVariant }]} numberOfLines={1}>
                        {[item.target, item.equipment].filter(Boolean).map(titleCase).join(' • ')}
                      </Text>
                    </View>
                  </Pressable>
                  <Pressable
                    onPress={() => onInspectExercise(item)}
                    hitSlop={8}
                    accessibilityLabel={`View ${item.name} instructions`}
                    style={styles.infoBtn}
                  >
                    <Ionicons name="information-circle-outline" size={22} color={d.primary} />
                  </Pressable>
                </View>
              )}
            />
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.md,
  },
  sheet: {
    borderRadius: 20,
    borderWidth: 1,
    padding: spacing.lg,
    height: '82%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm + 2,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
  },
  closeBtn: {
    padding: 4,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    height: 44,
    marginBottom: spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 0,
  },
  chipsScroll: {
    flexGrow: 0,
    marginBottom: spacing.sm,
  },
  chipsRow: {
    gap: 8,
    paddingRight: spacing.sm,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  customRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    marginBottom: spacing.sm,
  },
  customText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  metaRow: {
    marginBottom: 6,
  },
  metaText: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    flex: 1,
  },
  listContent: {
    gap: 8,
    paddingBottom: spacing.md,
  },
  emptyText: {
    textAlign: 'center',
    fontSize: 13,
    marginTop: spacing.xl,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    padding: 8,
    gap: 8,
  },
  rowMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  thumb: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: '#fff',
  },
  thumbPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  rowSub: {
    fontSize: 12,
  },
  infoBtn: {
    padding: 6,
  },
});
