import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Combines multiple class names using clsx and twMerge
 * to avoid conflicts and ensure proper Tailwind utility merging.
 * @param inputs - Class names or conditional class names.
 * @returns A single merged class name string.
 */
export function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs));
}
