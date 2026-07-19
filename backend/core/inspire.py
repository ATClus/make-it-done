import json
import urllib.error
import urllib.request

from django.conf import settings


class InspireAPIError(Exception):
    """Falha ao consultar a API externa de citações."""


def fetch_inspire_quote() -> dict:
    """
    Busca uma citação na API externa e normaliza o payload.
    Retorno: {"content": str, "author": str}
    """
    url = getattr(
        settings,
        "INSPIRE_API_URL",
        "https://dummyjson.com/quotes/random",
    )
    request = urllib.request.Request(
        url,
        headers={"User-Agent": "MakeItDone/1.0", "Accept": "application/json"},
        method="GET",
    )

    try:
        with urllib.request.urlopen(request, timeout=8) as response:
            raw = response.read().decode("utf-8")
            payload = json.loads(raw)
    except (
        urllib.error.URLError,
        urllib.error.HTTPError,
        TimeoutError,
        json.JSONDecodeError,
        ValueError,
    ) as exc:
        raise InspireAPIError("Não foi possível obter a citação.") from exc

    return _normalize_quote(payload)


def _normalize_quote(payload) -> dict:
    # dummyjson: {"quote": "...", "author": "..."}
    # quotable.io: {"content": "...", "author": "..."}
    if isinstance(payload, dict):
        content = payload.get("content") or payload.get("quote")
        if content:
            return {
                "content": str(content),
                "author": str(payload.get("author") or "Desconhecido"),
            }

    # zenquotes.io: [{"q": "...", "a": "..."}]
    if isinstance(payload, list) and payload:
        first = payload[0]
        if isinstance(first, dict) and first.get("q"):
            return {
                "content": str(first["q"]),
                "author": str(first.get("a") or "Desconhecido"),
            }

    raise InspireAPIError("Resposta inesperada da API externa.")
