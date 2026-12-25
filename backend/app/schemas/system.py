from typing import Literal

from pydantic import BaseModel, ConfigDict


class HealthResponse(BaseModel):
    model_config = ConfigDict(
        json_schema_extra={
            "example": {"status": "ok", "service": "KothaBolo API", "version": "0.1.0"}
        }
    )

    status: Literal["ok"]
    service: str
    version: str


class SetupItem(BaseModel):
    id: Literal["supabase", "openai"]
    name: str
    # True means the values are filled in. It does not mean the service accepted them.
    keys_added: bool
    missing: list[str]
    needed_in_phase: int


class SetupResponse(BaseModel):
    items: list[SetupItem]
