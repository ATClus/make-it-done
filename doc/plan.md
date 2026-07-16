# Make It Done

Web app de gerenciamento de tarefas: React + Tailwind (frontend), Django/DRF + JWT (backend), PostgreSQL, Docker e GitHub Actions. Testes com pytest e Selenium.

---

## Requisitos funcionais

- [ ] **RF-01 Auth** — registro/login com JWT (access + refresh)
- [ ] **RF-02 Tarefas** — CRUD persistente (título, descrição, status, categoria)
- [ ] **RF-03 Categorias** — CRUD por usuário; vincular a tarefas (SET NULL ao excluir)
- [ ] **RF-04 Compartilhamento** — share por e-mail com permissão `view` ou `edit`
- [ ] **RF-05 Status** — toggle `pending` ↔ `done` com feedback visual imediato
- [ ] **RF-06 Filtros** — categoria, status, busca + paginação na API
- [ ] **RF-07 API externa** — proxy no backend (ex.: citações); UI + testes com mock

---

## Stack e entregáveis

### Frontend
- [ ] React + Vite + Tailwind
- [ ] Auth, CRUD tarefas/categorias, toggle, share, filtros, widget externo
- [ ] E2E com Selenium

### Backend
- [ ] Django + DRF + SimpleJWT
- [ ] Modelos: Category, Task, TaskShare
- [ ] Endpoints dos RFs + permissões (dono / viewer / editor)
- [ ] Testes com pytest

### Infra
- [ ] PostgreSQL + Docker Compose (`web`, `api`, `db`)
- [ ] GitHub Actions (lint, pytest, build)

---

## Modelo e API

Campos e FKs em [`doc/entities/`](./entities/).

```
Users
 ├── Categories
 ├── Tasks ──→ Task Status
 └── Task Shares ← Tasks (user compartilhado)
```

| Método | Rota | Auth | RF |
|--------|------|------|----|
| POST | `/api/auth/register/` `/login/` `/refresh/` | pública | RF-01 |
| CRUD | `/api/categories/` | JWT | RF-03 |
| CRUD | `/api/tasks/` | JWT | RF-02 |
| POST | `/api/tasks/{id}/toggle/` | JWT | RF-05 |
| CRUD | `/api/tasks/{id}/shares/` | JWT | RF-04 |
| GET | `/api/inspire/` | JWT | RF-07 |

`GET /api/tasks/`: `?status=&search=&page=` (+ `category=` quando houver vínculo tarefa↔categoria)

---

## Fases

| Fase | Escopo | Saída |
|------|--------|--------|
| 0 | Monorepo, Docker, bootstrap Django/React, CI mínimo | `compose up` sobe tudo |
| 1 | Auth (RF-01) | login na SPA |
| 2 | Tarefas + toggle (RF-02, RF-05) | CRUD + status |
| 3 | Categorias + filtros (RF-03, RF-06) | listagem filtrada |
| 4 | Compartilhamento (RF-04) | view/edit |
| 5 | API externa (RF-07) | widget + mock |
| 6 | Selenium, CI completo, README | pronto para avaliação |

**Pronto quando:** RFs demonstráveis, `compose up` ok, pytest e E2E passam, README basta para subir o projeto.

**Fora do MVP:** OAuth, WebSocket, soft delete, mobile, i18n.
