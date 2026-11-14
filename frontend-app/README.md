# frontend-app

React + TypeScript + Vite клиент для ASP.NET Core API из `../backend`.

## Запуск

```powershell
pnpm install
pnpm dev
```

Приложение открывается на <http://localhost:5173>. Порт фиксирован (`strictPort: true`), потому что он указан в `Cors:AllowedOrigins` бэкенда.

Бэкенд запускается отдельно:

```powershell
dotnet run --project ..\backend\PSite3.csproj --launch-profile http
```

## Переменные окружения

Скопируйте `.env.example` в `.env.local` и при необходимости измените адрес API:

```
VITE_API_BASE_URL=http://localhost:5164
```

Если переменная не задана, используется `http://localhost:5164`.

## API-слой

`src/api/` — типизированный клиент, по модулю на каждый контроллер:

- `http.ts` — `fetch`-обёртка: `Authorization: Bearer`, `Content-Type: application/json`, разбор `ProblemDetails`, `ApiError` (`status`, `problem`), чтение `X-Total-Count` для постраничных списков.
- `session.ts` — токен и пользователь в `localStorage`, проверка срока действия.
- `types.ts` — типы DTO бэкенда (`IsoDateTime` — строка, `ReservationStatus` — число).
- `config.ts` — базовый адрес API из `VITE_API_BASE_URL`.
- `index.ts` — объект `api` со всеми модулями и повторные экспорты типов/ошибок.

```ts
import { api, ApiError } from './api'

const auth = await api.auth.login({ userName: 'apiadmin', password: 'Admin123!' })
const { items } = await api.products.list()
const own = await api.users.get(auth.user.id)
```

`api.auth.login`/`register` сами сохраняют сессию, `api.auth.logout` — очищает.

## Обработка ошибок

Все неуспешные ответы приходят как `ApiError`:

| Статус | Причина |
| --- | --- |
| 400 | ошибка валидации, подробности в `problem.errors` |
| 401 | нет токена или он истёк |
| 403 | нет прав (роль/владение ресурсом, попытка повысить роль) |
| 404 | ресурс не найден |
| 429 | превышен лимит попыток входа; задержка — `error.retryAfterSeconds` |

## Скрипты

```powershell
pnpm dev      # dev-сервер
pnpm build    # tsc -b && vite build
pnpm lint     # oxlint
pnpm preview  # предпросмотр сборки
```
