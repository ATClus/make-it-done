import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

from core.models import Category, Task, TaskStatus

User = get_user_model()


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def user(db):
    return User.objects.create_user(
        username="alice",
        email="alice@example.com",
        fullname="Alice Silva",
        password="Str0ngPass!",
    )


@pytest.fixture
def other_user(db):
    return User.objects.create_user(
        username="bob",
        email="bob@example.com",
        fullname="Bob Santos",
        password="Str0ngPass!",
    )


@pytest.fixture
def auth_client(api_client, user):
    refresh = RefreshToken.for_user(user)
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {refresh.access_token}")
    return api_client


@pytest.fixture
def pending_status(db):
    status, _ = TaskStatus.objects.get_or_create(
        name="pending",
        defaults={"description": "Tarefa pendente", "is_active": True},
    )
    return status


@pytest.fixture
def done_status(db):
    status, _ = TaskStatus.objects.get_or_create(
        name="done",
        defaults={"description": "Tarefa concluída", "is_active": True},
    )
    return status


@pytest.fixture
def category(user):
    return Category.objects.create(
        user=user,
        name="Trabalho",
        description="Tarefas do trabalho",
    )


@pytest.fixture
def task(user, pending_status):
    return Task.objects.create(
        user=user,
        title="Tarefa de teste",
        description="Descrição",
        status=pending_status,
    )
