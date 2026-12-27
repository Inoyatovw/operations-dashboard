"""Схемы запросов и ответов API."""

import datetime as dt
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

OperationType = Literal["income", "expense"]

# Названия не пересекаются между типами: по категории всегда понятен тип.
CATEGORIES: dict[OperationType, list[str]] = {
    "income": ["Зарплата", "Подработка", "Проценты", "Прочие доходы"],
    "expense": [
        "Продукты",
        "Жильё",
        "Транспорт",
        "Кафе",
        "Здоровье",
        "Развлечения",
        "Одежда",
        "Прочие расходы",
    ],
}


class OperationIn(BaseModel):
    type: OperationType
    amount: int = Field(gt=0, le=1_000_000_000_000, description="Сумма в копейках")
    category: str
    date: dt.date = Field(ge=dt.date(2000, 1, 1), le=dt.date(2100, 1, 1))
    description: str = Field(default="", max_length=200)

    @field_validator("description")
    @classmethod
    def strip_description(cls, value: str) -> str:
        return value.strip()

    @model_validator(mode="after")
    def category_matches_type(self):
        if self.category not in CATEGORIES[self.type]:
            raise ValueError("Категория не подходит к типу операции")
        return self


class OperationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    type: OperationType
    amount: int
    category: str
    date: dt.date
    description: str


class Filters(BaseModel):
    type: OperationType | None = None
    category: str | None = None
    date_from: dt.date | None = None
    date_to: dt.date | None = None
    q: str | None = Field(default=None, max_length=200)

    @model_validator(mode="after")
    def dates_in_order(self):
        if self.date_from and self.date_to and self.date_from > self.date_to:
            raise ValueError("Начало периода позже конца")
        return self


class ListParams(Filters):
    sort: Literal["date", "amount"] = "date"
    order: Literal["asc", "desc"] = "desc"
    page: int = Field(default=1, ge=1, le=1_000_000)
    page_size: int = Field(default=10, ge=1, le=100)


class OperationPage(BaseModel):
    items: list[OperationOut]
    total: int
    page: int
    page_size: int


GroupBy = Literal["day", "week", "month", "year"]


class SeriesPoint(BaseModel):
    start: dt.date = Field(description="Первый день интервала")
    income: int
    expense: int


class Summary(BaseModel):
    income: int
    expense: int
    count: int
    group_by: GroupBy
    series: list[SeriesPoint]
