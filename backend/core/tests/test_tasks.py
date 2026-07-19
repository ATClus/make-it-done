import pytest
from rest_framework import status

from core.models import Task

TASKS_URL = "/api/tasks/"
STATUSES_URL = "/api/task-statuses/"


@pytest.mark.django_db
def test_list_tasks_requires_authentication(api_client):
    response = api_client.get(TASKS_URL)
    assert response.status_code == status.HTTP_401_UNAUTHORIZED


@pytest.mark.django_db
def test_list_task_statuses(auth_client, pending_status, done_status):
    response = auth_client.get(STATUSES_URL)

    assert response.status_code == status.HTTP_200_OK
    names = {item["name"] for item in response.data["results"]}
    assert {"pending", "done"}.issubset(names)


@pytest.mark.django_db
def test_create_task(auth_client, pending_status):
    payload = {
        "title": "Comprar leite",
        "description": "No mercado",
        "status": str(pending_status.id),
    }

    response = auth_client.post(TASKS_URL, payload, format="json")

    assert response.status_code == status.HTTP_201_CREATED
    assert response.data["title"] == "Comprar leite"
    assert response.data["status_name"] == "pending"
    assert Task.objects.filter(title="Comprar leite").exists()


@pytest.mark.django_db
def test_list_only_own_active_tasks(
    auth_client,
    user,
    other_user,
    pending_status,
    task,
):
    Task.objects.create(
        user=other_user,
        title="Tarefa do Bob",
        status=pending_status,
    )
    Task.objects.create(
        user=user,
        title="Inativa",
        status=pending_status,
        is_active=False,
    )

    response = auth_client.get(TASKS_URL)

    assert response.status_code == status.HTTP_200_OK
    titles = [item["title"] for item in response.data["results"]]
    assert titles == ["Tarefa de teste"]


@pytest.mark.django_db
def test_retrieve_task(auth_client, task):
    response = auth_client.get(f"{TASKS_URL}{task.id}/")

    assert response.status_code == status.HTTP_200_OK
    assert response.data["id"] == str(task.id)
    assert response.data["title"] == "Tarefa de teste"


@pytest.mark.django_db
def test_update_task(auth_client, task, done_status):
    payload = {
        "title": "Tarefa atualizada",
        "status": str(done_status.id),
    }

    response = auth_client.patch(f"{TASKS_URL}{task.id}/", payload, format="json")

    assert response.status_code == status.HTTP_200_OK
    assert response.data["title"] == "Tarefa atualizada"
    assert response.data["status_name"] == "done"


@pytest.mark.django_db
def test_delete_task_soft_deletes(auth_client, task):
    response = auth_client.delete(f"{TASKS_URL}{task.id}/")

    assert response.status_code == status.HTTP_204_NO_CONTENT
    task.refresh_from_db()
    assert task.is_active is False

    list_response = auth_client.get(TASKS_URL)
    assert list_response.data["count"] == 0


@pytest.mark.django_db
def test_cannot_access_other_user_task(
    auth_client,
    other_user,
    pending_status,
):
    foreign_task = Task.objects.create(
        user=other_user,
        title="Segredo do Bob",
        status=pending_status,
    )

    response = auth_client.get(f"{TASKS_URL}{foreign_task.id}/")

    assert response.status_code == status.HTTP_404_NOT_FOUND
