# CampusFind — Lost & Found Management System

CampusFind is a desktop-based Lost & Found Management System built with Electron, HTML, CSS and JavaScript.

## Features

- Dashboard with statistics
- Report Lost Item
- Report Found Item
- Search and filtering
- Item details modal
- Claim requests
- Admin panel
- Approve/reject claims
- Mark items as claimed
- Delete reports
- Local persistent JSON storage
- Electron IPC with secure preload bridge

## Requirements

- Node.js
- npm
- VS Code

## Run

```bash
npm install
npm start
```

## Project Structure

- `main.js` — Electron main process and data operations
- `preload.js` — secure IPC bridge
- `src/index.html` — application UI
- `src/style.css` — styling
- `src/renderer.js` — frontend logic
- `database/data.json` — demo seed data

## Notes

Electron stores runtime data in the application's userData directory so reports remain available after restarting the app.
