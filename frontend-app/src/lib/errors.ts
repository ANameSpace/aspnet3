import { ApiError } from '../api'

function firstValidationMessage(error: ApiError): string | null {
  const errors = error.problem?.errors
  if (!errors) {
    return null
  }

  for (const messages of Object.values(errors)) {
    if (messages.length > 0) {
      return messages[0]
    }
  }

  return null
}

/**
 * Превращает ошибку API в понятное пользователю сообщение.
 * Отдельно обрабатывает 401/403/404/409/429 и ошибки сети (CORS, backend не запущен).
 */
export function describeError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 429) {
      return error.retryAfterSeconds !== null
        ? `Слишком много попыток. Повторите через ${error.retryAfterSeconds} с.`
        : 'Слишком много попыток. Попробуйте позже.'
    }

    if (error.status === 401) {
      // Для входа backend возвращает понятный detail («Неверное имя…»),
      // а защищённые эндпоинты без тела — общий текст про истёкший токен.
      return error.problem?.detail ?? 'Требуется вход: токен отсутствует или истёк.'
    }

    if (error.status === 403) {
      return error.problem?.detail ?? 'Недостаточно прав для этой операции.'
    }

    if (error.status === 404) {
      return error.problem?.detail ?? 'Запись не найдена.'
    }

    if (error.status === 409) {
      return error.problem?.detail ?? 'Операция конфликтует с текущими данными.'
    }

    return (
      firstValidationMessage(error) ??
      error.problem?.detail ??
      error.problem?.title ??
      error.message
    )
  }

  if (error instanceof TypeError) {
    return 'Не удалось связаться с API. Проверьте, что backend запущен, а адрес разрешён в CORS.'
  }

  if (error instanceof Error) {
    return error.message
  }

  return 'Неизвестная ошибка. Попробуйте ещё раз.'
}
