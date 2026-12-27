"""Выборки: фильтрация, список и сводка для графика."""

from datetime import date, timedelta

from sqlalchemy import Select, func, select
from sqlalchemy.orm import Session

from .db import Operation
from .schemas import Filters, GroupBy, ListParams, SeriesPoint, Summary


def apply_filters(query: Select, f: Filters) -> Select:
    if f.type:
        query = query.where(Operation.type == f.type)
    if f.category:
        query = query.where(Operation.category == f.category)
    if f.date_from:
        query = query.where(Operation.date >= f.date_from)
    if f.date_to:
        query = query.where(Operation.date <= f.date_to)
    if f.q and f.q.strip():
        # instr вместо LIKE: символы % и _ в запросе остаются обычными символами.
        needle = f.q.strip().casefold()
        query = query.where(func.instr(func.casefold(Operation.description), needle) > 0)
    return query


def list_operations(session: Session, p: ListParams) -> tuple[list[Operation], int]:
    total = session.scalar(apply_filters(select(func.count(Operation.id)), p)) or 0
    column = Operation.date if p.sort == "date" else Operation.amount
    if p.order == "asc":
        ordering = (column.asc(), Operation.id.asc())
    else:
        ordering = (column.desc(), Operation.id.desc())
    query = (
        apply_filters(select(Operation), p)
        .order_by(*ordering)
        .offset((p.page - 1) * p.page_size)
        .limit(p.page_size)
    )
    return list(session.scalars(query)), total


def pick_group(start: date, end: date) -> GroupBy:
    days = (end - start).days + 1
    if days <= 31:
        return "day"
    if days <= 120:
        return "week"
    if days <= 1100:
        return "month"
    return "year"


def bucket_start(day: date, group: GroupBy) -> date:
    if group == "week":
        return day - timedelta(days=day.weekday())
    if group == "month":
        return day.replace(day=1)
    if group == "year":
        return day.replace(month=1, day=1)
    return day


def next_bucket(start: date, group: GroupBy) -> date:
    if group == "day":
        return start + timedelta(days=1)
    if group == "week":
        return start + timedelta(days=7)
    if group == "month":
        return (start + timedelta(days=32)).replace(day=1)
    return start.replace(year=start.year + 1)


def build_summary(session: Session, f: Filters) -> Summary:
    rows = session.execute(
        apply_filters(
            select(Operation.date, Operation.type, func.sum(Operation.amount), func.count()),
            f,
        ).group_by(Operation.date, Operation.type)
    ).all()

    empty = Summary(income=0, expense=0, count=0, group_by="month", series=[])
    if not rows:
        return empty

    # Границы графика — выбранный период, но не шире, чем есть данные в базе.
    first, last = session.execute(
        select(func.min(Operation.date), func.max(Operation.date))
    ).one()
    start = max(f.date_from, first) if f.date_from else first
    last = max(last, date.today())
    end = min(f.date_to, last) if f.date_to else last

    group = pick_group(start, end)
    buckets: dict[date, SeriesPoint] = {}
    cursor = bucket_start(start, group)
    while cursor <= end:
        # Интервалы без операций тоже нужны: на графике это честный ноль.
        buckets[cursor] = SeriesPoint(start=cursor, income=0, expense=0)
        cursor = next_bucket(cursor, group)

    totals = {"income": 0, "expense": 0}
    count = 0
    for day, kind, amount, number in rows:
        point = buckets[bucket_start(day, group)]
        setattr(point, kind, getattr(point, kind) + amount)
        totals[kind] += amount
        count += number

    return Summary(**totals, count=count, group_by=group, series=list(buckets.values()))
