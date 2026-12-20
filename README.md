# Движники DBD

Сайт турнира по Dead by Daylight (4 игрока в команде включая мана, правила **DBDRANKED**).

## Локальный запуск
```bash
npm install
npm run dev
```

## Обновление контента
- Все правила, тиры, баны и билды: `src/data/tournamentData.js`
- Картинки и скрины с `balancedbydaylight.com/balance-checker`: папка `public/images/`
- Деплой на GitHub Pages: `.github/workflows/deploy.yml` (Settings → Pages → GitHub Actions)
