// prisma/seed.ts
import { PrismaClient, UserRole, SubscriptionPlan, SubscriptionStatus } from '@prisma/client'

const db = new PrismaClient()

async function main() {
  console.log('🌱 Seeding database...')

  // Admin user
  const admin = await db.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      email: 'admin@example.com',
      name: 'Admin User',
      role: UserRole.ADMIN,
      profile: {
        create: { bio: 'Platform administrator', timezone: 'America/New_York' },
      },
      subscription: {
        create: {
          plan: SubscriptionPlan.ENTERPRISE,
          status: SubscriptionStatus.ACTIVE,
        },
      },
    },
  })

  // Demo member
  const member = await db.user.upsert({
    where: { email: 'demo@example.com' },
    update: {},
    create: {
      email: 'demo@example.com',
      name: 'Demo User',
      role: UserRole.MEMBER,
      profile: { create: { bio: 'Just exploring!', timezone: 'America/Los_Angeles' } },
      subscription: {
        create: { plan: SubscriptionPlan.PRO, status: SubscriptionStatus.ACTIVE },
      },
    },
  })

  // Sample tags
  const tags = await Promise.all(
    ['TypeScript', 'Next.js', 'AI', 'Web Dev'].map((name) =>
      db.tag.upsert({
        where: { slug: name.toLowerCase().replace(/\s+/g, '-').replace(/\./g, '') },
        update: {},
        create: {
          name,
          slug: name.toLowerCase().replace(/\s+/g, '-').replace(/\./g, ''),
        },
      })
    )
  )

  // Sample post
  await db.post.upsert({
    where: { slug: 'getting-started' },
    update: {},
    create: {
      title: 'Getting Started',
      slug: 'getting-started',
      content: 'Welcome to your new app! This post was created by the seed script.',
      excerpt: 'Welcome to your new app!',
      published: true,
      publishedAt: new Date(),
      authorId: admin.id,
      tags: { connect: [{ id: tags[0].id }, { id: tags[1].id }] },
    },
  })

  // Demo team
  const team = await db.team.upsert({
    where: { slug: 'demo-team' },
    update: {},
    create: { name: 'Demo Team', slug: 'demo-team' },
  })

  await db.teamMember.upsert({
    where: { teamId_userId: { teamId: team.id, userId: admin.id } },
    update: {},
    create: { teamId: team.id, userId: admin.id, role: UserRole.ADMIN, joinedAt: new Date() },
  })

  await db.teamMember.upsert({
    where: { teamId_userId: { teamId: team.id, userId: member.id } },
    update: {},
    create: { teamId: team.id, userId: member.id, role: UserRole.MEMBER, joinedAt: new Date() },
  })

  console.log('✅ Seed complete')
  console.log(`   Admin: ${admin.email}`)
  console.log(`   Member: ${member.email}`)
}

main()
  .catch((e) => { console.error('❌ Seed failed:', e); process.exit(1) })
  .finally(() => db.$disconnect())
