import { Router } from 'express';
import { config } from '../../config.js';
import { getPool } from '../../db/pool.js';
import { logger } from '../../lib/logger.js';

export const exerciseCatalogRouter = Router();

const log = logger.child({ module: 'exerciseCatalog' });

interface CatalogRow {
  id: string;
  name: string;
  category: string;
  body_part: string;
  equipment: string;
  target_muscle: string;
  muscle_group: string;
  secondary_muscles: string[];
  instructions: string[];
  image_path: string;
  gif_path: string;
  attribution: string;
}

function resolveMediaUrl(relativePath: string): string | null {
  const cleaned = relativePath.trim().replace(/^\/+/, '');
  if (!cleaned) return null;
  return `${config.exerciseMediaBaseUrl}/${cleaned}`;
}

function mapCatalogRow(row: CatalogRow) {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    bodyPart: row.body_part,
    equipment: row.equipment,
    target: row.target_muscle,
    muscleGroup: row.muscle_group,
    secondaryMuscles: Array.isArray(row.secondary_muscles) ? row.secondary_muscles : [],
    instructions: Array.isArray(row.instructions) ? row.instructions : [],
    thumbnailUrl: resolveMediaUrl(row.image_path),
    gifUrl: resolveMediaUrl(row.gif_path),
    attribution: row.attribution,
  };
}

/**
 * GET /v1/exercise-catalog/filters
 * Returns distinct bodyParts and equipment values for filter chips.
 */
exerciseCatalogRouter.get('/filters', async (_req, res) => {
  try {
    const pool = getPool();
    if (!pool) {
      res.status(503).json({ message: 'Database unavailable' });
      return;
    }

    const [bp, eq] = await Promise.all([
      pool.query<{ v: string }>(
        `SELECT DISTINCT body_part AS v FROM exercise_catalog WHERE body_part <> '' ORDER BY body_part ASC`,
      ),
      pool.query<{ v: string }>(
        `SELECT DISTINCT equipment AS v FROM exercise_catalog WHERE equipment <> '' ORDER BY equipment ASC`,
      ),
    ]);

    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.json({
      bodyParts: bp.rows.map((r) => r.v),
      equipment: eq.rows.map((r) => r.v),
    });
  } catch (err) {
    log.error({ err }, 'Failed to fetch exercise catalog filters');
    res.status(500).json({ message: 'Failed to fetch exercise catalog filters' });
  }
});

/**
 * GET /v1/exercise-catalog?q=&bodyPart=&equipment=&limit=30&offset=0
 */
exerciseCatalogRouter.get('/', async (req, res) => {
  try {
    const pool = getPool();
    if (!pool) {
      res.status(503).json({ message: 'Database unavailable' });
      return;
    }

    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const bodyPart = typeof req.query.bodyPart === 'string' ? req.query.bodyPart.trim().toLowerCase() : '';
    const equipment = typeof req.query.equipment === 'string' ? req.query.equipment.trim().toLowerCase() : '';
    const limitRaw = Number.parseInt(String(req.query.limit ?? '30'), 10);
    const offsetRaw = Number.parseInt(String(req.query.offset ?? '0'), 10);
    const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(limitRaw, 1), 100) : 30;
    const offset = Number.isFinite(offsetRaw) ? Math.max(offsetRaw, 0) : 0;

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (q) {
      params.push(`%${q.toLowerCase()}%`);
      const idx = params.length;
      conditions.push(`(LOWER(name) LIKE $${idx} OR LOWER(target_muscle) LIKE $${idx} OR LOWER(body_part) LIKE $${idx})`);
    }
    if (bodyPart) {
      params.push(bodyPart);
      conditions.push(`LOWER(body_part) = $${params.length}`);
    }
    if (equipment) {
      params.push(equipment);
      conditions.push(`LOWER(equipment) = $${params.length}`);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const countResult = await pool.query<{ total: string }>(
      `SELECT COUNT(*)::text AS total FROM exercise_catalog ${where}`,
      params,
    );
    const total = Number(countResult.rows[0]?.total ?? 0);

    params.push(limit, offset);
    const rowsResult = await pool.query<CatalogRow>(
      `SELECT id, name, category, body_part, equipment, target_muscle,
              muscle_group, secondary_muscles, instructions, image_path, gif_path, attribution
       FROM exercise_catalog
       ${where}
       ORDER BY name ASC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params,
    );

    res.setHeader('Cache-Control', 'public, max-age=300');
    res.json({
      items: rowsResult.rows.map(mapCatalogRow),
      total,
      limit,
      offset,
    });
  } catch (err) {
    log.error({ err }, 'Failed to query exercise catalog');
    res.status(500).json({ message: 'Failed to query exercise catalog' });
  }
});

/**
 * GET /v1/exercise-catalog/:id
 */
exerciseCatalogRouter.get('/:id', async (req, res) => {
  try {
    const pool = getPool();
    if (!pool) {
      res.status(503).json({ message: 'Database unavailable' });
      return;
    }

    const { id } = req.params;
    const r = await pool.query<CatalogRow>(
      `SELECT id, name, category, body_part, equipment, target_muscle,
              muscle_group, secondary_muscles, instructions, image_path, gif_path, attribution
       FROM exercise_catalog
       WHERE id = $1`,
      [id],
    );
    const row = r.rows[0];
    if (!row) {
      res.status(404).json({ message: 'Exercise not found' });
      return;
    }

    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.json(mapCatalogRow(row));
  } catch (err) {
    log.error({ err }, 'Failed to fetch exercise catalog entry');
    res.status(500).json({ message: 'Failed to fetch exercise' });
  }
});
