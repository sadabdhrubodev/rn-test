// Base URL of the NestJS API.
// Emulator default reaches the host machine. On a physical device (or when
// the host port differs), set EXPO_PUBLIC_API_URL, e.g. in a local .env:
//   EXPO_PUBLIC_API_URL=http://192.168.1.10:4000
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:4000';
