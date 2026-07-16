# Tasks

Tarefas do usuário, com status e indicação de compartilhamento.

| Campo | Tipo | FK |
|-------|------|----|
| id | uuid | |
| user_id | uuid | Users |
| title | varchar | |
| description | text | |
| status | uuid | Task Status |
| is_active | boolean | |
| is_shared | boolean | |
| created_at | timestamptz | |
| updated_at | timestamptz | |
