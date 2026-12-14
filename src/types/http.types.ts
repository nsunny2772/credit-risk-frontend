import type { AxiosRequestConfig } from "axios";

export interface RetryWaitParams {
  delay: number;
  signal?: AbortSignal;
}

export interface WorkbenchRequestOptions<T> extends AxiosRequestConfig {
  model?: new () => T;
}
