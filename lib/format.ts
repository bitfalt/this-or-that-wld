import { nanoid } from 'nanoid';

export function generateRequestId(): string {
  return nanoid();
}

export function formatPercent(value: number): string {
  return `${Math.round(value * 100)}%`;
}