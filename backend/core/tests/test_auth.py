import pytest
from django.contrib.auth import get_user_model
from rest_framework import status

User = get_user_model()

REGISTER_URL = "/api/auth/register/"
LOGIN_URL = "/api/auth/login/"
REFRESH_URL = "/api/auth/refresh/"


@pytest.mark.django_db
def test_register_creates_user_and_returns_tokens(api_client):
    payload = {
        "username": "nova",
        "fullname": "Nova Usuária",
        "email": "nova@example.com",
        "password": "Str0ngPass!",
    }

    response = api_client.post(REGISTER_URL, payload, format="json")

    assert response.status_code == status.HTTP_201_CREATED
    assert "access" in response.data
    assert "refresh" in response.data
    assert response.data["user"]["username"] == "nova"
    assert User.objects.filter(username="nova").exists()


@pytest.mark.django_db
def test_register_rejects_duplicate_username(api_client, user):
    payload = {
        "username": user.username,
        "fullname": "Outra Pessoa",
        "email": "outra@example.com",
        "password": "Str0ngPass!",
    }

    response = api_client.post(REGISTER_URL, payload, format="json")

    assert response.status_code == status.HTTP_400_BAD_REQUEST


@pytest.mark.django_db
def test_login_returns_tokens_and_user(api_client, user):
    payload = {"username": "alice", "password": "Str0ngPass!"}

    response = api_client.post(LOGIN_URL, payload, format="json")

    assert response.status_code == status.HTTP_200_OK
    assert "access" in response.data
    assert "refresh" in response.data
    assert response.data["user"]["username"] == "alice"


@pytest.mark.django_db
def test_login_rejects_invalid_credentials(api_client, user):
    payload = {"username": "alice", "password": "senha-errada"}

    response = api_client.post(LOGIN_URL, payload, format="json")

    assert response.status_code == status.HTTP_401_UNAUTHORIZED


@pytest.mark.django_db
def test_refresh_returns_new_access_token(api_client, user):
    login = api_client.post(
        LOGIN_URL,
        {"username": "alice", "password": "Str0ngPass!"},
        format="json",
    )
    refresh = login.data["refresh"]

    response = api_client.post(REFRESH_URL, {"refresh": refresh}, format="json")

    assert response.status_code == status.HTTP_200_OK
    assert "access" in response.data
