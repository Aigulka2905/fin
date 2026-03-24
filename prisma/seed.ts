import { ApplicationStatus, DocumentCategory, PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/password";

const prisma = new PrismaClient();

async function main() {
  await prisma.applicationStatusHistory.deleteMany();
  await prisma.application.deleteMany();
  await prisma.document.deleteMany();
  await prisma.bank.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await hashPassword("demo12345");

  const user = await prisma.user.create({
    data: {
      email: "demo@garant.local",
      passwordHash,
      companyName: 'ООО "СтройИнвест"',
      inn: "7701234567",
      kpp: "770101001",
      ogrn: "1027700132195",
      okved: "41.20",
      legalAddress: "г. Москва, ул. Тверская, д. 12",
      contactPhone: "+7 (495) 123-45-67",
      contactEmail: "finance@stroyinvest.ru",
      directorName: "Иванов Сергей Петрович",
    },
  });

  const [sber, vtb, alfa, gazprom, tinkoff] = await Promise.all([
    prisma.bank.create({
      data: {
        name: "Сбербанк",
        code: "SBER",
        logoUrl: "/banks/sber.svg",
        baseRateMin: 2.1,
        baseRateMax: 3.5,
        isActive: true,
      },
    }),
    prisma.bank.create({
      data: {
        name: "ВТБ",
        code: "VTB",
        logoUrl: "/banks/vtb.svg",
        baseRateMin: 2.4,
        baseRateMax: 3.7,
        isActive: false,
      },
    }),
    prisma.bank.create({
      data: {
        name: "Альфа-Банк",
        code: "ALFA",
        logoUrl: "/banks/alfa.svg",
        baseRateMin: 2.6,
        baseRateMax: 3.9,
        isActive: false,
      },
    }),
    prisma.bank.create({
      data: {
        name: "Газпромбанк",
        code: "GPB",
        logoUrl: "/banks/gpb.svg",
        baseRateMin: 2.5,
        baseRateMax: 3.8,
        isActive: false,
      },
    }),
    prisma.bank.create({
      data: {
        name: "Т-Банк",
        code: "TINK",
        logoUrl: "/banks/tbank.svg",
        baseRateMin: 2.8,
        baseRateMax: 4.1,
        isActive: false,
      },
    }),
  ]);

  const app1 = await prisma.application.create({
    data: {
      applicationNumber: "BG-2024-001",
      userId: user.id,
      bankId: sber.id,
      amount: 5_000_000,
      commissionRate: 2.8,
      status: ApplicationStatus.IN_REVIEW,
      purpose: "Банковская гарантия исполнения контракта 44-ФЗ",
      createdAt: new Date("2026-03-10T10:00:00.000Z"),
      expiresAt: new Date("2026-12-31T00:00:00.000Z"),
      statusHistory: {
        create: [
          { status: ApplicationStatus.SUBMITTED, note: "Заявка отправлена", createdAt: new Date("2026-03-10T10:00:00.000Z") },
          { status: ApplicationStatus.IN_REVIEW, note: "Проверка банком", createdAt: new Date("2026-03-11T08:30:00.000Z") },
        ],
      },
    },
  });

  await prisma.application.create({
    data: {
      applicationNumber: "BG-2024-002",
      userId: user.id,
      bankId: sber.id,
      amount: 2_300_000,
      commissionRate: 2.5,
      status: ApplicationStatus.ISSUED,
      issuedAt: new Date("2026-03-05T12:00:00.000Z"),
      createdAt: new Date("2026-03-01T10:00:00.000Z"),
      statusHistory: {
        create: [
          { status: ApplicationStatus.SUBMITTED, createdAt: new Date("2026-03-01T10:00:00.000Z") },
          { status: ApplicationStatus.APPROVED, createdAt: new Date("2026-03-03T10:00:00.000Z") },
          { status: ApplicationStatus.ISSUED, createdAt: new Date("2026-03-05T12:00:00.000Z") },
        ],
      },
    },
  });

  await prisma.application.create({
    data: {
      applicationNumber: "BG-2024-003",
      userId: user.id,
      bankId: vtb.id,
      amount: 1_700_000,
      commissionRate: 3.1,
      status: ApplicationStatus.REJECTED,
      createdAt: new Date("2026-02-20T10:00:00.000Z"),
      statusHistory: {
        create: [
          { status: ApplicationStatus.SUBMITTED, createdAt: new Date("2026-02-20T10:00:00.000Z") },
          { status: ApplicationStatus.REJECTED, note: "Недостаточно документов", createdAt: new Date("2026-02-22T10:00:00.000Z") },
        ],
      },
    },
  });

  await prisma.document.createMany({
    data: [
      {
        userId: user.id,
        filename: "ustav.pdf",
        originalName: "Устав.pdf",
        mimeType: "application/pdf",
        sizeBytes: 524288,
        category: DocumentCategory.CONSTITUTIONAL,
        storagePath: "uploads/ustav.pdf",
      },
      {
        userId: user.id,
        filename: "balance.pdf",
        originalName: "Бухгалтерский баланс 2025.pdf",
        mimeType: "application/pdf",
        sizeBytes: 734003,
        category: DocumentCategory.FINANCIAL,
        storagePath: "uploads/balance.pdf",
      },
      {
        userId: user.id,
        filename: "contract.pdf",
        originalName: "Контракт №144-ГЗ.pdf",
        mimeType: "application/pdf",
        sizeBytes: 412000,
        category: DocumentCategory.LEGAL,
        storagePath: "uploads/contract.pdf",
      },
      {
        userId: user.id,
        filename: "statement.pdf",
        originalName: "Справка об отсутствии задолженности.pdf",
        mimeType: "application/pdf",
        sizeBytes: 198000,
        category: DocumentCategory.OTHER,
        storagePath: "uploads/statement.pdf",
      },
    ],
  });

  console.info("Seed completed", {
    userId: user.id,
    activeApplicationId: app1.id,
    banks: [sber.code, vtb.code, alfa.code, gazprom.code, tinkoff.code],
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
