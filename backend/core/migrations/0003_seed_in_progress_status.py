from django.db import migrations


def seed_in_progress(apps, schema_editor):
    TaskStatus = apps.get_model("core", "TaskStatus")
    TaskStatus.objects.get_or_create(
        name="in_progress",
        defaults={
            "description": "Tarefa em andamento",
            "is_active": True,
        },
    )


def unseed_in_progress(apps, schema_editor):
    TaskStatus = apps.get_model("core", "TaskStatus")
    TaskStatus.objects.filter(name="in_progress").delete()


class Migration(migrations.Migration):

    dependencies = [
        ("core", "0002_seed_task_statuses"),
    ]

    operations = [
        migrations.RunPython(seed_in_progress, unseed_in_progress),
    ]
