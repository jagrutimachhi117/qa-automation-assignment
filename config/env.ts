import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config({ path: path.join(path.dirname(__dirname), '.env'), quiet: true });

/** Reads a variable, or stops with a message that says how to fix the problem. */
export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable ${name}. Copy .env.example to .env and set it.`);
  }
  return value;
}
