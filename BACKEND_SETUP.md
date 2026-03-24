# Backend MVP setup

## Рекомендуемая структура API

```txt
app/
  api/
    auth/
      login/route.ts
    dashboard/route.ts
    applications/
      route.ts
      [id]/route.ts
    documents/route.ts
    profile/route.ts
prisma/
  schema.prisma
  seed.ts
src/
  lib/
    api.ts
    auth.ts
    env.ts
    password.ts
    prisma.ts
    validators/
      application.ts
      auth.ts
      document.ts
      profile.ts
middleware.ts
.env.example
```

## Установка

```bash
npm i @prisma/client prisma zod jose bcryptjs date-fns
npm i -D tsx @types/bcryptjs
```

## Prisma

```bash
npx prisma generate
npx prisma migrate dev --name init
npx prisma db seed
```

## Запуск

```bash
npm run dev
```

## Демо-логин

- Email: `demo@garant.local`
- Password: `demo12345`
