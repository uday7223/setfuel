import type { Pool } from 'pg';
import { logger } from './logger.js';

const log = logger.child({ module: 'sessionLifecycle' });

/**
 * Open sessions older than this many hours are treated as forgotten/abandoned
 * and auto-closed lazily on the next session/history/dashboard read or write.
 */
export const STALE_SESSION_HOURS = 6;

/**
 * When auto-closing an abandoned session (no last_activity_at column yet),
 * cap ended_at to started_at + this many hours so workout duration stays
 * realistic and the session lands on the day the user actually trained.
 */
export const AUTO_END_DURATION_HOURS = 2;

/**
 * Auto-closes any lingering open workout sessions for a user that started
 * at least `STALE_SESSION_HOURS` ago. Safe to call on every relevant read/write
 * because it uses a single indexed query on `(user_id, ended_at)`.
 */
export async function autoCloseStaleSessions(pool: Pool, userId: number): Promise<number> {
  const closed = await pool.query<{ id: string; started_at: Date; ended_at: Date }>(
    `UPDATE workout_session
     SET ended_at = LEAST(now(), started_at + make_interval(hours => $2))
     WHERE user_id = $1
       AND ended_at IS NULL
       AND started_at <= now() - make_interval(hours => $3)
     RETURNING id, started_at, ended_at`,
    [userId, AUTO_END_DURATION_HOURS, STALE_SESSION_HOURS],
  );

  if (closed.rowCount && closed.rowCount > 0) {
    log.info(
      {
        userId,
        count: closed.rowCount,
        sessionIds: closed.rows.map((r) => r.id),
        staleThresholdHours: STALE_SESSION_HOURS,
        cappedDurationHours: AUTO_END_DURATION_HOURS,
      },
      'Auto-closed stale open workout session(s)',
    );
  }

  return closed.rowCount ?? 0;
}
