"""Вымышленные демо-данные за последний год. Создаются только в пустой базе."""

import random
from datetime import date, timedelta

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .db import Operation

# категория: (описания, мин. и макс. сумма в рублях, вероятность в день)
DAILY = {
    "Продукты": (["Супермаркет", "Рынок", "Доставка продуктов"], 400, 4500, 0.45),
    "Транспорт": (["Метро", "Такси", "Заправка"], 60, 2600, 0.35),
    "Кафе": (["Кофейня", "Обед", "Ужин с друзьями"], 250, 3200, 0.28),
    "Здоровье": (["Аптека", "Стоматолог", "Анализы"], 300, 7000, 0.05),
    "Развлечения": (["Кино", "Концерт", "Книги"], 400, 5000, 0.08),
    "Одежда": (["Обувь", "Куртка", "Футболки"], 1500, 12000, 0.03),
    "Прочие расходы": (["Подарок", "Хозтовары", "Ремонт техники"], 300, 6000, 0.05),
}


def seed(session: Session, today: date | None = None) -> None:
    if session.scalar(select(func.count(Operation.id))):
        return

    rnd = random.Random(42)
    today = today or date.today()

    def add(day: date, kind: str, category: str, rubles: int, description: str) -> None:
        session.add(
            Operation(
                date=day,
                type=kind,
                category=category,
                amount=rubles * 100,
                description=description,
            )
        )

    for offset in range(364, -1, -1):
        day = today - timedelta(days=offset)
        if day.day == 3:
            add(day, "expense", "Жильё", 38000, "Аренда квартиры")
        if day.day == 5:
            add(day, "income", "Зарплата", 82000, "Зарплата")
        if day.day == 12:
            add(day, "expense", "Жильё", rnd.randint(4200, 7800), "Коммунальные услуги")
        if day.day == 20:
            add(day, "income", "Зарплата", 55000, "Аванс")
        if day.day == 28:
            add(day, "income", "Проценты", rnd.randint(900, 2400), "Проценты по вкладу")
        if rnd.random() < 0.03:
            add(day, "income", "Подработка", rnd.randint(8, 40) * 1000, "Проект на заказ")
        for category, (names, low, high, chance) in DAILY.items():
            if rnd.random() < chance:
                add(day, "expense", category, rnd.randint(low, high), rnd.choice(names))
    session.commit()
