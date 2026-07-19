import pytest
from rest_framework import status

from core.models import Category, Task

CATEGORIES_URL = "/api/categories/"
TASKS_URL = "/api/tasks/"


@pytest.mark.django_db
def test_list_categories_requires_authentication(api_client):
    response = api_client.get(CATEGORIES_URL)
    assert response.status_code == status.HTTP_401_UNAUTHORIZED


@pytest.mark.django_db
def test_create_category(auth_client):
    payload = {
        "name": "Pessoal",
        "description": "Tarefas pessoais",
    }

    response = auth_client.post(CATEGORIES_URL, payload, format="json")

    assert response.status_code == status.HTTP_201_CREATED
    assert response.data["name"] == "Pessoal"
    assert Category.objects.filter(name="Pessoal").exists()


@pytest.mark.django_db
def test_list_only_own_active_categories(auth_client, user, other_user, category):
    Category.objects.create(user=other_user, name="Do Bob")
    Category.objects.create(user=user, name="Inativa", is_active=False)

    response = auth_client.get(CATEGORIES_URL)

    assert response.status_code == status.HTTP_200_OK
    names = [item["name"] for item in response.data["results"]]
    assert names == ["Trabalho"]


@pytest.mark.django_db
def test_update_category(auth_client, category):
    response = auth_client.patch(
        f"{CATEGORIES_URL}{category.id}/",
        {"name": "Casa"},
        format="json",
    )

    assert response.status_code == status.HTTP_200_OK
    assert response.data["name"] == "Casa"


@pytest.mark.django_db
def test_delete_category_sets_task_category_null(
    auth_client,
    user,
    pending_status,
    category,
):
    task = Task.objects.create(
        user=user,
        title="Com categoria",
        status=pending_status,
        category=category,
    )

    response = auth_client.delete(f"{CATEGORIES_URL}{category.id}/")

    assert response.status_code == status.HTTP_204_NO_CONTENT
    category.refresh_from_db()
    task.refresh_from_db()
    assert category.is_active is False
    assert task.category_id is None


@pytest.mark.django_db
def test_cannot_access_other_user_category(auth_client, other_user):
    foreign = Category.objects.create(user=other_user, name="Segredo")

    response = auth_client.get(f"{CATEGORIES_URL}{foreign.id}/")

    assert response.status_code == status.HTTP_404_NOT_FOUND


@pytest.mark.django_db
def test_create_task_with_own_category(auth_client, pending_status, category):
    payload = {
        "title": "Com categoria",
        "status": str(pending_status.id),
        "category": str(category.id),
    }

    response = auth_client.post(TASKS_URL, payload, format="json")

    assert response.status_code == status.HTTP_201_CREATED
    assert str(response.data["category"]) == str(category.id)
    assert response.data["category_name"] == "Trabalho"


@pytest.mark.django_db
def test_create_task_rejects_foreign_category(
    auth_client,
    other_user,
    pending_status,
):
    foreign = Category.objects.create(user=other_user, name="Do Bob")
    payload = {
        "title": "Invasão",
        "status": str(pending_status.id),
        "category": str(foreign.id),
    }

    response = auth_client.post(TASKS_URL, payload, format="json")

    assert response.status_code == status.HTTP_400_BAD_REQUEST
