from typing import Any

from fastapi import HTTPException, Request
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
