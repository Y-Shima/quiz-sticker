import { DynamoDBClient, DeleteItemCommand, GetItemCommand, PutItemCommand, TransactWriteItemsCommand, TransactionCanceledException } from '@aws-sdk/client-dynamodb'

const ddb = new DynamoDBClient({})
const jstDay = (now = Date.now()) => new Date(now + 9 * 3600_000).toISOString().slice(0, 10)
const ttl = (seconds: number, now = Date.now()) => String(Math.floor(now / 1000) + seconds)

export type Consume = 'ok' | 'device_limit' | 'global_limit'

/** Counts one generation for the device and for the day (JST), atomically. Nothing is counted when either limit is hit. */
export async function consume(table: string, device: string, perDevice: number, global: number, now = Date.now()): Promise<Consume> {
  const day = jstDay(now)
  const update = (pk: string, limit: number) => ({
    Update: {
      TableName: table,
      Key: { pk: { S: pk } },
      UpdateExpression: 'ADD #c :one SET #t = :ttl',
      ConditionExpression: 'attribute_not_exists(#c) OR #c < :limit',
      ExpressionAttributeNames: { '#c': 'count', '#t': 'ttl' },
      ExpressionAttributeValues: { ':one': { N: '1' }, ':limit': { N: String(limit) }, ':ttl': { N: ttl(3 * 86400, now) } },
    },
  })
  try {
    await ddb.send(new TransactWriteItemsCommand({ TransactItems: [update(`${day}#device#${device}`, perDevice), update(`${day}#global`, global)] }))
    return 'ok'
  } catch (e) {
    if (e instanceof TransactionCanceledException) {
      const reasons = e.CancellationReasons ?? []
      if (reasons[0]?.Code === 'ConditionalCheckFailed') return 'device_limit'
      if (reasons[1]?.Code === 'ConditionalCheckFailed') return 'global_limit'
    }
    throw e
  }
}

/** Gives back a counted generation (used when the generation failed). Best effort. */
export async function release(table: string, device: string, now = Date.now()): Promise<void> {
  const day = jstDay(now)
  const dec = (pk: string) => ({
    Update: {
      TableName: table,
      Key: { pk: { S: pk } },
      UpdateExpression: 'ADD #c :minus',
      ConditionExpression: '#c > :zero',
      ExpressionAttributeNames: { '#c': 'count' },
      ExpressionAttributeValues: { ':minus': { N: '-1' }, ':zero': { N: '0' } },
    },
  })
  try {
    await ddb.send(new TransactWriteItemsCommand({ TransactItems: [dec(`${day}#device#${device}`), dec(`${day}#global`)] }))
  } catch (e) {
    console.error('release_failed', e instanceof Error ? e.name : e)
  }
}

/** A finished quiz can be turned into one sticker. Returns false when the result was already used. */
export async function claimNonce(table: string, nonce: string, now = Date.now()): Promise<boolean> {
  try {
    await ddb.send(new PutItemCommand({
      TableName: table,
      Item: { pk: { S: `nonce#${nonce}` }, ttl: { N: ttl(86400, now) } },
      ConditionExpression: 'attribute_not_exists(pk)',
    }))
    return true
  } catch (e) {
    if ((e as { name?: string }).name === 'ConditionalCheckFailedException') return false
    throw e
  }
}

export async function releaseNonce(table: string, nonce: string): Promise<void> {
  try {
    await ddb.send(new DeleteItemCommand({ TableName: table, Key: { pk: { S: `nonce#${nonce}` } } }))
  } catch (e) {
    console.error('release_nonce_failed', e instanceof Error ? e.name : e)
  }
}

export type Availability = { available: true } | { available: false; reason: 'device_limit' | 'global_limit' }

/** Pure decision, kept apart from DynamoDB so it can be tested. The device limit is reported first. */
export function decide(deviceCount: number, globalCount: number, perDevice: number, global: number): Availability {
  if (deviceCount >= perDevice) return { available: false, reason: 'device_limit' }
  if (globalCount >= global) return { available: false, reason: 'global_limit' }
  return { available: true }
}

const countOf = async (table: string, pk: string): Promise<number> => {
  const r = await ddb.send(new GetItemCommand({ TableName: table, Key: { pk: { S: pk } }, ProjectionExpression: '#c', ExpressionAttributeNames: { '#c': 'count' } }))
  return Number(r.Item?.count?.N ?? 0)
}

/** Reads today's counters (JST) without counting anything. */
export async function status(table: string, device: string, perDevice: number, global: number, now = Date.now()): Promise<Availability> {
  const day = jstDay(now)
  const [d, g] = await Promise.all([countOf(table, `${day}#device#${device}`), countOf(table, `${day}#global`)])
  return decide(d, g, perDevice, global)
}
