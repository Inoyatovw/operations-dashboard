# История операций

Дашборд личных финансов: сводка, график доходов и расходов, фильтры, история операций и форма для добавления и правки.

- **Фронтенд:** React 19, TypeScript (strict), Vite, TanStack Query, Recharts
- **Бэкенд:** FastAPI, SQLAlchemy, SQLite

## Запуск

Нужны Python 3.11+ и Node.js 22.22.2+ или 24.15+.

**Терминал 1, бэкенд:**

```bash
cd backend
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --factory --reload
```

**Терминал 2, фронтенд:**

```bash
cd frontend
npm install
npm run dev
```

Откройте http://localhost:5173. Документация API: http://127.0.0.1:8000/docs.

При первом запуске создаётся `backend/operations.db` с вымышленными операциями за год. Чтобы начать с пустой базы, удалите этот файл и запустите бэкенд с переменной `DEMO_DATA=0`.

### Одним процессом

Если собрать фронтенд до запуска бэкенда, FastAPI раздаёт и его:

```bash
cd frontend && npm install && npm run build
cd ../backend && uvicorn app.main:app --factory
```

Тогда всё приложение доступно на http://127.0.0.1:8000.

## Тесты

```bash
cd backend && python -m pytest
cd frontend && npm test && npm run typecheck
```

## API

| Метод | Путь | Что делает |
|---|---|---|
| GET | `/api/operations` | Список с фильтрами, сортировкой и страницами |
| POST | `/api/operations` | Добавить операцию |
| PUT | `/api/operations/{id}` | Изменить операцию |
| DELETE | `/api/operations/{id}` | Удалить операцию |
| GET | `/api/summary` | Итоги и данные графика по тем же фильтрам |
| GET | `/api/categories` | Категории доходов и расходов |

Фильтры: `type`, `category`, `date_from`, `date_to`, `q`. Для списка ещё `sort`, `order`, `page`, `page_size`.

## Структура

```
backend/app/
  main.py        маршруты и запуск
  schemas.py     схемы, проверка данных, список категорий
  service.py     фильтрация и расчёт сводки
  db.py          модель и подключение к базе
  seed.py        демо-данные
frontend/src/
  App.tsx        сборка страницы и окна
  api/           запросы к API и хуки TanStack Query
  components/    фильтры, сводка, график, таблица, форма
  hooks/         фильтры, связанные с адресом страницы
  lib/           форматирование, фильтры, проверка формы
  types.ts       типы ответов API
```

## Решения, которые стоит знать

- **Суммы хранятся и передаются в копейках** целыми числами, чтобы не было ошибок округления. В рубли их переводит только интерфейс.
- **Фильтры хранятся в адресе страницы**, поэтому обновление страницы их не сбрасывает, а ссылку можно отправить.
- **Итоги, график и список считает сервер** по одним и тем же фильтрам, поэтому они всегда совпадают.
- **Шаг графика выбирается по длине периода:** дни, недели, месяцы или годы.
- **Авторизации нет.** Проект рассчитан на локальный запуск; перед публикацией в интернете её нужно добавить.

## Что поменять под себя

- Категории: `CATEGORIES` в `backend/app/schemas.py`.
- Валюта: `CURRENCY` в `frontend/src/lib/format.ts` и подпись «Сумма, ₽» в `OperationForm.tsx`.
- Цвета: переменные в начале `frontend/src/styles.css`.
- База: переменная окружения `DATABASE_URL`. Код рассчитан на SQLite: для другой СУБД нужно изменить `make_engine` в `db.py` и поиск в `service.py`.
