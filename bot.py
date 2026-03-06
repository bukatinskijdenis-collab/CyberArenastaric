"""
Telegram Bot для бронирования мест в компьютерном клубе IT.Москва
Бот работает с JSON-файлом для хранения данных (имитация базы данных)
Требует установки библиотеки python-telegram-bot версии 20+
pip install python-telegram-bot==20.7
"""

import json
import os
from datetime import datetime, timedelta, date
from typing import Dict, List, Optional, Tuple
from dataclasses import dataclass, asdict
from enum import Enum

from telegram import Update, InlineKeyboardButton, InlineKeyboardMarkup
from telegram.ext import (
    Application,
    CommandHandler,
    CallbackQueryHandler,
    ConversationHandler,
    MessageHandler,
    filters,
    ContextTypes,
)

# ---------- Конфигурация ----------
TOKEN = "8402341737:AAGIxSIgc3Q0_Wcj7M-jBfOeg3_yupbxjdc"  # Замените на токен вашего бота
DATA_FILE = "bookings.json"
WORK_START = 9  # 9:00
WORK_END = 18   # 18:00
TOTAL_SEATS = 15

# Состояния для ConversationHandler
(
    SELECTING_ACTION,
    SELECTING_SEAT,
    SELECTING_TYPE,
    SELECTING_START,
    SELECTING_DURATION,
    CONFIRM_BOOKING,
    SELECTING_BOOKING_TO_CANCEL,
    FINDING_WINDOW,
) = range(8)

# ---------- Модели данных ----------
class PlaceType(Enum):
    CYBER = "CyberPlace"
    DEV = "DevPlace"

@dataclass
class Booking:
    user_id: int
    seat: int  # 0-14
    type: str
    date: str  # YYYY-MM-DD
    start: str  # HH:00
    end: str    # HH:00

# ---------- Загрузка и сохранение данных ----------
def load_data() -> Dict[str, List]:
    """Загружает данные из JSON-файла. Возвращает словарь с ключом 'bookings'."""
    if not os.path.exists(DATA_FILE):
        return {"bookings": []}
    with open(DATA_FILE, "r", encoding="utf-8") as f:
        return json.load(f)

def save_data(data: Dict):
    with open(DATA_FILE, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

def add_booking(booking: Booking):
    data = load_data()
    bookings = data["bookings"]
    # Преобразуем в dict
    bookings.append(asdict(booking))
    save_data(data)

def remove_booking(user_id: int, seat: int, date_str: str, start: str):
    data = load_data()
    original_len = len(data["bookings"])
    data["bookings"] = [
        b for b in data["bookings"]
        if not (b["user_id"] == user_id and b["seat"] == seat and b["date"] == date_str and b["start"] == start)
    ]
    if len(data["bookings"]) != original_len:
        save_data(data)
        return True
    return False

def get_user_bookings(user_id: int) -> List[Booking]:
    data = load_data()
    bookings = []
    for b in data["bookings"]:
        if b["user_id"] == user_id:
            bookings.append(Booking(**b))
    return bookings

def is_seat_free(seat: int, date_str: str, start: str, end: str) -> bool:
    """Проверяет, свободно ли место в заданном интервале."""
    data = load_data()
    for b in data["bookings"]:
        if b["seat"] == seat and b["date"] == date_str:
            # Проверяем пересечение интервалов
            if not (end <= b["start"] or start >= b["end"]):
                return False
    return True

def get_bookings_for_date(date_str: str) -> Dict[int, List[Dict]]:
    """Возвращает все брони на указанную дату в виде {seat: [booking, ...]}"""
    data = load_data()
    result = {i: [] for i in range(TOTAL_SEATS)}
    for b in data["bookings"]:
        if b["date"] == date_str:
            result[b["seat"]].append(b)
    return result

def find_free_windows(date_str: str, duration: int, place_type: Optional[str] = None) -> List[Tuple[int, str]]:
    """
    Ищет свободные окна заданной длительности.
    Возвращает список кортежей (seat, start_hour)
    """
    bookings_by_seat = get_bookings_for_date(date_str)
    free_windows = []
    for seat in range(TOTAL_SEATS):
        # Определяем тип места (для фильтра)
        seat_zone = "CyberPlace" if seat < 8 else "DevPlace"
        if place_type and seat_zone != place_type:
            continue
        # Получаем все брони на этом месте, отсортированные по start
        seat_bookings = sorted(bookings_by_seat[seat], key=lambda x: x["start"])
        # Строим занятые интервалы
        occupied = [(WORK_START, WORK_END)]  # рабочий день
        # Преобразуем брони в интервалы
        for b in seat_bookings:
            start_h = int(b["start"].split(":")[0])
            end_h = int(b["end"].split(":")[0])
            occupied.append((start_h, end_h))
        # Объединяем интервалы (для простоты не объединяем, а проверяем каждый час)
        # Проверяем каждый час начала от WORK_START до WORK_END-duration
        for start_h in range(WORK_START, WORK_END - duration + 1):
            end_h = start_h + duration
            # Проверяем, что ни один занятый интервал не пересекается
            conflict = False
            for (occ_start, occ_end) in occupied:
                if not (end_h <= occ_start or start_h >= occ_end):
                    conflict = True
                    break
            if not conflict:
                free_windows.append((seat, start_h))
    return free_windows

# ---------- Вспомогательные функции ----------
def get_today_str() -> str:
    return date.today().isoformat()

def format_time(hour: int) -> str:
    return f"{hour:02d}:00"

def generate_availability_text(date_str: str) -> str:
    """Генерирует текст с занятостью на дату."""
    bookings = get_bookings_for_date(date_str)
    lines = [f"Занятость на {date_str}:\n"]
    for seat in range(TOTAL_SEATS):
        zone = "Cyber" if seat < 8 else "Dev"
        seat_bookings = bookings[seat]
        if not seat_bookings:
            lines.append(f"Место {seat+1} ({zone}): свободно весь день")
        else:
            intervals = ", ".join([f"{b['start']}-{b['end']}" for b in sorted(seat_bookings, key=lambda x: x['start'])])
            lines.append(f"Место {seat+1} ({zone}): занято: {intervals}")
    return "\n".join(lines)

# ---------- Обработчики команд ----------
async def start(update: Update, context: ContextTypes.DEFAULT_TYPE):
    await update.message.reply_text(
        "👋 Добро пожаловать в бот бронирования IT.Москва!\n\n"
        "Команды:\n"
        "/today - посмотреть занятость на сегодня\n"
        "/book - забронировать место\n"
        "/mybookings - мои брони (отмена)\n"
        "/find - найти свободное окно\n"
        "/help - помощь"
    )

async def help_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    await update.message.reply_text(
        "Как пользоваться ботом:\n"
        "1. /today - показывает все места и занятость на сегодня.\n"
        "2. /book - пошаговое бронирование места.\n"
        "3. /mybookings - список ваших броней, можно отменить.\n"
        "4. /find - поиск свободных окон (укажите длительность и опционально тип места).\n"
        "Доступные типы мест: CyberPlace, DevPlace"
    )

async def today(update: Update, context: ContextTypes.DEFAULT_TYPE):
    text = generate_availability_text(get_today_str())
    await update.message.reply_text(text)

async def mybookings(update: Update, context: ContextTypes.DEFAULT_TYPE):
    user_id = update.effective_user.id
    bookings = get_user_bookings(user_id)
    if not bookings:
        await update.message.reply_text("У вас нет активных броней.")
        return
    text = "Ваши брони:\n"
    keyboard = []
    for i, b in enumerate(bookings):
        text += f"{i+1}. Место {b.seat+1} ({b.type}) {b.date} {b.start}-{b.end}\n"
        # Кнопка для отмены
        keyboard.append([InlineKeyboardButton(f"Отменить {i+1}", callback_data=f"cancel_{i}")])
    reply_markup = InlineKeyboardMarkup(keyboard)
    await update.message.reply_text(text, reply_markup=reply_markup)

async def cancel_booking_callback(update: Update, context: ContextTypes.DEFAULT_TYPE):
    query = update.callback_query
    await query.answer()
    user_id = update.effective_user.id
    data = query.data
    if data.startswith("cancel_"):
        index = int(data.split("_")[1])
        bookings = get_user_bookings(user_id)
        if index < len(bookings):
            b = bookings[index]
            if remove_booking(user_id, b.seat, b.date, b.start):
                await query.edit_message_text(f"Бронь места {b.seat+1} на {b.date} {b.start}-{b.end} отменена.")
            else:
                await query.edit_message_text("Ошибка при отмене брони.")
        else:
            await query.edit_message_text("Бронь не найдена.")

# ---------- ConversationHandler для бронирования ----------
async def book_start(update: Update, context: ContextTypes.DEFAULT_TYPE):
    await update.message.reply_text(
        "Начинаем бронирование. Введите номер места (1-15) или /cancel для отмены."
    )
    return SELECTING_SEAT

async def select_seat(update: Update, context: ContextTypes.DEFAULT_TYPE):
    text = update.message.text
    try:
        seat = int(text) - 1
        if seat < 0 or seat >= TOTAL_SEATS:
            raise ValueError
    except:
        await update.message.reply_text("Пожалуйста, введите число от 1 до 15.")
        return SELECTING_SEAT
    context.user_data["seat"] = seat
    # Определяем тип места (можно выбрать позже)
    await update.message.reply_text(
        "Выберите тип места:",
        reply_markup=InlineKeyboardMarkup([
            [InlineKeyboardButton("CyberPlace (игровое)", callback_data="type_CyberPlace")],
            [InlineKeyboardButton("DevPlace (учебное)", callback_data="type_DevPlace")]
        ])
    )
    return SELECTING_TYPE

async def select_type(update: Update, context: ContextTypes.DEFAULT_TYPE):
    query = update.callback_query
    await query.answer()
    data = query.data
    if data.startswith("type_"):
        place_type = data.replace("type_", "")
        context.user_data["type"] = place_type
        await query.edit_message_text(
            "Введите дату в формате ГГГГ-ММ-ДД (например, 2026-03-07) или /today для сегодня."
        )
        return SELECTING_START
    else:
        # fallback
        return SELECTING_TYPE

async def select_date(update: Update, context: ContextTypes.DEFAULT_TYPE):
    text = update.message.text
    if text == "/today":
        date_str = get_today_str()
    else:
        try:
            date_str = text
            # простая проверка формата
            datetime.strptime(date_str, "%Y-%m-%d")
        except:
            await update.message.reply_text("Неверный формат даты. Попробуйте снова.")
            return SELECTING_START
    context.user_data["date"] = date_str
    # Покажем доступные часы (свободные для этого места)
    seat = context.user_data["seat"]
    place_type = context.user_data["type"]
    # Проверим, свободно ли место вообще (можно сразу подсказать варианты)
    # Построим список доступных часов начала (с 9 до 18-1)
    available_starts = []
    for start_h in range(WORK_START, WORK_END):
        # Проверка на свободность (минимальная длительность 1 час)
        if is_seat_free(seat, date_str, format_time(start_h), format_time(start_h+1)):
            available_starts.append(start_h)
    if not available_starts:
        await update.message.reply_text("К сожалению, на выбранную дату это место занято весь день. Попробуйте другую дату или место.")
        return ConversationHandler.END
    # Покажем inline-кнопки с часами
    keyboard = []
    for h in available_starts:
        keyboard.append([InlineKeyboardButton(f"{h}:00", callback_data=f"start_{h}")])
    await update.message.reply_text(
        f"Выберите время начала (доступные часы для места {seat+1}):",
        reply_markup=InlineKeyboardMarkup(keyboard)
    )
    return SELECTING_DURATION

async def select_start(update: Update, context: ContextTypes.DEFAULT_TYPE):
    query = update.callback_query
    await query.answer()
    data = query.data
    if data.startswith("start_"):
        start_h = int(data.split("_")[1])
        context.user_data["start"] = start_h
        # Предложим длительность
        keyboard = []
        max_duration = WORK_END - start_h
        for d in range(1, min(5, max_duration+1)):
            keyboard.append([InlineKeyboardButton(f"{d} час(ов)", callback_data=f"dur_{d}")])
        await query.edit_message_text(
            "Выберите длительность:",
            reply_markup=InlineKeyboardMarkup(keyboard)
        )
        return CONFIRM_BOOKING

async def confirm_booking(update: Update, context: ContextTypes.DEFAULT_TYPE):
    query = update.callback_query
    await query.answer()
    data = query.data
    if data.startswith("dur_"):
        duration = int(data.split("_")[1])
        context.user_data["duration"] = duration
        seat = context.user_data["seat"]
        place_type = context.user_data["type"]
        date_str = context.user_data["date"]
        start_h = context.user_data["start"]
        end_h = start_h + duration
        start_str = format_time(start_h)
        end_str = format_time(end_h)

        # Финальная проверка, свободно ли
        if not is_seat_free(seat, date_str, start_str, end_str):
            await query.edit_message_text("Извините, это время уже занято. Начните заново.")
            return ConversationHandler.END

        # Создаём бронь
        booking = Booking(
            user_id=update.effective_user.id,
            seat=seat,
            type=place_type,
            date=date_str,
            start=start_str,
            end=end_str
        )
        add_booking(booking)

        await query.edit_message_text(
            f"✅ Бронь подтверждена!\n"
            f"Место {seat+1} ({place_type})\n"
            f"Дата: {date_str}\n"
            f"Время: {start_str} - {end_str}"
        )
        return ConversationHandler.END

async def cancel(update: Update, context: ContextTypes.DEFAULT_TYPE):
    await update.message.reply_text("Бронирование отменено.")
    return ConversationHandler.END

# ---------- Поиск свободных окон ----------
async def find_start(update: Update, context: ContextTypes.DEFAULT_TYPE):
    await update.message.reply_text(
        "Введите дату для поиска (ГГГГ-ММ-ДД) или /today:"
    )
    return FINDING_WINDOW

async def find_date(update: Update, context: ContextTypes.DEFAULT_TYPE):
    text = update.message.text
    if text == "/today":
        date_str = get_today_str()
    else:
        try:
            date_str = text
            datetime.strptime(date_str, "%Y-%m-%d")
        except:
            await update.message.reply_text("Неверный формат. Попробуйте снова.")
            return FINDING_WINDOW
    context.user_data["find_date"] = date_str
    await update.message.reply_text(
        "Введите желаемую длительность в часах (1-4):"
    )
    return SELECTING_DURATION  # переиспользуем состояние, но нужно различать

async def find_duration(update: Update, context: ContextTypes.DEFAULT_TYPE):
    try:
        duration = int(update.message.text)
        if duration < 1 or duration > 4:
            raise ValueError
    except:
        await update.message.reply_text("Введите число от 1 до 4.")
        return SELECTING_DURATION
    context.user_data["find_duration"] = duration
    # Спросим тип места
    keyboard = [
        [InlineKeyboardButton("Любой", callback_data="findtype_any")],
        [InlineKeyboardButton("CyberPlace", callback_data="findtype_CyberPlace")],
        [InlineKeyboardButton("DevPlace", callback_data="findtype_DevPlace")],
    ]
    await update.message.reply_text(
        "Выберите тип места (или любой):",
        reply_markup=InlineKeyboardMarkup(keyboard)
    )
    return SELECTING_TYPE  # переиспользуем

async def find_type(update: Update, context: ContextTypes.DEFAULT_TYPE):
    query = update.callback_query
    await query.answer()
    data = query.data
    if data.startswith("findtype_"):
        type_filter = data.replace("findtype_", "")
        if type_filter == "any":
            place_type = None
        else:
            place_type = type_filter
        date_str = context.user_data["find_date"]
        duration = context.user_data["find_duration"]
        windows = find_free_windows(date_str, duration, place_type)
        if not windows:
            await query.edit_message_text("Нет свободных окон по вашему запросу.")
        else:
            lines = [f"Свободные окна на {date_str} длительностью {duration} час(ов):"]
            for seat, start_h in windows[:10]:  # ограничим вывод
                lines.append(f"Место {seat+1} ({'Cyber' if seat<8 else 'Dev'}): начало в {start_h}:00")
            await query.edit_message_text("\n".join(lines))
        return ConversationHandler.END
    else:
        return SELECTING_TYPE

# ---------- Основная функция ----------
def main():
    app = Application.builder().token(TOKEN).build()

    # Обработчики команд без состояний
    app.add_handler(CommandHandler("start", start))
    app.add_handler(CommandHandler("help", help_command))
    app.add_handler(CommandHandler("today", today))
    app.add_handler(CommandHandler("mybookings", mybookings))
    app.add_handler(CallbackQueryHandler(cancel_booking_callback, pattern="^cancel_"))

    # ConversationHandler для бронирования
    book_conv = ConversationHandler(
        entry_points=[CommandHandler("book", book_start)],
        states={
            SELECTING_SEAT: [MessageHandler(filters.TEXT & ~filters.COMMAND, select_seat)],
            SELECTING_TYPE: [CallbackQueryHandler(select_type, pattern="^type_")],
            SELECTING_START: [MessageHandler(filters.TEXT & ~filters.COMMAND, select_date)],
            SELECTING_DURATION: [CallbackQueryHandler(select_start, pattern="^start_")],
            CONFIRM_BOOKING: [CallbackQueryHandler(confirm_booking, pattern="^dur_")],
        },
        fallbacks=[CommandHandler("cancel", cancel)],
    )
    app.add_handler(book_conv)

    # ConversationHandler для поиска
    find_conv = ConversationHandler(
        entry_points=[CommandHandler("find", find_start)],
        states={
            FINDING_WINDOW: [MessageHandler(filters.TEXT & ~filters.COMMAND, find_date)],
            SELECTING_DURATION: [MessageHandler(filters.TEXT & ~filters.COMMAND, find_duration)],
            SELECTING_TYPE: [CallbackQueryHandler(find_type, pattern="^findtype_")],
        },
        fallbacks=[CommandHandler("cancel", cancel)],
    )
    app.add_handler(find_conv)

    print("Бот запущен...")
    app.run_polling()

if __name__ == "__main__":
    main()