# Tasks

Tarefas do usuário, com status, categoria opcional e indicação de compartilhamento.

| Campo | Tipo | FK |
|-------|------|----|
| id | uuid | |
| user_id | uuid | Users |
| category_id | uuid (nullable) | Categories |
| title | varchar | |
| description | text | |
| status | uuid | Task Status |
| due_date | timestamptz | |
| is_active | boolean | |
| is_shared | boolean | |
| created_at | timestamptz | |
| updated_at | timestamptz | |
