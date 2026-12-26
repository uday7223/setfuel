/**
 * Idempotently seeds `exercise_catalog` from `backend/data/exercises.en.json`.
 *
 * Usage:
 *   npm run db:seed:exercises
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import pg from 'pg';
import 'dotenv/config';

type SeedExercise = {
  id: string;
  name: string;
  category: string;
  bodyPart: string;
  equipment: string;
  target: string;
  muscleGroup: string;
  secondaryMuscles: string[];
  instructions: string[];
  imagePath: string;
  gifPath: string;
  attribution: string;
};

const databaseUrl = process.env.DATABASE_URL?.trim();
if (!databaseUrl) {
  console.error('DATABASE_URL is required');
  process.exit(1);
}

const dataPath = join(process.cwd(), 'data', 'exercises.en.json');
const exercises = JSON.parse(readFileSync(dataPath, 'utf8')) as SeedExercise[];

const pool = new pg.Pool({ connectionString: databaseUrl });

try {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const BATCH_SIZE = 200;
    let total = 0;

    for (let i = 0; i < exercises.length; i += BATCH_SIZE) {
      const batch = exercises.slice(i, i + BATCH_SIZE);
      const values: unknown[] = [];
      const placeholders = batch.map((e, idx) => {
        const base = idx * 12;
        values.push(
          e.id,
          e.name,
          e.category ?? '',
          e.bodyPart ?? '',
          e.equipment ?? '',
          e.target ?? '',
          e.muscleGroup ?? '',
          Array.isArray(e.secondaryMuscles) ? e.secondaryMuscles : [],
          Array.isArray(e.instructions) ? e.instructions : [],
          e.imagePath ?? '',
          e.gifPath ?? '',
          e.attribution ?? '',
        );
        return `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5}, $${base + 6}, $${base + 7}, $${base + 8}::text[], $${base + 9}::text[], $${base + 10}, $${base + 11}, $${base + 12}, now())`;
      });

      await client.query(
        `INSERT INTO exercise_catalog (
           id, name, category, body_part, equipment, target_muscle,
           muscle_group, secondary_muscles, instructions, image_path, gif_path, attribution, updated_at
         )
         VALUES ${placeholders.join(', ')}
         ON CONFLICT (id) DO UPDATE SET
           name = EXCLUDED.name,
           category = EXCLUDED.category,
           body_part = EXCLUDED.body_part,
           equipment = EXCLUDED.equipment,
           target_muscle = EXCLUDED.target_muscle,
           muscle_group = EXCLUDED.muscle_group,
           secondary_muscles = EXCLUDED.secondary_muscles,
           instructions = EXCLUDED.instructions,
           image_path = EXCLUDED.image_path,
           gif_path = EXCLUDED.gif_path,
           attribution = EXCLUDED.attribution,
           updated_at = now()`,
        values,
      );
      total += batch.length;
    }

    await client.query('COMMIT');
    console.log(`Seeded ${total} exercises into exercise_catalog.`);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
} finally {
  await pool.end();
}
