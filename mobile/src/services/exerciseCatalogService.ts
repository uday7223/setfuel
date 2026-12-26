/**
 * Exercise catalog service — queries Postgres via `/v1/exercise-catalog` when
 * `!USE_LOCAL`, and falls back to the lightweight bundled English subset when
 * `USE_LOCAL=true` or offline.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { CatalogExercise, CatalogFilters, CatalogSearchResponse } from '../types';
import fallbackData from '../data/exercisesCatalogFallback.json';
import { apiFetch, USE_LOCAL } from './api';

const FILTERS_CACHE_KEY = 'setfuel_exercise_catalog_filters_v1';
const DETAIL_CACHE_PREFIX = 'setfuel_exercise_catalog_item_';

const FALLBACK_EXERCISES = fallbackData as CatalogExercise[];

function searchFallback(params: {
  q?: string;
  bodyPart?: string;
  equipment?: string;
  limit?: number;
  offset?: number;
}): CatalogSearchResponse {
  const q = params.q?.trim().toLowerCase() ?? '';
  const bodyPart = params.bodyPart?.trim().toLowerCase() ?? '';
  const equipment = params.equipment?.trim().toLowerCase() ?? '';
  const limit = params.limit ?? 30;
  const offset = params.offset ?? 0;

  const filtered = FALLBACK_EXERCISES.filter((e) => {
    if (bodyPart && e.bodyPart.toLowerCase() !== bodyPart) return false;
    if (equipment && e.equipment.toLowerCase() !== equipment) return false;
    if (q) {
      const hay = `${e.name} ${e.target} ${e.bodyPart} ${e.equipment}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  }).sort((a, b) => a.name.localeCompare(b.name));

  return {
    items: filtered.slice(offset, offset + limit),
    total: filtered.length,
    limit,
    offset,
  };
}

function getFallbackFilters(): CatalogFilters {
  const bodyParts = [...new Set(FALLBACK_EXERCISES.map((e) => e.bodyPart).filter(Boolean))].sort();
  const equipment = [...new Set(FALLBACK_EXERCISES.map((e) => e.equipment).filter(Boolean))].sort();
  return { bodyParts, equipment };
}

export async function getCatalogFilters(): Promise<CatalogFilters> {
  if (USE_LOCAL) {
    return getFallbackFilters();
  }
  try {
    const res = await apiFetch<CatalogFilters>('/exercise-catalog/filters');
    await AsyncStorage.setItem(FILTERS_CACHE_KEY, JSON.stringify(res)).catch(() => {});
    return res;
  } catch {
    const cached = await AsyncStorage.getItem(FILTERS_CACHE_KEY).catch(() => null);
    if (cached) {
      return JSON.parse(cached) as CatalogFilters;
    }
    return getFallbackFilters();
  }
}

export async function searchCatalog(params: {
  q?: string;
  bodyPart?: string;
  equipment?: string;
  limit?: number;
  offset?: number;
}): Promise<CatalogSearchResponse> {
  if (USE_LOCAL) {
    return searchFallback(params);
  }
  const sp = new URLSearchParams();
  if (params.q?.trim()) sp.set('q', params.q.trim());
  if (params.bodyPart?.trim()) sp.set('bodyPart', params.bodyPart.trim());
  if (params.equipment?.trim()) sp.set('equipment', params.equipment.trim());
  sp.set('limit', String(params.limit ?? 30));
  sp.set('offset', String(params.offset ?? 0));

  try {
    return await apiFetch<CatalogSearchResponse>(`/exercise-catalog?${sp.toString()}`);
  } catch {
    // Graceful offline fallback so the picker stays usable at the gym
    return searchFallback(params);
  }
}

export async function getCatalogExerciseById(id: string): Promise<CatalogExercise | null> {
  const fallback = FALLBACK_EXERCISES.find((e) => e.id === id) ?? null;
  if (USE_LOCAL) {
    return fallback;
  }
  try {
    const item = await apiFetch<CatalogExercise>(`/exercise-catalog/${encodeURIComponent(id)}`);
    await AsyncStorage.setItem(`${DETAIL_CACHE_PREFIX}${id}`, JSON.stringify(item)).catch(() => {});
    return item;
  } catch {
    const cached = await AsyncStorage.getItem(`${DETAIL_CACHE_PREFIX}${id}`).catch(() => null);
    if (cached) {
      return JSON.parse(cached) as CatalogExercise;
    }
    return fallback;
  }
}
