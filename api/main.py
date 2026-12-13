"""FastAPI application: three endpoints, nothing else (spec §7).

Same-origin deployment is intentional: in production this process also serves
``web/dist``, so the browser never sees a second origin and CORS stays a
local-development-only concern (ADR 0001).
"""

from __future__ import annotations

import logging
import time
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse, RedirectResponse, Response
from fastapi.routing import APIRoute
from fastapi.staticfiles import StaticFiles
from starlette.exceptions import HTTPException as StarletteHTTPException

from api.bundle import Bundle, load_bundle
from api.config import settings
from api.errors import ApiError
from api.schemas import (
    SCHEMA_VERSION,
    BaselinesMeta,
    BaselinesResponse,
    ErrorDetail,
    ErrorResponse,
    FeatureOut,
    HealthResponse,
    SimulateRequest,
    SimulateResponse,
)
from api.simulation import coerce_features, simulate, validate_wine_type
from api.vocabulary import WINE_TYPES, display_order

logger = logging.getLogger("enolyze")

_MAX_LOGGED_FEATURES = 11


def _error(status: int, code: str, message: str, field: str | None = None) -> JSONResponse:
    body = ErrorResponse(error=ErrorDetail(code=code, message=message, field=field))
    return JSONResponse(status_code=status, content=body.model_dump())


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    bundle = load_bundle(settings)
    app.state.bundle = bundle
    logger.info(
        "scorer ready variant=%s mock=%s engine=%s",
        bundle.scorer.variant,
        settings.mock_mode,
        type(bundle.scorer).__name__,
    )
    yield


def create_app() -> FastAPI:
    app = FastAPI(
        title="Enolyze",
        version="0.1.0",
        description="Wine chemistry what-if score simulator. Contract: docs/project-spec.md",
        lifespan=lifespan,
    )

    if settings.allowed_origins:
        app.add_middleware(
            CORSMiddleware,
            allow_origins=list(settings.allowed_origins),
            allow_methods=["GET", "POST"],
            allow_headers=["*"],
        )

    @app.exception_handler(ApiError)
    async def _api_error(_: Request, exc: ApiError) -> JSONResponse:
        return _error(exc.status, exc.code, exc.message, exc.field)

    @app.exception_handler(RequestValidationError)
    async def _schema_error(_: Request, exc: RequestValidationError) -> JSONResponse:
        first = exc.errors()[0] if exc.errors() else {}
        # Unparseable JSON is a malformed body, not a schema failure (spec 5.6).
        if first.get("type") == "json_invalid":
            return _error(400, "BAD_REQUEST", "Malformed JSON body.")
        loc = [str(part) for part in first.get("loc", ()) if part != "body"]
        return _error(
            422, "SCHEMA", "Request body failed schema validation.", ".".join(loc) or None
        )

    @app.exception_handler(StarletteHTTPException)
    async def _http_error(_: Request, exc: StarletteHTTPException) -> JSONResponse:
        message = "Not found." if exc.status_code == 404 else str(exc.detail)
        return _error(exc.status_code, "BAD_REQUEST", message)

    @app.exception_handler(Exception)
    async def _unexpected(request: Request, _exc: Exception) -> JSONResponse:
        logger.exception("unhandled error on %s %s", request.method, request.url.path)
        return _error(500, "INTERNAL", "Unexpected server error.")

    @app.get("/api/health", response_model=HealthResponse, tags=["contract"])
    def health(request: Request) -> HealthResponse:
        scorer = _bundle(request).scorer
        return HealthResponse(
            status="ok",
            model_version=scorer.model_version,
            variant=scorer.variant,
            mock=settings.mock_mode,
        )

    @app.get("/api/baselines", response_model=BaselinesResponse, tags=["contract"])
    def baselines(request: Request) -> BaselinesResponse:
        bundle = _bundle(request)
        features = [
            FeatureOut(
                key=spec.key,
                label=spec.label,
                unit=spec.unit,
                group=spec.group,
                step=spec.step,
                decimals=spec.decimals,
                modeled=spec.key in bundle.scorer.modeled_features,
                ranges={wine: bundle.ranges[wine][spec.key] for wine in WINE_TYPES},
            )
            for spec in display_order()
        ]
        scorer = bundle.scorer
        meta = BaselinesMeta(
            variant=scorer.variant,
            model_version=scorer.model_version,
            metrics=scorer.metrics,
            dataset=scorer.dataset,
            uncertainty=scorer.uncertainty,
            modeled_features=list(scorer.modeled_features),
            readonly_features=list(scorer.readonly_features),
        )
        return BaselinesResponse(
            schema_version=SCHEMA_VERSION,
            wine_types=list(WINE_TYPES),
            features=features,
            baselines=bundle.templates,
            meta=meta,
        )

    @app.post("/api/simulate", response_model=SimulateResponse, tags=["contract"])
    def simulate_route(payload: SimulateRequest, request: Request) -> SimulateResponse:
        bundle = _bundle(request)
        wine_type = validate_wine_type(payload.wine_type)
        baseline = coerce_features(payload.baseline)
        features = coerce_features(payload.features)

        started = time.perf_counter()
        result = simulate(
            scorer=bundle.scorer,
            wine_type=wine_type,
            baseline=baseline,
            features=features,
            ranges=bundle.ranges[wine_type],
        )
        elapsed_ms = (time.perf_counter() - started) * 1000

        # Spec §7: log shape, never payloads or anything user-identifying.
        logger.info(
            "simulate variant=%s wine_type=%s n_changed=%d warnings=%s latency_ms=%.1f",
            result.variant,
            wine_type,
            min(len(result.contributions), _MAX_LOGGED_FEATURES),
            [warning.code for warning in result.warnings],
            elapsed_ms,
        )
        return result

    # Keep /api/* away from the SPA mount: a mount at "/" matches every GET,
    # so a wrong-method GET /api/simulate would become a static 404, not 405.
    api_methods = {
        route.path: set(route.methods or ())
        for route in app.routes
        if isinstance(route, APIRoute) and route.path.startswith("/api/")
    }

    @app.api_route(
        "/api/{path:path}",
        methods=["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        include_in_schema=False,
    )
    def api_fallback(path: str, request: Request) -> Response:
        key = "/api/" + path.rstrip("/")
        allowed = api_methods.get(key)
        if allowed is None:
            return _error(404, "BAD_REQUEST", "Not found.")
        if request.method in allowed:
            # Only a trailing slash can reach here; keep Starlette's redirect.
            return RedirectResponse(url=key, status_code=307)
        return _error(405, "BAD_REQUEST", "Method not allowed.")

    _mount_frontend(app)
    return app


def _bundle(request: Request) -> Bundle:
    return request.app.state.bundle


def _mount_frontend(app: FastAPI) -> None:
    """Serve the built SPA at ``/`` when it exists; explain itself otherwise."""
    dist = settings.web_dist_dir
    if dist.is_dir() and (dist / "index.html").exists():
        index = dist / "index.html"

        # The simulator is its own page, so a shared /simulator link must reach
        # the SPA shell. StaticFiles only resolves real files, and a catch-all
        # would turn genuine 404s into the app.
        @app.get("/simulator", include_in_schema=False)
        def simulator_page() -> FileResponse:
            return FileResponse(index)

        app.mount("/", StaticFiles(directory=dist, html=True), name="web")
        return

    @app.get("/", include_in_schema=False)
    def root() -> dict[str, str]:
        return {
            "status": "ok",
            "api": "/api/health",
            "docs": "/docs",
            "web": "not built - run `pnpm build` in web/",
        }


logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")

app = create_app()
