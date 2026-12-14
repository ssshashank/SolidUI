let sequence = 0;

/**
 * Process-unique ID for client-side records (toasts, messages, temporary rows)
 * without consuming Solid 2 hydration ID slots.
 */
export function createLocalId(): string {
  return `${Date.now().toString(36)}${(sequence++).toString(36)}`;
}
