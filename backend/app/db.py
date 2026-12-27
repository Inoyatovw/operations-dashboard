"""Подключение к базе и модель операции."""

from datetime import date

from sqlalchemy import BigInteger, Date, Engine, String, create_engine, event
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


class Operation(Base):
    __tablename__ = "operations"

    id: Mapped[int] = mapped_column(primary_key=True)
    type: Mapped[str] = mapped_column(String(10), index=True)
    # Деньги хранятся целым числом копеек, чтобы не терять точность на float.
    amount: Mapped[int] = mapped_column(BigInteger)
    category: Mapped[str] = mapped_column(String(50), index=True)
    date: Mapped[date] = mapped_column(Date, index=True)
    description: Mapped[str] = mapped_column(String(200), default="")


def make_engine(url: str) -> Engine:
    engine = create_engine(url, connect_args={"check_same_thread": False})

    @event.listens_for(engine, "connect")
    def register_functions(connection, _record):
        # Встроенный lower() в SQLite понимает только латиницу,
        # поэтому для поиска по-русски нужна своя функция.
        connection.create_function(
            "casefold", 1, lambda s: s.casefold() if s else "", deterministic=True
        )

    Base.metadata.create_all(engine)
    return engine
