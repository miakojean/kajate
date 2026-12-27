import base64
import hashlib
import json
import urllib.error
import urllib.parse
import urllib.request

BASE = "http://127.0.0.1:8000/account"
VERIFIER = "kajate-pkce-verifier-de-test-1234567890-abcdef"
CHALLENGE = (
    base64.urlsafe_b64encode(hashlib.sha256(VERIFIER.encode("ascii")).digest())
    .rstrip(b"=")
    .decode("ascii")
)
STATE = "state-test-123"
REDIRECT_URI = "kajate://auth/callback"


def post_json(url: str, payload: dict):
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req) as resp:
            return resp.status, json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as err:
        return err.code, err.read().decode("utf-8")


# 1. Inscription avec paramètres PKCE
status, data = post_json(
    f"{BASE}/register/",
    {
        "username": "test_pkce_01",
        "email": "test_pkce_01@example.com",
        "password": "KajateTest!2026",
        "code_challenge": CHALLENGE,
        "state": STATE,
        "redirect_uri": REDIRECT_URI,
    },
)
print("REGISTER:", status, data)
assert status == 201 and isinstance(data, dict) and data.get("redirect_url"), "Échec register"

# 2. Extraction de code et state depuis kajate://auth/callback?code=...&state=...
qs = urllib.parse.parse_qs(urllib.parse.urlparse(data["redirect_url"]).query)
assert qs.get("state") == [STATE], "State invalide"
code = qs["code"][0]

# 3. Échange code + code_verifier -> JWT
status, tokens = post_json(
    f"{BASE}/token/",
    {"code": code, "code_verifier": VERIFIER, "redirect_uri": REDIRECT_URI},
)
print("TOKEN:", status, list(tokens.keys()) if isinstance(tokens, dict) else tokens)
assert status == 200 and isinstance(tokens, dict) and "access" in tokens, "Échec échange token"

# 4. Vérification anti-rejeu (le même code doit être refusé)
status_replay, replay_data = post_json(
    f"{BASE}/token/",
    {"code": code, "code_verifier": VERIFIER, "redirect_uri": REDIRECT_URI},
)
print("REPLAY:", status_replay, replay_data)
assert status_replay == 400, "Le code devrait être refusé au 2e essai !"
print("OK : flux PKCE complet validé.")