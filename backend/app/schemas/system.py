from typing import Literal

from pydantic import BaseModel, ConfigDict


class HealthResponse(BaseModel):
    model_config = ConfigDict(
        json_schema_extra={
            "example": {"status": "ok", "service": "KothaBolo API", "version": "1.0.0"}
        }
    )

    status: Literal["ok"]
    service: str
    version: str


class SetupItem(BaseModel):
    id: Literal["supabase", "openai"]
    name: str
    status: Literal["working", "keys_missing", "tables_missing", "problem"]
    missing: list[str]
    message: str


class SetupResponse(BaseModel):
    items: list[SetupItem]
