"""Refuses very large requests before they are read, so that nobody can fill the server's memory."""

from starlette.types import ASGIApp, Message, Receive, Scope, Send

from app.core.errors import error_response

# The largest real request is a recording of up to 6 MB (see app/api/uploads.py).
MOST_BYTES = 7 * 1024 * 1024


class LimitBodySize:
    def __init__(self, app: ASGIApp):
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        length = dict(scope["headers"]).get(b"content-length", b"0")
        if not length.isdigit() or int(length) > MOST_BYTES:
            response = error_response(413, "too_large", "This is too large to send.")
            return await response(scope, receive, send)

        received = 0

        async def counted() -> Message:
            nonlocal received
            message = await receive()
            received += len(message.get("body", b""))
            if received > MOST_BYTES:  # A sender without a content-length header.
                return {"type": "http.disconnect"}
            return message

        await self.app(scope, counted, send)
