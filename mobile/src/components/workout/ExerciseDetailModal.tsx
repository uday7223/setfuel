import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import type { CatalogExercise } from '../../types';
import { dashboard, spacing } from '../../theme';

const d = dashboard;

function titleCase(value: string): string {
  return value.replace(/\b\w/g, (c) => c.toUpperCase());
}

type ExerciseDetailModalProps = {
  exercise: CatalogExercise | null;
  onClose: () => void;
  onAdd?: (exercise: CatalogExercise) => void;
};

export function ExerciseDetailModal({ exercise, onClose, onAdd }: ExerciseDetailModalProps) {
  return (
    <Modal visible={!!exercise} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        style={[styles.backdrop, { backgroundColor: 'rgba(10,14,26,0.78)' }]}
        onPress={onClose}
      >
        <Pressable
          style={[styles.sheet, { backgroundColor: d.surfaceContainerLowest, borderColor: d.outlineGhost15 }]}
          onPress={(e) => e.stopPropagation()}
        >
          {exercise ? (
            <>
              <View style={styles.header}>
                <Text style={[styles.title, { color: d.onSurface }]} numberOfLines={2}>
                  {titleCase(exercise.name)}
                </Text>
                <Pressable onPress={onClose} hitSlop={10} style={styles.closeBtn}>
                  <Ionicons name="close" size={22} color={d.onSurfaceVariant} />
                </Pressable>
              </View>

              <ScrollView
                style={styles.scroll}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
              >
                {exercise.gifUrl || exercise.thumbnailUrl ? (
                  <View style={[styles.mediaWrap, { backgroundColor: '#ffffff' }]}>
                    <Image
                      source={{ uri: exercise.gifUrl ?? exercise.thumbnailUrl ?? undefined }}
                      placeholder={exercise.thumbnailUrl ? { uri: exercise.thumbnailUrl } : undefined}
                      style={styles.media}
                      contentFit="contain"
                      cachePolicy="memory-disk"
                    />
                  </View>
                ) : null}

                <View style={styles.chipRow}>
                  {exercise.bodyPart ? (
                    <View style={[styles.chip, { backgroundColor: d.surfaceContainerHigh }]}>
                      <Text style={[styles.chipText, { color: d.primary }]}>
                        {titleCase(exercise.bodyPart)}
                      </Text>
                    </View>
                  ) : null}
                  {exercise.target ? (
                    <View style={[styles.chip, { backgroundColor: d.surfaceContainerHigh }]}>
                      <Text style={[styles.chipText, { color: d.secondary }]}>
                        {titleCase(exercise.target)}
                      </Text>
                    </View>
                  ) : null}
                  {exercise.equipment ? (
                    <View style={[styles.chip, { backgroundColor: d.surfaceContainerHigh }]}>
                      <Text style={[styles.chipText, { color: d.onSurfaceVariant }]}>
                        {titleCase(exercise.equipment)}
                      </Text>
                    </View>
                  ) : null}
                </View>

                {exercise.secondaryMuscles.length > 0 ? (
                  <Text style={[styles.secondaryText, { color: d.onSurfaceVariant }]}>
                    Secondary: {exercise.secondaryMuscles.map(titleCase).join(', ')}
                  </Text>
                ) : null}

                {exercise.instructions.length > 0 ? (
                  <View style={styles.stepsBlock}>
                    <Text style={[styles.sectionLabel, { color: d.onSurface }]}>How to perform</Text>
                    {exercise.instructions.map((step, idx) => (
                      <View key={`${exercise.id}-step-${idx}`} style={styles.stepRow}>
                        <Text style={[styles.stepNum, { color: d.primary }]}>{idx + 1}.</Text>
                        <Text style={[styles.stepText, { color: d.onSurfaceVariant }]}>{step}</Text>
                      </View>
                    ))}
                  </View>
                ) : null}

                {exercise.attribution ? (
                  <Text style={[styles.attribution, { color: d.outline }]}>{exercise.attribution}</Text>
                ) : null}
              </ScrollView>

              {onAdd ? (
                <Pressable
                  onPress={() => onAdd(exercise)}
                  style={[styles.addBtn, { backgroundColor: d.primaryContainer }]}
                >
                  <Ionicons name="add" size={20} color="#fff" />
                  <Text style={styles.addBtnText}>Add to workout</Text>
                </Pressable>
              ) : null}
            </>
          ) : null}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  sheet: {
    borderRadius: 20,
    borderWidth: 1,
    padding: spacing.lg,
    maxHeight: '86%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  title: {
    flex: 1,
    fontSize: 19,
    fontWeight: '700',
    lineHeight: 24,
  },
  closeBtn: {
    padding: 4,
  },
  scroll: {
    flexGrow: 0,
  },
  scrollContent: {
    paddingBottom: spacing.md,
  },
  mediaWrap: {
    width: '100%',
    height: 220,
    borderRadius: 14,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  media: {
    width: '100%',
    height: '100%',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: spacing.sm,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  secondaryText: {
    fontSize: 13,
    marginBottom: spacing.md,
  },
  stepsBlock: {
    gap: 8,
    marginTop: spacing.xs,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  stepNum: {
    fontSize: 13,
    fontWeight: '700',
    width: 18,
  },
  stepText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
  },
  attribution: {
    fontSize: 11,
    marginTop: spacing.md,
    textAlign: 'center',
  },
  addBtn: {
    marginTop: spacing.sm,
    borderRadius: 14,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  addBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
});
