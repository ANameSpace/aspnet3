import { API_BASE_URL } from '../api'

/**
 * Приводит значение Product.image к URL, который можно открыть в браузере.
 * Поддерживает абсолютные URL, пути вида images/products/x.jpg и просто имена файлов.
 */
export function resolveImageUrl(image: string | null | undefined): string | null {
  if (!image) {
    return null
  }

  const value = image.trim()
  if (!value) {
    return null
  }

  if (/^https?:\/\//i.test(value)) {
    return value
  }

  let path = value.replace(/^~\//, '').replace(/^\/+/, '')
  if (!path.includes('/')) {
    path = `images/products/${path}`
  }

  return `${API_BASE_URL}/${path}`
}
