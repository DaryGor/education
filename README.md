# Learning RAG MVP (React + TS + Node)

Учебный MVP: чат-помощник по документации продукта.

## Что уже есть

- `frontend` (React + TypeScript + Vite): простая чат-страница.
- `backend` (Node.js + Express + TypeScript): endpoint `POST /chat`.
- `RAG v1 (local vector index)`: документы индексируются заранее в `backend/data/*`, затем backend ищет по косинусной близости.

## Быстрый старт

1. Установить зависимости:

```bash
npm install
```

2. Построить индекс знаний:

```bash
npm run index:backend
```

Что происходит:
- `backend/src/indexer.ts` берет документы из `backend/src/docs.ts`
- разбивает на chunks (пока 1 документ = 1 chunk)
- строит словарь + TF-IDF векторы
- сохраняет `backend/data/chunks.json` и `backend/data/index.json`

3. Запустить backend (терминал 1):

```bash
npm run dev:backend
```

4. Запустить frontend (терминал 2):

```bash
npm run dev:frontend
```

5. Открыть `http://localhost:5173`.

## Как учиться на этом шаге

1. Меняй документы в `backend/src/docs.ts`.
2. Запускай `npm run index:backend`, чтобы обновить индекс.
3. Задавай вопросы во фронте и смотри, какие источники подбираются.
4. Проверь endpoint напрямую:

```bash
curl -X POST http://localhost:4000/chat \
  -H "Content-Type: application/json" \
  -d '{"question":"как быстрее запустить кампанию?"}'
```

## Что делать дальше

1. Заменить TF-IDF векторы на embeddings модели.
2. Вынести хранение индекса в vector DB.
3. Добавить LLM для финального ответа.
4. Добавить историю диалога и роли пользователя.
