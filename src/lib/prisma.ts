// Single entry point for server-side database access.
// The client itself is a singleton cached on globalThis in src/prisma/db.ts.
export { db as prisma } from '@/prisma/db';
