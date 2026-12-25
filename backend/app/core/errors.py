"""Every error leaves the API in one shape: {"error": {"code", "message", "fields"}}."""

import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from app.schemas.errors import ErrorBody, ErrorResponse, FieldError

logger = logging.getLogger("kothabolo")

CODES = {
    401: "not_logged_in",
    403: "not_allowed",
    404: "not_found",
    405: "method_not_allowed",
    429: "too_many_requests",
}


class AppError(Exception):
    """An expected problem. The message is shown to the student, so keep it simple."""

    def __init__(self, status: int, code: str, message: str):
        super().__init__(message)
        self.status = status
        self.code = code
        self.message = message


def not_found(what: str) -> AppError:
    return AppError(404, "not_found", f"This {what} does not exist.")


def error_response(
    status: int,
    code: str,
    message: str,
    fields: list[FieldError] | None = None,
    headers: dict[str, str] | None = None,
) -> JSONResponse:
    body = ErrorResponse(error=ErrorBody(code=code, message=message, fields=fields or []))
    return JSONResponse(body.model_dump(), status_code=status, headers=headers)


async def handle_app_error(_: Request, exc: AppError) -> JSONResponse:
    return error_response(exc.status, exc.code, exc.message)


async def handle_http_error(_: Request, exc: HTTPException) -> JSONResponse:
    code = CODES.get(exc.status_code, "request_failed")
    return error_response(exc.status_code, code, str(exc.detail), headers=exc.headers)


async def handle_validation_error(_: Request, exc: RequestValidationError) -> JSONResponse:
    # The rejected value is left out on purpose: it could be a password.
    fields = [
        FieldError(field=".".join(str(part) for part in error["loc"]), message=error["msg"])
        for error in exc.errors()
    ]
    return error_response(
        422, "invalid_request", "Some of the information sent is not valid.", fields
    )


class CatchUnexpectedErrors:
    """Answers errors that nobody planned for.

    FastAPI's own handler for these works outside the CORS rules, so a browser would hide its
    answer and the website could only say that KothaBolo cannot be reached. Add this before the
    CORS middleware.
    """

    def __init__(self, app: ASGIApp):
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        started = False

        async def watched(message: Message) -> None:
            nonlocal started
            started = True
            await send(message)

        try:
            await self.app(scope, receive, watched)
        except Exception as error:
            if started:
                raise
            logger.error(
                "Unexpected error on %s %s", scope["method"], scope["path"], exc_info=error
            )
            message = "Something went wrong on our side. Please try again."
            await error_response(500, "server_error", message)(scope, receive, send)


def add_error_handlers(app: FastAPI) -> None:
    app.add_exception_handler(AppError, handle_app_error)
    app.add_exception_handler(HTTPException, handle_http_error)
    app.add_exception_handler(RequestValidationError, handle_validation_error)
