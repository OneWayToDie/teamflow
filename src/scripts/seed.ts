import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { db } from '../prisma/db';

// Тестовый пароль для всех демо-пользователей (Ф1 Auth).
const DEMO_PASSWORD = 'password123';

const users = [
  { email: 'alice@example.com', name: 'Alice' },
  { email: 'bob@example.com', name: 'Bob' },
  { email: 'carol@example.com', name: 'Carol' },
];

async function main() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  for (const user of users) {
    const existing = await db.orm.public.User.where({ email: user.email }).first();
    if (existing) {
      if (!existing.passwordHash) {
        await db.orm.public.User.where({ email: user.email }).updateFirst({ passwordHash });
        console.log(`Updated password: ${user.email}`);
      } else {
        console.log(`Exists: ${user.email}`);
      }
      continue;
    }
    const created = await db.orm.public.User.create({ ...user, passwordHash });
    console.log(`Created: ${created.email} (${created.id})`);
  }

  console.log(`Demo password: ${DEMO_PASSWORD}`);

  // Short-lived scripts must close the pg.Pool, otherwise Node never exits.
  await db.close();
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
