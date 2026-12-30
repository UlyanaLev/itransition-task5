import { HttpError } from "./httpError";

export function objectBody(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new HttpError(400, "A JSON object is required");
  }
  return value as Record<string, unknown>;
}

export function nonEmptyString(value: unknown, name: string, trim = true): string {
  if (typeof value !== "string" || (trim ? !value.trim() : value.length === 0)) {
    throw new HttpError(400, `${name} must be a non-empty string`);
  }
  return trim ? value.trim() : value;
}

export function emailAddress(value: unknown): string {
  const email = nonEmptyString(value, "email");
  if (email.length > 254 || !/^[^\s@<>,;:"()[\]\\]+@[^\s@<>,;:"()[\]\\]+$/.test(email)) {
    throw new HttpError(400, "email must be a single valid email address");
  }
  return email;
}

export function userIds(value: unknown): string[] {
  if (!Array.isArray(value) || value.length === 0 ||
      value.some((id: unknown) => typeof id !== "string" || !id.trim())) {
    throw new HttpError(400, "ids must be a non-empty array of user IDs");
  }
  return [...new Set(value as string[])];
}
