"""Contract errors (spec §5.6).

Every failure the client can cause has a stable ``code``; nothing else may reach
the wire. The generic exception handler in :mod:`api.main` maps anything
unexpected to ``INTERNAL`` so a stack trace never leaves the process.
"""

from __future__ import annotations

from api.schemas import ErrorDetail, ErrorResponse


class ApiError(Exception):
    """A client-visible contract error."""

    def __init__(
        self,
        code: str,
        message: str,
        *,
        status: int = 400,
        field: str | None = None,
    ) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.status = status
        self.field = field

    def to_response(self) -> ErrorResponse:
        return ErrorResponse(
            error=ErrorDetail(code=self.code, message=self.message, field=self.field)
        )


def bad_request(message: str, *, field: str | None = None) -> ApiError:
    return ApiError("BAD_REQUEST", message, field=field)


def unknown_wine_type(value: str) -> ApiError:
    return ApiError(
        "UNKNOWN_WINE_TYPE",
        f"Unknown wine_type: {value!r}. Expected 'red' or 'white'.",
        field="wine_type",
    )


def missing_feature(key: str) -> ApiError:
    return ApiError("MISSING_FEATURE", f"Missing feature: {key}", field=key)


def unknown_feature(key: str) -> ApiError:
    return ApiError("UNKNOWN_FEATURE", f"Unknown feature: {key}", field=key)


def non_finite(key: str) -> ApiError:
    return ApiError("NON_FINITE", f"Feature {key!r} must be a finite number.", field=key)
