import { DynamoDBClient, QueryCommand, UpdateItemCommand, type AttributeValue } from '@aws-sdk/client-dynamodb'
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3'

const ddb = new DynamoDBClient({})
const s3 = new S3Client({})

export const EVENT_ID = 'default'
export const RANKING_KEY = 'ranking/ranking.json'
const RANKING_SIZE = 100

export interface RankingEntry {
  id: string
  name: string
  score: number
  timeMs: number
  rank: string
  charClass: string
  image: string
}

const s = (v: AttributeValue | undefined) => v?.S ?? ''
const n = (v: AttributeValue | undefined) => Number(v?.N ?? 0)

/** All rows in ranking order (best first). Pages through the table; stops after `max` rows. */
export async function rows(table: string, max: number) {
  const out: Record<string, AttributeValue>[] = []
  let key: Record<string, AttributeValue> | undefined
  do {
    const r = await ddb.send(new QueryCommand({
      TableName: table,
      KeyConditionExpression: 'event_id = :e',
      ExpressionAttributeValues: { ':e': { S: EVENT_ID } },
      ScanIndexForward: true,
      ExclusiveStartKey: key,
    }))
    out.push(...(r.Items ?? []))
    key = r.LastEvaluatedKey
  } while (key && out.length < max)
  return out.slice(0, max)
}

/** Public ranking: hidden rows are skipped. Only fields that are fine to publish are returned. */
export async function publicRanking(table: string): Promise<RankingEntry[]> {
  const all = await rows(table, 2000)
  return all
    .filter((r) => r.hidden?.BOOL !== true)
    .slice(0, RANKING_SIZE)
    .map((r) => ({
      id: s(r.id),
      name: s(r.player_name),
      score: n(r.score),
      timeMs: n(r.time_ms),
      rank: s(r.rank),
      charClass: s(r.class),
      image: s(r.thumb_key) || s(r.sticker_key),
    }))
}

/** Writes ranking.json. CloudFront and browsers keep it for 15 seconds. */
export async function publishRanking(table: string, bucket: string): Promise<number> {
  const entries = await publicRanking(table)
  await s3.send(new PutObjectCommand({
    Bucket: bucket,
    Key: RANKING_KEY,
    Body: JSON.stringify({ updatedAt: new Date().toISOString(), entries }),
    ContentType: 'application/json',
    CacheControl: 'public, max-age=15',
  }))
  return entries.length
}

export async function setHidden(table: string, sk: string, hidden: boolean): Promise<void> {
  await ddb.send(new UpdateItemCommand({
    TableName: table,
    Key: { event_id: { S: EVENT_ID }, sk: { S: sk } },
    UpdateExpression: 'SET #h = :h',
    ConditionExpression: 'attribute_exists(sk)',
    ExpressionAttributeNames: { '#h': 'hidden' }, // `hidden` is a DynamoDB reserved word
    ExpressionAttributeValues: { ':h': { BOOL: hidden } },
  }))
}
