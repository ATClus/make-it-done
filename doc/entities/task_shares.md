# Task Shares

Vínculo de compartilhamento de uma tarefa com outro usuário, com permissão de acesso.

| Campo | Tipo | FK |
|-------|------|----|
| id | uuid | |
| task_id | uuid | Tasks |
| user_id | uuid | Users |
| permission | varchar | |
| is_active | boolean | |
| created_at | timestamptz | |
| updated_at | timestamptz | |
