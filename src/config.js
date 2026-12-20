export const WORKER_API_URL = (
  import.meta.env.VITE_API_URL || 'https://shizu.reineemedia.workers.dev'
).replace(/\/+$/, '')
