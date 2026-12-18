/** The base-N text codec tries chunk sizes 1..MAX_CHUNK_BYTES and keeps the most compact one. */
export const MAX_CHUNK_BYTES = 16;

/** Strings are built in slices of this many characters to stay clear of argument-count limits. */
export const STRING_BUILD_SLICE = 8192;
