import {
  paginateQuery,
  type DynamoDBDocumentClient,
  type QueryCommandInput,
} from '@aws-sdk/lib-dynamodb';

/** Every row a query matches, across pages. */
export async function queryAll<Row>(
  db: DynamoDBDocumentClient,
  query: QueryCommandInput,
): Promise<Row[]> {
  const rows: Row[] = [];
  for await (const page of paginateQuery({ client: db }, query))
    rows.push(...((page.Items ?? []) as Row[]));
  return rows;
}

/** The query for one host's rows, through an index keyed by owner. */
export const ownedBy = (
  owner: string,
  TableName: string,
  IndexName: string,
): QueryCommandInput => ({
  TableName,
  IndexName,
  KeyConditionExpression: '#owner = :owner',
  // `owner` is a reserved word.
  ExpressionAttributeNames: { '#owner': 'owner' },
  ExpressionAttributeValues: { ':owner': owner },
});
