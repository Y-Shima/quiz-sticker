import { publishRanking, rows, setHidden } from './ranking.ts'

/**
 * Operator tool, invoked with `aws lambda invoke` only (no URL, IAM-protected).
 *   {"action":"list"}                   latest 200 rows, including hidden ones, with their sort keys
 *   {"action":"hide","sk":"..."}        hide a row from the ranking (e.g. an inappropriate name)
 *   {"action":"unhide","sk":"..."}
 *   {"action":"rebuild"}                rewrite ranking.json
 */
export const handler = async (event: { action?: string; sk?: string }) => {
  const table = process.env.RESULTS_TABLE!
  const bucket = process.env.BUCKET!
  switch (event.action) {
    case 'list': {
      const items = (await rows(table, 200)).map((r) => ({ sk: r.sk?.S, name: r.player_name?.S, score: Number(r.score?.N), rank: r.rank?.S, hidden: r.hidden?.BOOL === true, createdAt: r.created_at?.S }))
      return { items }
    }
    case 'hide':
    case 'unhide':
      if (!event.sk) return { error: 'sk required' }
      await setHidden(table, event.sk, event.action === 'hide')
      return { ok: true, published: await publishRanking(table, bucket) }
    case 'rebuild':
      return { ok: true, published: await publishRanking(table, bucket) }
    default:
      return { error: 'unknown action' }
  }
}
