import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
from pydantic import ValidationError
from starlette.responses import JSONResponse

from app.core.body_size import MOST_BYTES, LimitBodySize
from app.core.config import Settings
from app.export_openapi import CONTRACT_FILE, current_contract
from app.main import create_app

WEBSITE = "http://localhost:3000"
FAKE_SECRET = "sb_secret_this_is_a_fake_test_value"


def make_settings(**values) -> Settings:
    # _env_file=None keeps the tests away from your real backend/.env.
    return Settings(_env_file=None, **{"environment": "test", "cors_origins": WEBSITE, **values})


@pytest.fixture(autouse=True)
def no_real_keys(monkeypatch):
    for name in Settings.model_fields:
        monkeypatch.delenv(name.upper(), raising=False)


def client(**values) -> TestClient:
    return TestClient(create_app(make_settings(**values)), raise_server_exceptions=False)


def test_health():
    response = client().get("/api/v1/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "service": "KothaBolo API", "version": "1.0.0"}


def test_setup_lists_what_is_missing():
    items = client(supabase_url="https://example.supabase.co").get("/api/v1/setup").json()["items"]
    supabase, openai = items
    assert supabase["status"] == "keys_missing"
    assert supabase["missing"] == ["SUPABASE_PUBLISHABLE_KEY", "SUPABASE_SECRET_KEY"]
    assert openai["missing"] == ["OPENAI_API_KEY"]


def test_setup_never_returns_a_key():
    # Port 9 answers nobody, so this also shows what happens without a connection.
    response = client(
        supabase_url="http://127.0.0.1:9",
        supabase_publishable_key="sb_publishable_x",
        supabase_secret_key=FAKE_SECRET,
        openai_api_key="fake-openai",
        openai_base_url="http://127.0.0.1:9",
    ).get("/api/v1/setup")
    assert [item["status"] for item in response.json()["items"]] == ["problem", "problem"]
    assert FAKE_SECRET not in response.text
    assert "fake-openai" not in response.text


def test_without_keys_the_app_explains_itself():
    api = client()
    for path in ("config", "me", "progress"):
        reply = api.get(f"/api/v1/{path}")
        assert (reply.status_code, reply.json()["error"]["code"]) == (503, "not_set_up")


def test_production_hides_setup_and_docs():
    api = client(environment="production")
    for path in ("/api/v1/setup", "/docs", "/openapi.json"):
        assert api.get(path).status_code == 404
    assert api.get("/api/v1/health").status_code == 200


def test_missing_environment_means_production():
    assert Settings(_env_file=None).environment == "production"


def test_only_our_website_is_allowed_by_cors():
    api = client()
    allowed = api.get("/api/v1/health", headers={"Origin": WEBSITE})
    stranger = api.get("/api/v1/health", headers={"Origin": "https://evil.example"})
    assert allowed.headers["access-control-allow-origin"] == WEBSITE
    assert "access-control-allow-origin" not in stranger.headers


def test_errors_share_one_shape():
    app = create_app(make_settings())

    @app.get("/number/{value}")
    def number(value: int):
        if value == 0:
            raise RuntimeError("private detail")
        raise HTTPException(403, "No")

    api = TestClient(app, raise_server_exceptions=False)
    assert api.get("/nowhere").json()["error"]["code"] == "not_found"
    assert api.get("/number/1").json()["error"]["code"] == "not_allowed"

    invalid = api.get("/number/my-password")
    assert invalid.status_code == 422
    assert invalid.json()["error"]["fields"][0]["field"] == "path.value"

    crash = api.get("/number/0")
    assert crash.status_code == 500
    assert "private detail" not in crash.text


@pytest.mark.parametrize(
    "values",
    [
        {"supabase_publishable_key": FAKE_SECRET},
        {"supabase_secret_key": "sb_publishable_fake"},
    ],
)
def test_swapped_supabase_keys_are_refused_without_printing_them(values):
    with pytest.raises(ValidationError) as error:
        make_settings(**values)
    assert next(iter(values.values())) not in str(error.value)


def test_contract_file_is_up_to_date():
    saved = CONTRACT_FILE.read_text(encoding="utf-8")
    assert saved == current_contract(), 'Run "npm run sync" from the main folder.'


def test_very_large_requests_are_refused_before_they_are_read():
    response = client().post("/api/v1/conversations", content=b"x" * (8 * 1024 * 1024))
    assert response.status_code == 413
    assert response.json()["error"]["code"] == "too_large"


def test_large_requests_without_a_stated_size_are_cut_off():
    read = []

    async def reader(scope, receive, send):
        while (message := await receive())["type"] == "http.request":
            read.append(len(message["body"]))
        await JSONResponse({})(scope, receive, send)

    megabytes = (b"x" * (1024 * 1024) for _ in range(20))
    TestClient(LimitBodySize(reader)).post("/", content=megabytes)
    assert sum(read) <= MOST_BYTES
