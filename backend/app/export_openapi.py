"""Writes contracts/openapi.json. Run it with "npm run api:types" from the main folder."""

import json

from app.core.config import BACKEND_DIR, Settings
from app.main import create_app

CONTRACT_FILE = BACKEND_DIR.parent / "contracts" / "openapi.json"


def current_contract() -> str:
    app = create_app(Settings(_env_file=None, environment="test"))
    return json.dumps(app.openapi(), indent=2) + "\n"


if __name__ == "__main__":
    CONTRACT_FILE.write_text(current_contract(), encoding="utf-8", newline="\n")
