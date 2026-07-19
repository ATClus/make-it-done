from django.db import migrations


STATUSES = (
    ("in_progress", "Tarefa em andamento"),
    ("pending", "Tarefa pendente"),
    ("done", "Tarefa concluída"),
)


def seed_task_statuses(apps, schema_editor):
    TaskStatus = apps.get_model("core", "TaskStatus")
    for name, description in STATUSES:
        TaskStatus.objects.get_or_create(
            name=name,
            defaults={"description": description, "is_active": True},
        )


def unseed_task_statuses(apps, schema_editor):
    TaskStatus = apps.get_model("core", "TaskStatus")
    TaskStatus.objects.filter(name__in=[name for name, _ in STATUSES]).delete()


class Migration(migrations.Migration):

    dependencies = [
        ("core", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(seed_task_statuses, unseed_task_statuses),
    ]
