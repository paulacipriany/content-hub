import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Utility to wrap promises with a timeout
export const withTimeout = <T,>(promise: PromiseLike<T>, ms: number = 20000): Promise<T> => {
  let timer: ReturnType<typeof setTimeout>;
  return Promise.race([
    Promise.resolve(promise),
    new Promise<T>((_, reject) => {
      timer = setTimeout(() => reject(new Error('Timeout: O servidor demorou muito a responder')), ms);
    })
  ]).finally(() => clearTimeout(timer!)) as Promise<T>;
};

// Retry a promise-returning function with timeout + exponential backoff
export const withRetry = async <T,>(
  fn: () => PromiseLike<T>,
  { retries = 2, ms = 20000, delay = 700 }: { retries?: number; ms?: number; delay?: number } = {}
): Promise<T> => {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await withTimeout(fn(), ms);
    } catch (error) {
      lastError = error;
      if (attempt < retries) {
        await new Promise(r => setTimeout(r, delay * Math.pow(2, attempt)));
      }
    }
  }
  throw lastError;
};

