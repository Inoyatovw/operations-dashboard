"""REST API дашборда. Документация после запуска: http://127.0.0.1:8000/docs"""

import os
from collections.abc import Iterator
from pathlib import Path
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException, Query, Response
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session

from . import service
from .db import Operation, make_engine
from .schemas import (
    CATEGORIES,
    Filters,
    ListParams,
    OperationIn,
    OperationOut,
    OperationPage,
    OperationType,
    Summary,
)
from .seed import seed

ROOT = Path(__file__).resolve().parents[2]
DEFAULT_DB = f"sqlite:///{ROOT / 'backend' / 'operations.db'}"
FRONTEND_DIST = ROOT / "frontend" / "dist"


def create_app(db_url: str, with_demo_data: bool = True) -> FastAPI:
    app = FastAPI(title="История операций")
    engine = make_engine(db_url)

    if with_demo_data:
        with Session(engine) as session:
            seed(session)

    def get_session() -> Iterator[Session]:
        with Session(engine) as session:
            yield session

    Db = Annotated[Session, Depends(get_session)]

    def find(session: Session, operation_id: int) -> Operation:
        operation = session.get(Operation, operation_id)
        if operation is None:
            raise HTTPException(404, "Операция не найдена")
        return operation

    @app.get("/api/categories")
    def get_categories() -> dict[OperationType, list[str]]:
        return CATEGORIES

    @app.get("/api/operations")
    def get_operations(params: Annotated[ListParams, Query()], session: Db) -> OperationPage:
        items, total = service.list_operations(session, params)
        return OperationPage(
            items=[OperationOut.model_validate(item) for item in items],
            total=total,
            page=params.page,
            page_size=params.page_size,
        )

    @app.get("/api/summary")
    def get_summary(filters: Annotated[Filters, Query()], session: Db) -> Summary:
        return service.build_summary(session, filters)

    @app.post("/api/operations", status_code=201)
    def create_operation(data: OperationIn, session: Db) -> OperationOut:
        operation = Operation(**data.model_dump())
        session.add(operation)
        session.commit()
        return OperationOut.model_validate(operation)

    @app.put("/api/operations/{operation_id}")
    def update_operation(operation_id: int, data: OperationIn, session: Db) -> OperationOut:
        operation = find(session, operation_id)
        for field, value in data.model_dump().items():
            setattr(operation, field, value)
        session.commit()
        return OperationOut.model_validate(operation)

    @app.delete("/api/operations/{operation_id}", status_code=204)
    def delete_operation(operation_id: int, session: Db) -> Response:
        session.delete(find(session, operation_id))
        session.commit()
        return Response(status_code=204)

    # После `npm run build` весь проект работает одним процессом на порту 8000.
    if FRONTEND_DIST.is_dir():
        app.mount("/", StaticFiles(directory=FRONTEND_DIST, html=True), name="frontend")

    return app


def app() -> FastAPI:
    """Фабрика для uvicorn: `uvicorn app.main:app --factory`."""
    return create_app(
        os.getenv("DATABASE_URL", DEFAULT_DB),
        with_demo_data=os.getenv("DEMO_DATA", "1") != "0",
    )
