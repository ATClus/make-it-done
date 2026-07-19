from unittest.mock import patch

import pytest
from rest_framework import status

from core.inspire import InspireAPIError

INSPIRE_URL = "/api/inspire/"


@pytest.mark.django_db
def test_inspire_requires_authentication(api_client):
    response = api_client.get(INSPIRE_URL)
    assert response.status_code == status.HTTP_401_UNAUTHORIZED


@pytest.mark.django_db
@patch("core.views.fetch_inspire_quote")
def test_inspire_returns_quote(mock_fetch, auth_client):
    mock_fetch.return_value = {
        "content": "A disciplina é a ponte entre metas e realizações.",
        "author": "Jim Rohn",
    }

    response = auth_client.get(INSPIRE_URL)

    assert response.status_code == status.HTTP_200_OK
    assert response.data["content"].startswith("A disciplina")
    assert response.data["author"] == "Jim Rohn"
    mock_fetch.assert_called_once()


@pytest.mark.django_db
@patch("core.views.fetch_inspire_quote")
def test_inspire_returns_502_when_upstream_fails(mock_fetch, auth_client):
    mock_fetch.side_effect = InspireAPIError("Não foi possível obter a citação.")

    response = auth_client.get(INSPIRE_URL)

    assert response.status_code == status.HTTP_502_BAD_GATEWAY
    assert "citação" in response.data["detail"].lower()


@pytest.mark.django_db
@patch("core.inspire.urllib.request.urlopen")
def test_fetch_inspire_quote_normalizes_dummyjson_payload(mock_urlopen):
    from core.inspire import fetch_inspire_quote

    class FakeResponse:
        def read(self):
            return b'{"quote":"Keep going.","author":"Someone"}'

        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

    mock_urlopen.return_value = FakeResponse()

    quote = fetch_inspire_quote()

    assert quote == {"content": "Keep going.", "author": "Someone"}
