from typing import Any

from fastapi import HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel


class ApiErrorPayload(BaseModel):
    statusCode: int
    code: str
    message: str
    details: dict[str, Any] | None = None


class ApiException(HTTPException):
    def __init__(
        self,
        status_code: int,
        code: str,
        message: str,
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(status_code=status_code, detail=message)
        self.code = code
        self.message = message
        self.details = details


async def api_exception_handler(_request: Request, exc: ApiException) -> JSONResponse:
    payload = ApiErrorPayload(
        statusCode=exc.status_code,
        code=exc.code,
        message=exc.message,
        details=exc.details,
    )
    return JSONResponse(status_code=exc.status_code, content=payload.model_dump())


async def validation_exception_handler(
    _request: Request, exc: RequestValidationError
) -> JSONResponse:
    # Strip raw `input` and `ctx` so sensitive fields (passwords, tokens) are never echoed back.
    sanitized_fields = [
        {
            "field": ".".join(str(part) for part in err.get("loc", []) if part != "body"),
            "message": err.get("msg", "Invalid value"),
        }
        for err in exc.errors()
    ]
    payload = ApiErrorPayload(
        statusCode=422,
        code="VALIDATION_ERROR",
        message="Request validation failed.",
        details={"fields": sanitized_fields},
    )
    return JSONResponse(status_code=422, content=payload.model_dump())


async def unhandled_exception_handler(_request: Request, _exc: Exception) -> JSONResponse:
    # Never leak stack traces, SQL errors, or internal file paths to callers.
    payload = ApiErrorPayload(
        statusCode=500,
        code="INTERNAL_ERROR",
        message="An unexpected internal server error occurred.",
    )
    return JSONResponse(status_code=500, content=payload.model_dump())
