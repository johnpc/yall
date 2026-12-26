import { makeBanner } from './banner';
import { writeDetails } from './details';
import { argsOf, fieldOf, type ResolverEvent } from './env';

/** One function, two mutations: AppSync says which in `info.fieldName`. */
export const handler = async (event: ResolverEvent) => {
  const field = fieldOf(event);
  if (field === 'writeDetails') return writeDetails(argsOf(event));
  if (field === 'makeBanner') return makeBanner(argsOf(event));
  throw new Error(`The muse doesn’t do ${field}`);
};
