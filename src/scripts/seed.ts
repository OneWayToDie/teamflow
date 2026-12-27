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

  // Ф2: демо-организация и роли (идемпотентно).
  let org = await db.orm.public.Organization.where({ slug: 'acme' }).first();
  if (!org) {
    org = await db.orm.public.Organization.create({ name: 'Acme Workspace', slug: 'acme' });
    console.log(`Created organization: ${org.name} (${org.id})`);
  } else {
    console.log(`Exists organization: ${org.name}`);
  }

  const roles = [
    { email: 'alice@example.com', role: 'OWNER' as const },
    { email: 'bob@example.com', role: 'ADMIN' as const },
    { email: 'carol@example.com', role: 'MEMBER' as const },
  ];

  for (const { email, role } of roles) {
    const user = await db.orm.public.User.where({ email }).first();
    if (!user) continue;
    const membership = await db.orm.public.Membership
      .where({ organizationId: org.id, userId: user.id })
      .first();
    if (!membership) {
      await db.orm.public.Membership.create({ organizationId: org.id, userId: user.id, role });
      console.log(`Membership: ${email} → ${role}`);
    }
  }

  // Ф3: реальные доски, колонки и карточки (идемпотентно, по имени/заголовку).
  const userByEmail = new Map<string, string>();
  for (const u of await db.orm.public.User.select('id', 'email').all()) {
    userByEmail.set(u.email, u.id);
  }

  const boardSeeds = [
    {
      name: 'Product Roadmap',
      slug: 'product',
      visibility: 'ORG' as const,
      grants: [
        { email: 'alice@example.com', role: 'OWNER' as const },
        { email: 'bob@example.com', role: 'ADMIN' as const },
        { email: 'carol@example.com', role: 'VIEWER' as const },
      ],
      columns: [
        {
          title: 'Backlog',
          cards: [
            { title: 'Research chat providers', labels: ['research'], assignee: 'alice@example.com', commentsCount: 2 },
            { title: 'Define ACL model', labels: ['architecture'], assignee: 'bob@example.com' },
          ],
        },
        {
          title: 'To Do',
          cards: [
            { title: 'Build app shell', labels: ['ui'], assignee: 'carol@example.com', dueDate: '2026-01-10', commentsCount: 1 },
          ],
        },
        {
          title: 'In Progress',
          cards: [
            { title: 'Kanban drag & drop', labels: ['ui', 'feature'], assignee: 'alice@example.com', commentsCount: 3 },
          ],
        },
        {
          title: 'Done',
          cards: [
            { title: 'Vertical slice: DB → UI', labels: ['infra'], assignee: 'bob@example.com' },
          ],
        },
      ],
    },
    {
      name: 'Marketing Q4',
      slug: 'marketing',
      visibility: 'PRIVATE' as const,
      grants: [
        { email: 'alice@example.com', role: 'OWNER' as const },
        { email: 'bob@example.com', role: 'MEMBER' as const },
      ],
      columns: [
        { title: 'Ideas', cards: [] },
        {
          title: 'Draft',
          cards: [
            { title: 'Launch blog post', labels: ['content'], assignee: 'bob@example.com' },
          ],
        },
        { title: 'Published', cards: [] },
      ],
    },
  ];

  for (const boardSeed of boardSeeds) {
    let board = await db.orm.public.Board
      .where({ organizationId: org.id, name: boardSeed.name })
      .first();
    if (!board) {
      board = await db.orm.public.Board.create({
        organizationId: org.id,
        name: boardSeed.name,
        slug: boardSeed.slug,
        visibility: boardSeed.visibility,
      });
      console.log(`Created board: ${board.name} (${board.id})`);
    } else if (board.visibility !== boardSeed.visibility) {
      await db.orm.public.Board
        .where({ id: board.id })
        .updateFirst({ visibility: boardSeed.visibility });
    }

    // Ф4: явные гранты доски (идемпотентно).
    for (const grantSeed of boardSeed.grants) {
      const userId = userByEmail.get(grantSeed.email);
      if (!userId) continue;
      const existingGrant = await db.orm.public.Grant
        .where({ boardId: board.id, userId })
        .first();
      if (!existingGrant) {
        await db.orm.public.Grant.create({
          boardId: board.id,
          userId,
          role: grantSeed.role,
        });
      } else if (existingGrant.role !== grantSeed.role) {
        await db.orm.public.Grant
          .where({ id: existingGrant.id })
          .updateFirst({ role: grantSeed.role });
      }
    }

    for (let colIndex = 0; colIndex < boardSeed.columns.length; colIndex++) {
      const colSeed = boardSeed.columns[colIndex];
      let column = await db.orm.public.Column
        .where({ boardId: board.id, title: colSeed.title })
        .first();
      if (!column) {
        column = await db.orm.public.Column.create({
          boardId: board.id,
          title: colSeed.title,
          position: colIndex,
        });
      }

      for (let cardIndex = 0; cardIndex < colSeed.cards.length; cardIndex++) {
        const cardSeed = colSeed.cards[cardIndex];
        const existingCard = await db.orm.public.Card
          .where({ columnId: column.id, title: cardSeed.title })
          .first();
        if (existingCard) continue;
        await db.orm.public.Card.create({
          columnId: column.id,
          title: cardSeed.title,
          labels: cardSeed.labels,
          assigneeId: userByEmail.get(cardSeed.assignee) ?? null,
          dueDate: 'dueDate' in cardSeed ? cardSeed.dueDate : null,
          position: cardIndex,
          commentsCount: 'commentsCount' in cardSeed ? cardSeed.commentsCount : 0,
        });
      }
    }
  }

  // Ф5: демо-каналы, сообщения, треды и реакции (идемпотентно).
  const channelSeeds = [
    {
      slug: 'general',
      name: 'general',
      topic: 'Team-wide updates',
      visibility: 'ORG' as const,
      members: [] as { email: string; role: 'MEMBER' | 'VIEWER' }[],
      messages: [
        {
          author: 'alice@example.com',
          text: 'PostgreSQL + Prisma 8 подключены — /users читает реальные строки из БД.',
          reactions: [
            { emoji: '🚀', by: ['bob@example.com', 'carol@example.com'] },
          ],
          replies: [
            {
              author: 'bob@example.com',
              text: 'SQL виден прямо в логах dev-сервера, а Studio на :5555.',
            },
          ],
        },
        {
          author: 'carol@example.com',
          text: 'Канбан, drag & drop и Share-dialog уже работают на реальных досках.',
          reactions: [],
          replies: [],
        },
      ],
    },
    {
      slug: 'product',
      name: 'product',
      topic: 'Roadmap and releases',
      visibility: 'ORG' as const,
      members: [{ email: 'carol@example.com', role: 'VIEWER' as const }],
      messages: [
        {
          author: 'bob@example.com',
          text: 'Нужна модалка Share с visibility PRIVATE / ORG / RESTRICTED и грантами.',
          reactions: [{ emoji: '👍', by: ['alice@example.com'] }],
          replies: [
            {
              author: 'alice@example.com',
              text: 'Готово в Ф4: права проверяются чистой функцией can() на сервере.',
            },
          ],
        },
        {
          author: 'carol@example.com',
          text: 'У меня read-only в этом канале, но читать и ставить реакции я могу.',
          reactions: [],
          replies: [],
        },
      ],
    },
    {
      slug: 'engineering',
      name: 'engineering',
      topic: 'Architecture and shipping (private)',
      visibility: 'PRIVATE' as const,
      members: [
        { email: 'alice@example.com', role: 'MEMBER' as const },
        { email: 'bob@example.com', role: 'MEMBER' as const },
      ],
      messages: [
        {
          author: 'bob@example.com',
          text: 'SSE использует отдельное pg.Client с LISTEN/NOTIFY, а не пул ORM.',
          reactions: [{ emoji: '🎉', by: ['alice@example.com'] }],
          replies: [
            {
              author: 'alice@example.com',
              text: 'События приходят между разными процессами и перепроверяются по ACL.',
            },
          ],
        },
      ],
    },
  ];

  for (const channelSeed of channelSeeds) {
    let channel = await db.orm.public.Channel
      .where({ organizationId: org.id, slug: channelSeed.slug })
      .first();
    if (!channel) {
      channel = await db.orm.public.Channel.create({
        organizationId: org.id,
        slug: channelSeed.slug,
        name: channelSeed.name,
        topic: channelSeed.topic,
        visibility: channelSeed.visibility,
      });
      console.log(`Created channel: #${channel.name}`);
    } else if (channel.visibility !== channelSeed.visibility || channel.topic !== channelSeed.topic) {
      await db.orm.public.Channel
        .where({ id: channel.id })
        .updateFirst({ visibility: channelSeed.visibility, topic: channelSeed.topic });
    }

    for (const memberSeed of channelSeed.members) {
      const userId = userByEmail.get(memberSeed.email);
      if (!userId) continue;
      const existingMember = await db.orm.public.ChannelMember
        .where({ channelId: channel.id, userId })
        .first();
      if (!existingMember) {
        await db.orm.public.ChannelMember.create({
          channelId: channel.id,
          userId,
          role: memberSeed.role,
        });
      } else if (existingMember.role !== memberSeed.role) {
        await db.orm.public.ChannelMember
          .where({ id: existingMember.id })
          .updateFirst({ role: memberSeed.role });
      }
    }

    for (const messageSeed of channelSeed.messages) {
      const authorId = userByEmail.get(messageSeed.author);
      if (!authorId) continue;
      const existing = await db.orm.public.Message
        .where({ channelId: channel.id, authorId, text: messageSeed.text })
        .first();
      let message = existing && existing.parentId === null ? existing : null;
      if (!message) {
        message = await db.orm.public.Message.create({
          channelId: channel.id,
          authorId,
          parentId: null,
          text: messageSeed.text,
        });
      }
      for (const reactionSeed of messageSeed.reactions) {
        for (const email of reactionSeed.by) {
          const userId = userByEmail.get(email);
          if (!userId) continue;
          const reaction = await db.orm.public.Reaction
            .where({ messageId: message.id, userId, emoji: reactionSeed.emoji })
            .first();
          if (!reaction) {
            await db.orm.public.Reaction.create({
              messageId: message.id,
              userId,
              emoji: reactionSeed.emoji,
            });
          }
        }
      }
      for (const replySeed of messageSeed.replies) {
        const replyAuthorId = userByEmail.get(replySeed.author);
        if (!replyAuthorId) continue;
        const existingReply = await db.orm.public.Message
          .where({ channelId: channel.id, authorId: replyAuthorId, text: replySeed.text })
          .first();
        if (existingReply && existingReply.parentId === message.id) continue;
        await db.orm.public.Message.create({
          channelId: channel.id,
          authorId: replyAuthorId,
          parentId: message.id,
          text: replySeed.text,
        });
      }
    }
  }

  console.log(`Demo password: ${DEMO_PASSWORD}`);

  // Short-lived scripts must close the pg.Pool, otherwise Node never exits.
  await db.close();
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
