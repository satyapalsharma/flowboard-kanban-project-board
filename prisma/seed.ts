import { PrismaClient, UserRole, TeamRole } from "@prisma/client";
import { hash } from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await hash("password123", 12);

  // Admin user.
  const admin = await prisma.user.upsert({
    where: { email: "admin@example.com" },
    update: {},
    create: {
      email: "admin@example.com",
      passwordHash,
      name: "Admin User",
      role: UserRole.ADMIN,
      githubUsername: "admin-dev",
    },
  });

  // Regular (member) user.
  const member = await prisma.user.upsert({
    where: { email: "member@example.com" },
    update: {},
    create: {
      email: "member@example.com",
      passwordHash,
      name: "Member User",
      role: UserRole.MEMBER,
      githubUsername: "member-dev",
    },
  });

  // A team that both users belong to.
  const team = await prisma.team.upsert({
    where: { id: "team-core" },
    update: {},
    create: { id: "team-core", name: "Core Platform Team" },
  });

  await prisma.membership.upsert({
    where: { teamId_userId: { teamId: team.id, userId: admin.id } },
    update: { role: TeamRole.ADMIN },
    create: {
      teamId: team.id,
      userId: admin.id,
      role: TeamRole.ADMIN,
    },
  });

  await prisma.membership.upsert({
    where: { teamId_userId: { teamId: team.id, userId: member.id } },
    update: { role: TeamRole.MEMBER },
    create: {
      teamId: team.id,
      userId: member.id,
      role: TeamRole.MEMBER,
    },
  });

  // Sample repositories.
  const backendRepo = await prisma.repository.upsert({
    where: { fullName: "acme/platform-api" },
    update: {},
    create: {
      name: "platform-api",
      fullName: "acme/platform-api",
      url: "https://github.com/acme/platform-api",
      teamId: team.id,
    },
  });

  const frontendRepo = await prisma.repository.upsert({
    where: { fullName: "acme/web-app" },
    update: {},
    create: {
      name: "web-app",
      fullName: "acme/web-app",
      url: "https://github.com/acme/web-app",
      teamId: team.id,
    },
  });

  // Seed some commit records for the backend repository.
  const commits = [
    {
      sha: "9f4a1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b",
      message: "feat: add user authentication flow",
      authorName: "Admin User",
      authorEmail: "admin@example.com",
      committedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
    },
    {
      sha: "2b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c",
      message: "fix: handle rate limits from github api",
      authorName: "Member User",
      authorEmail: "member@example.com",
      committedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
    },
    {
      sha: "7a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b",
      message: "chore: update prisma schema for teams",
      authorName: "Admin User",
      authorEmail: "admin@example.com",
      committedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
    },
  ];

  for (const commit of commits) {
    await prisma.commitRecord.upsert({
      where: {
        repositoryId_sha: { repositoryId: backendRepo.id, sha: commit.sha },
      },
      update: {},
      create: {
        repositoryId: backendRepo.id,
        sha: commit.sha,
        message: commit.message,
        authorName: commit.authorName,
        authorEmail: commit.authorEmail,
        committedAt: commit.committedAt,
      },
    });
  }

  // Link both users to the repositories they contributed to.
  await prisma.repository.update({
    where: { id: backendRepo.id },
    data: {
      users: {
        connect: [{ id: admin.id }, { id: member.id }],
      },
    },
  });

  await prisma.repository.update({
    where: { id: frontendRepo.id },
    data: {
      users: {
        connect: [{ id: member.id }],
      },
    },
  });

  console.log("Seed completed successfully.");
  console.log("  Admin : admin@example.com / password123");
  console.log("  Member: member@example.com / password123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
