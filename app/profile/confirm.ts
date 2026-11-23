/**
 * The word typed to confirm turning AI access off for good. In its own module
 * because a "use server" file may only export async functions, and the client
 * form needs it too.
 */
export const DISABLE_CONFIRMATION = "disable";
