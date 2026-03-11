# Farm Focus

Учебный проект для практики разработки и тестирования REST API.

## Стек

- Node.js
- NestJS
- Prisma
- PostgreSQL
- Docker
- Postman

## Структура проекта

```text
focus-farm
│
├── api                # backend (NestJS)
├── docker-compose.yml
└── README.md
```

## Основные функции API

- регистрация пользователя
- авторизация
- старт фокус-сессии
- завершение фокус-сессии
- статистика фокус-сессий

## Запуск проекта

```bash
cd api
npm install
npm run start:dev
```