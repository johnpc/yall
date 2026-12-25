/** Anything JSON can hold: the honest type for data that crosses the network. */
export type Json = string | number | boolean | null | Json[] | { [key: string]: Json };
export type JsonObject = { [key: string]: Json };

export function isJsonObject(value: Json | undefined): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export const readString = (from: JsonObject, key: string): string => {
  const value = from[key];
  return typeof value === 'string' ? value : '';
};

export const readNumber = (from: JsonObject, key: string): number => {
  const value = from[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
};

export const readStrings = (from: JsonObject, key: string): string[] => {
  const value = from[key];
  return Array.isArray(value) ? value.filter((item) => typeof item === 'string') : [];
};
