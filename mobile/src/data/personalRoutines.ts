/**
 * Default training split — every exercise matches an exact entry in `exercise_catalog`
 * (from `hasaneyldrm/exercises-dataset`, English-only).
 *
 * Names are formatted for readability; `ROUTINE_CATALOG_IDS` maps each lowercase
 * exercise name to its catalog ID so sessions can link thumbnails, GIFs, and instructions.
 */

import type { PersonalRoutine, RoutineBlock } from '../types';

export type { PersonalRoutine, RoutineBlock };

export const ROUTINE_CATALOG_IDS: Record<string, string> = {
  'barbell bench press': '0025',
  'dumbbell incline bench press': '0314',
  'barbell incline bench press': '0047',
  'barbell decline bench press': '0033',
  'dumbbell fly': '0308',
  'cable middle fly': '0188',
  'chest dip': '0251',
  'push-up': '0662',
  'incline push-up': '0493',
  'decline push-up': '0279',
  'pull-up': '0652',
  'cable lat pulldown full range of motion': '2330',
  'cable seated row': '0861',
  'barbell bent over row': '0027',
  'dumbbell one arm bent-over row': '0292',
  'cable rear delt row (with rope)': '0203',
  'barbell shrug': '0095',
  'dumbbell arnold press': '2137',
  'barbell seated overhead press': '0091',
  'dumbbell lateral raise': '0334',
  'dumbbell front raise': '0310',
  'dumbbell rear fly': '0378',
  'dumbbell biceps curl': '0294',
  'ez barbell curl': '0447',
  'dumbbell hammer curl': '0313',
  'barbell preacher curl': '0070',
  'barbell lying triceps extension skull crusher': '0060',
  'cable pushdown (with rope attachment)': '0200',
  'cable pushdown': '0201',
  'dumbbell lying triceps extension': '0351',
  'barbell full squat': '0043',
  'barbell romanian deadlift': '0085',
  'lever leg extension': '0585',
  'lever lying leg curl': '0586',
  'lever standing calf raise': '0605',
  'hanging leg raise': '0472',
  'cable kneeling crunch': '0175',
  'russian twist': '0687',
  'dead bug': '0276',
  'weighted front plank': '2135',
};

export function resolveCatalogIdForName(name: string): string | undefined {
  return ROUTINE_CATALOG_IDS[name.trim().toLowerCase()];
}

export const PERSONAL_ROUTINES: PersonalRoutine[] = [
  {
    id: 'chest-mon',
    title: 'Chest',
    dayLabel: 'Monday',
    blocks: [
      {
        heading: 'Compound',
        items: [
          'Barbell Bench Press',
          'Dumbbell Incline Bench Press',
          'Barbell Decline Bench Press',
          'Chest Dip',
        ],
      },
      {
        heading: 'Isolation & Finisher',
        items: [
          'Cable Middle Fly',
          'Dumbbell Fly',
          'Push-up',
        ],
      },
    ],
  },
  {
    id: 'back-tue',
    title: 'Back',
    dayLabel: 'Tuesday',
    blocks: [
      {
        heading: 'Vertical Pull',
        items: [
          'Pull-up',
          'Cable Lat Pulldown Full Range Of Motion',
        ],
      },
      {
        heading: 'Horizontal Pull & Traps',
        items: [
          'Barbell Bent Over Row',
          'Cable Seated Row',
          'Dumbbell One Arm Bent-Over Row',
          'Cable Rear Delt Row (With Rope)',
          'Barbell Shrug',
        ],
      },
    ],
  },
  {
    id: 'shoulders-wed',
    title: 'Shoulders',
    dayLabel: 'Wednesday',
    blocks: [
      {
        heading: 'Pressing',
        items: [
          'Barbell Seated Overhead Press',
          'Dumbbell Arnold Press',
        ],
      },
      {
        heading: 'Raises & Rear Delts',
        items: [
          'Dumbbell Lateral Raise',
          'Dumbbell Front Raise',
          'Dumbbell Rear Fly',
          'Cable Rear Delt Row (With Rope)',
        ],
      },
    ],
  },
  {
    id: 'arms-thu',
    title: 'Arms',
    dayLabel: 'Thursday',
    blocks: [
      {
        heading: 'Biceps',
        items: [
          'EZ Barbell Curl',
          'Dumbbell Biceps Curl',
          'Dumbbell Hammer Curl',
          'Barbell Preacher Curl',
        ],
      },
      {
        heading: 'Triceps',
        items: [
          'Barbell Lying Triceps Extension Skull Crusher',
          'Cable Pushdown (With Rope Attachment)',
          'Dumbbell Lying Triceps Extension',
        ],
      },
    ],
  },
  {
    id: 'legs-fri',
    title: 'Legs',
    dayLabel: 'Friday',
    blocks: [
      {
        heading: 'Compound',
        items: [
          'Barbell Full Squat',
          'Barbell Romanian Deadlift',
        ],
      },
      {
        heading: 'Accessories',
        items: [
          'Lever Leg Extension',
          'Lever Lying Leg Curl',
          'Lever Standing Calf Raise',
        ],
      },
    ],
  },
  {
    id: 'core-sat',
    title: 'Core',
    dayLabel: 'Saturday',
    blocks: [
      {
        heading: 'Abs & Stability',
        items: [
          'Hanging Leg Raise',
          'Cable Kneeling Crunch',
          'Russian Twist',
          'Dead Bug',
          'Weighted Front Plank',
        ],
      },
    ],
  },
];

export function flattenRoutineItems(routine: PersonalRoutine): string[] {
  return routine.blocks.flatMap((b) => b.items);
}
