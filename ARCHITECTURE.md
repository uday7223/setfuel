# SetFuel — project architecture

Living reference for how the repo is organized and how to extend it. **Update this file** when you add navigators, major screens, global state, or backend integration.

## What SetFuel is

- **Product**: Daily **workout** logging (exercises → sets with reps / kg) and **diet** logging (meals + calories), Android-first.
- **Current phase**: Mobile UI and **local-only** state; **placeholder** Google sign-in; `backend/` is reserved for Node + PostgreSQL later.

## Repository layout

```text
setfuel/
├── ARCHITECTURE.md      # This file
├── README.md            # Setup, EAS builds, changelog-style features
├── RELEASE_NOTES.md
├── backend/             # Placeholder — API + Postgres (future)
└── mobile/              # Expo SDK 54 + React Native + TypeScript
    ├── App.tsx          # Root providers + navigation container (imports `global.css`)
    ├── index.ts         # Expo registerRootComponent → App
    ├── app.json         # Expo config (name, slug, Android package, EAS projectId)
    ├── babel.config.js  # `nativewind` + `jsxImportSource: nativewind`, Reanimated plugin
    ├── metro.config.js  # `withNativeWind` (Tailwind / CSS entry)
    ├── tailwind.config.js
    ├── global.css       # `@tailwind` directives (NativeWind)
    ├── nativewind-env.d.ts
    ├── eas.json         # EAS Build profiles (e.g. preview APK)
    ├── assets/
    └── src/
        ├── components/ui/   # Reusable UI primitives
        ├── context/         # Global React context (auth only today)
        ├── data/            # Static / reference data (routines)
        ├── navigation/      # Navigators + typed param lists
        ├── screens/         # Feature screens by domain
        ├── services/        # Async service layer (API-ready, local fallback)
        ├── types/           # Shared TypeScript types (API contracts)
        └── theme/           # Design tokens (colors, spacing)
```

## Mobile stack

| Layer | Choice |
|--------|--------|
| Runtime | Expo ~54, React 19, React Native 0.81 |
| Language | TypeScript (`strict: true`, no path aliases — use relative imports) |
| Navigation | `@react-navigation/native`, native stack, bottom tabs |
| Icons | `@expo/vector-icons` (Ionicons on tabs) |
| Safe area | `react-native-safe-area-context` |
| Styling | **NativeWind v4** (Tailwind CSS utilities via `className`) + `react-native-reanimated` (required peer); see `tailwind.config.js` / `global.css` |
| Global UI state | `AuthContext` only |

## Bootstrap chain

1. `mobile/index.ts` → `registerRootComponent(App)`.
2. `mobile/App.tsx` wraps:
   - `SafeAreaProvider`
   - `AuthProvider` (`src/context/AuthContext.tsx`)
   - `NavigationContainer`
   - `StatusBar` (Expo)
   - `RootNavigator`

## Navigation model

Single **root native stack** switches entire trees based on auth (no nested auth stack today).

```mermaid
flowchart TB
  subgraph signedOut [Signed out]
    Login[LoginScreen]
  end
  subgraph signedIn [Signed in]
    Tabs[MainTabNavigator]
    Home[HomeScreen]
    Workout[WorkoutTrackerScreen]
    Diet[DietTrackerScreen]
    Tabs --> Home
    Tabs --> Workout
    Tabs --> Diet
  end
  Root[RootNavigator] --> signedOut
  Root --> signedIn
```

| Navigator | File | Responsibility |
|-----------|------|------------------|
| Root stack | `src/navigation/RootNavigator.tsx` | `Login` vs `Main` (tabs); `headerShown: false`, fade animation |
| Tabs | `src/navigation/MainTabNavigator.tsx` | Home, Workout, Diet + tab bar styling from theme |

**Types**: `src/navigation/types.ts` — `RootStackParamList`, `MainTabParamList`. When adding a screen, update these and the relevant navigator.

## Types (`src/types/`)

Shared TypeScript interfaces that serve as the **contract between frontend and backend**. Every service function and screen component imports from here — not from inline definitions.

| File | Key exports |
|------|-------------|
| `meal.ts` | `Meal`, `CreateMealPayload`, `Macros`, `DailySummary` |
| `workout.ts` | `SetEntry`, `ExerciseEntry`, `WorkoutSession`, `PersonalRoutine`, `RoutineBlock` |
| `user.ts` | `UserProfile`, `DashboardSummary` |
| `index.ts` | Barrel re-export of all types |

When defining new features, **add types here first** — they are the source of truth for API shape and screen props.

## Services (`src/services/`)

Async service layer that **wraps all data operations**. Currently backed by local seed data; designed so each function body can be swapped to an `apiFetch()` call when the backend is ready.

| File | Responsibility |
|------|----------------|
| `api.ts` | Base fetch client (`apiFetch`), auth token management, `USE_LOCAL` flag, `localId()` helper |
| `mealService.ts` | `getMeals()`, `addMeal()`, `removeMeal()`, `getDailySummary()`, `DAILY_GOAL_KCAL` |
| `workoutService.ts` | `getPrograms()`, `startSession()`, `endSession()`, `addExercise(name, catalogId?)`, `addSet()`, `updateSet()`, `toggleSetDone()` |
| `exerciseCatalogService.ts` | `searchCatalog()`, `getCatalogFilters()`, `getCatalogExerciseById()` — API-first with AsyncStorage cache + `exercisesCatalogFallback.json` offline fallback |
| `userService.ts` | `getProfile()`, `getDashboardSummary()`, `PLACEHOLDER_AVATAR` |
| `routinesStorage.ts` | `loadRoutines()`, `saveRoutines()`, `resetRoutinesToDefaults()` — AsyncStorage-backed program list |
| `index.ts` | Barrel re-export |

**API integration playbook:**
1. Set `BASE_URL` in `api.ts` to your server.
2. Set `USE_LOCAL = false`.
3. Uncomment the `apiFetch()` lines in each service function.
4. Each screen already handles loading / error states — no UI changes needed.

## State and persistence

| Concern | Where | Notes |
|---------|--------|--------|
| Signed in flag | `AuthContext` | `signInWithGooglePlaceholder`, `signOut` — replace with real OAuth + tokens later |
| Workout session | `WorkoutTrackerScreen` local `useState` via service calls | Exercises, sets, modals; service layer is async-ready |
| Workout programs | `routinesStorage` + `WorkoutTrackerScreen` | Persist in AsyncStorage; **new installs start with an empty list**; user adds programs or taps “Use sample programs”; `resetRoutinesToDefaults()` loads `personalRoutines.ts` |
| Meals list | `DietTrackerScreen` local `useState` via `mealService` | Fetches seed meals on mount; add/remove go through service |
| Dashboard data | `HomeScreen` local `useState` via `userService` | Profile + summary fetched on mount |

**Rule of thumb**: New **cross-screen** or **survive-restart** data should eventually live in **API + cache** (e.g. TanStack Query) or **device storage** — not scattered screen state. The service layer is the bridge: screens call services, services call API or local storage.

## UI system

- **Global theme (single source of truth)**: `src/theme/designTokens.json` — all color hex values. **`colors.ts`** maps them to the `colors` object used in `StyleSheet` code (semantic names + a few legacy aliases like `background`, `text`, `border`). **`tailwind.config.js`** reads the same JSON so NativeWind utilities stay in sync. **`authLanding`** is the dark palette for `LoginScreen` only. **`dashboard`** is the dark palette plus light header chrome from Stitch; **all three main screens** (`HomeScreen`, `WorkoutTrackerScreen`, `DietTrackerScreen`) use it.
- **Typography scale (Stitch)**: `src/theme/typography.ts` — Inter / Manrope roles and sizes; wire `expo-font` when you load those families.
- **Spacing**: `src/theme/spacing.ts`, re-exported from `src/theme/index.ts`.
- **Barrel**: `src/theme/index.ts` exports `colors`, `spacing`, `typography`, and `designTokens`.
- **Tailwind**: use semantic names (e.g. `bg-surface`, `text-on-surface`, `bg-surface-container-lowest`) per `tailwind.config.js`.
- **Primitives** (`src/components/ui/`):
  - `Card` — surface, border, light shadow
  - `PrimaryButton` — variants `primary` | `outline` | `google`, loading state
  - `TextField` — label + styled `TextInput`

**Styling**: Prefer **NativeWind** (`className="..."`) for new UI; legacy screens may still use `StyleSheet` until migrated. After changing Tailwind config, restart Metro with cache clear (`npx expo start -c`) if styles do not update.

## Screens (by domain)

| Screen | Path | Role |
|--------|------|------|
| Login | `screens/auth/LoginScreen.tsx` | Placeholder Google CTA → `signInWithGooglePlaceholder` |
| Home | `screens/home/HomeScreen.tsx` | Dashboard cards, tab jumps, sign out |
| Workout | `screens/workout/WorkoutTrackerScreen.tsx` | Programs (editable, persisted locally), session log, modals |
| Diet | `screens/diet/DietTrackerScreen.tsx` | Meal list, kcal total, log/quick-add modal |

## Data files

| File | Role |
|------|------|
| `src/data/personalRoutines.ts` | Refreshed 6-day split (`PERSONAL_ROUTINES`: Chest, Back, Shoulders, Arms, Legs, Core), `ROUTINE_CATALOG_IDS`, `resolveCatalogIdForName()`, `flattenRoutineItems()` |
| `src/data/exercisesCatalogFallback.json` | Curated 47-exercise English-only fallback (`50.4 KB`) used when `USE_LOCAL=true` or offline |

## Workout components (`src/components/workout/`)

| File | Role |
|------|------|
| `ExercisePickerModal.tsx` | Searchable catalog picker with body-part filter chips, `expo-image` thumbnails, info button, and custom-exercise fallback |
| `ExerciseDetailModal.tsx` | Animated GIF (`expo-image`), muscle/equipment chips, English step-by-step instructions, and attribution |

**New users** get an empty program list; the Workout screen offers **Add program** and optional **Use sample programs** (loads this file via `resetRoutinesToDefaults()`). Edits persist in AsyncStorage. When the backend arrives, replace `routinesStorage` with API sync.

## Backend (future)

See `backend/README.md`. Planned: REST or tRPC, Postgres, Google token verification.

**Integration path**: The service layer (`src/services/`) is designed for a minimal switchover:
1. Configure `BASE_URL` and flip `USE_LOCAL` in `api.ts`.
2. Uncomment the `apiFetch()` calls in each service.
3. Wire `setAuthToken()` from the auth flow after Google sign-in.
4. Screens already handle async loading — no UI rewrites needed.

## Builds

- Local: `cd mobile && npm install && npx expo start` (see `README.md`).
- Preview APK: `npm run build:android:preview` (EAS), configured in `mobile/eas.json`.

## Playbook: add a new feature

1. **Screen-only feature**  
   Add screen under `src/screens/<domain>/`, compose `Card` / `PrimaryButton` / `TextField`, use theme tokens.

2. **New tab**  
   Extend `MainTabParamList` in `types.ts`, register `Tab.Screen` in `MainTabNavigator.tsx`, create screen component.

3. **New stack screen inside the app** (e.g. settings)  
   Either nest a stack inside `Main` or add a stack navigator wrapping tabs — update `types.ts` and param lists accordingly; document the choice here.

4. **Shared UI**  
   If used in 2+ places, extract to `src/components/ui/` or `src/components/<feature>/`.

5. **Auth-dependent UI**  
   Keep using `useAuth()`; avoid duplicating sign-in checks outside `RootNavigator` unless you introduce a split layout.

6. **After structural change**  
   Bump `ARCHITECTURE.md` (this file) and, for user-facing behavior, `README.md` / `RELEASE_NOTES.md` as appropriate.

## Related docs

- `README.md` — commands, folder summary, product decisions, roadmap hints.
- `backend/README.md` — future API scope.
- `mobile/app.json` — versioning and Android package name for releases.
