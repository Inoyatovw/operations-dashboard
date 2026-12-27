from datetime import date

import pytest
from fastapi.testclient import TestClient

from app.main import create_app

SALARY = {
    "type": "income",
    "amount": 8_000_050,
    "category": "Зарплата",
    "date": "2025-03-05",
    "description": "Зарплата за февраль",
}
FOOD = {
    "type": "expense",
    "amount": 120_000,
    "category": "Продукты",
    "date": "2025-03-10",
    "description": "Супермаркет, скидка 10%",
}
CAFE = {
    "type": "expense",
    "amount": 45_000,
    "category": "Кафе",
    "date": "2025-04-02",
    "description": "Обед",
}


@pytest.fixture
def client(tmp_path):
    return TestClient(create_app(f"sqlite:///{tmp_path / 'test.db'}", with_demo_data=False))


@pytest.fixture
def filled(client):
    for operation in (SALARY, FOOD, CAFE):
        assert client.post("/api/operations", json=operation).status_code == 201
    return client


def names(client, **params):
    response = client.get("/api/operations", params=params)
    assert response.status_code == 200
    return [item["description"] for item in response.json()["items"]]


def test_create_update_delete(client):
    created = client.post("/api/operations", json=FOOD).json()
    url = f"/api/operations/{created['id']}"
    assert created["amount"] == 120_000

    updated = client.put(url, json={**FOOD, "amount": 99}).json()
    assert updated == {**created, "amount": 99}

    assert client.delete(url).status_code == 204
    assert client.delete(url).status_code == 404
    assert client.get("/api/operations").json()["total"] == 0


@pytest.mark.parametrize(
    "patch",
    [
        {"amount": 0},
        {"amount": -5},
        {"amount": 10.5},
        {"category": "Зарплата"},
        {"type": "transfer"},
        {"date": "1999-12-31"},
        {"description": "x" * 201},
    ],
)
def test_rejects_invalid_operation(client, patch):
    assert client.post("/api/operations", json={**FOOD, **patch}).status_code == 422


def test_filters(filled):
    assert names(filled, type="income") == [SALARY["description"]]
    assert names(filled, category="Кафе") == ["Обед"]
    assert names(filled, date_from="2025-03-10", date_to="2025-04-01") == [FOOD["description"]]
    assert filled.get(
        "/api/operations", params={"date_from": "2025-05-01", "date_to": "2025-04-01"}
    ).status_code == 422


def test_search_is_case_insensitive_and_literal(filled):
    assert names(filled, q="СУПЕРМАРКЕТ") == [FOOD["description"]]
    assert names(filled, q="%") == [FOOD["description"]]
    assert names(filled, q="_") == []


def test_sort_and_pagination(filled):
    assert names(filled, sort="amount", order="asc") == [
        "Обед",
        FOOD["description"],
        SALARY["description"],
    ]
    second = filled.get("/api/operations", params={"page": 2, "page_size": 2}).json()
    assert second["total"] == 3
    assert [item["description"] for item in second["items"]] == [SALARY["description"]]


def test_summary_totals_and_empty_buckets(filled):
    body = filled.get(
        "/api/summary", params={"date_from": "2025-03-01", "date_to": "2025-04-02"}
    ).json()
    assert (body["income"], body["expense"], body["count"]) == (8_000_050, 165_000, 3)
    assert body["group_by"] == "day"  # данные начинаются 5 марта: 29 дней
    assert len(body["series"]) == 29
    assert body["series"][1] == {"start": "2025-03-06", "income": 0, "expense": 0}
    assert sum(point["expense"] for point in body["series"]) == 165_000


@pytest.mark.parametrize(
    "last_day, group", [("2025-06-01", "week"), ("2026-01-01", "month"), ("2030-01-01", "year")]
)
def test_summary_grouping(filled, last_day, group):
    filled.post("/api/operations", json={**CAFE, "date": last_day})
    body = filled.get("/api/summary", params={"date_to": last_day}).json()
    assert body["group_by"] == group
    assert sum(point["expense"] for point in body["series"]) == 210_000


def test_summary_without_matches(filled):
    assert filled.get("/api/summary", params={"q": "нет такого"}).json()["series"] == []


def test_demo_data(tmp_path):
    url = f"sqlite:///{tmp_path / 'demo.db'}"
    first = TestClient(create_app(url)).get("/api/operations").json()
    second = TestClient(create_app(url)).get("/api/operations").json()
    assert first["total"] > 300
    assert second["total"] == first["total"]  # повторный запуск не дублирует данные
    assert first["items"][0]["date"] <= date.today().isoformat()
