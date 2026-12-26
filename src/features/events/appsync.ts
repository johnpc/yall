interface Answer<Data> {
  data: Data;
  errors?: { message: string }[];
}

/** Unwraps an AppSync answer, which reports failure beside the data instead of throwing. */
export async function unwrap<Data>(
  call: Promise<Answer<Data>>,
  sentence: string,
): Promise<Answer<Data>> {
  const answer = await call;
  if (!answer.errors?.length) return answer;
  console.error(answer.errors);
  throw new Error(sentence);
}

type Page<Row> = Answer<Row[]> & { nextToken?: string | null };

/** Follows nextToken until the list is complete. */
export async function allPages<Row>(
  fetchPage: (nextToken?: string) => Promise<Page<Row>>,
): Promise<Row[]> {
  const rows: Row[] = [];
  let nextToken: string | undefined;
  do {
    const page: Page<Row> = await unwrap(fetchPage(nextToken), 'Couldn’t load your events.');
    rows.push(...page.data);
    nextToken = page.nextToken ?? undefined;
  } while (nextToken);
  return rows;
}
