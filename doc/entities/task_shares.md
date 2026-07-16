# Task Shares

Vínculo de compartilhamento de uma tarefa com outro usuário.

| Campo | Tipo | FK |
|-------|------|----|
| id | uuid | |
| task_id | uuid | Tasks |
| user_id | uuid | Users |
| is_active | boolean | |
| created_at | timestamptz | |
| updated_at | timestamptz | |
