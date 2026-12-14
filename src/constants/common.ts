export const commonStrings = {
  COMMON: {
    CANCELLED: "The request was cancelled",
    REQUEST_TIMED_OUT: "The request timed out. Please try again.",
    SERVER_UNAVAILABLE: "The server is unavailable. Please try again shortly.",
    HTTP_FAILURE: (status: number) => `The request failed (HTTP ${status}).`,
  },
};
