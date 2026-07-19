import pytest
from rest_framework import status
from rest_framework_simplejwt.tokens import RefreshToken

from core.models import TaskShare

TASKS_URL = "/api/tasks/"


def auth_header(user):
    refresh = RefreshToken.for_user(user)
    return f"Bearer {refresh.access_token}"


@pytest.mark.django_db
def test_owner_can_share_task_by_email(auth_client, user, other_user, task):
    response = auth_client.post(
        f"{TASKS_URL}{task.id}/shares/",
        {"email": other_user.email, "permission": "view"},
        format="json",
    )

    assert response.status_code == status.HTTP_201_CREATED
    assert response.data["user_email"] == other_user.email
    assert response.data["permission"] == "view"
    task.refresh_from_db()
    assert task.is_shared is True


@pytest.mark.django_db
def test_shared_user_can_list_and_view_task(
    api_client,
    auth_client,
    other_user,
    task,
):
    auth_client.post(
        f"{TASKS_URL}{task.id}/shares/",
        {"email": other_user.email, "permission": "view"},
        format="json",
    )

    api_client.credentials(HTTP_AUTHORIZATION=auth_header(other_user))
    list_response = api_client.get(TASKS_URL)
    detail_response = api_client.get(f"{TASKS_URL}{task.id}/")

    assert list_response.status_code == status.HTTP_200_OK
    assert list_response.data["count"] == 1
    assert detail_response.status_code == status.HTTP_200_OK


@pytest.mark.django_db
def test_view_share_cannot_edit_task(api_client, auth_client, other_user, task):
    auth_client.post(
        f"{TASKS_URL}{task.id}/shares/",
        {"email": other_user.email, "permission": "view"},
        format="json",
    )

    api_client.credentials(HTTP_AUTHORIZATION=auth_header(other_user))
    response = api_client.patch(
        f"{TASKS_URL}{task.id}/",
        {"title": "Hack"},
        format="json",
    )

    assert response.status_code == status.HTTP_403_FORBIDDEN


@pytest.mark.django_db
def test_edit_share_can_update_task(api_client, auth_client, other_user, task):
    auth_client.post(
        f"{TASKS_URL}{task.id}/shares/",
        {"email": other_user.email, "permission": "edit"},
        format="json",
    )

    api_client.credentials(HTTP_AUTHORIZATION=auth_header(other_user))
    response = api_client.patch(
        f"{TASKS_URL}{task.id}/",
        {"title": "Editado pelo Bob"},
        format="json",
    )

    assert response.status_code == status.HTTP_200_OK
    assert response.data["title"] == "Editado pelo Bob"


@pytest.mark.django_db
def test_delete_share_soft_deletes(auth_client, other_user, task):
    create = auth_client.post(
        f"{TASKS_URL}{task.id}/shares/",
        {"email": other_user.email, "permission": "view"},
        format="json",
    )
    share_id = create.data["id"]

    response = auth_client.delete(f"{TASKS_URL}{task.id}/shares/{share_id}/")

    assert response.status_code == status.HTTP_204_NO_CONTENT
    share = TaskShare.objects.get(pk=share_id)
    assert share.is_active is False
    task.refresh_from_db()
    assert task.is_shared is False


@pytest.mark.django_db
def test_cannot_share_with_unknown_email(auth_client, task):
    response = auth_client.post(
        f"{TASKS_URL}{task.id}/shares/",
        {"email": "nobody@example.com", "permission": "view"},
        format="json",
    )

    assert response.status_code == status.HTTP_400_BAD_REQUEST
