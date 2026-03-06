
        (function() {
            // Константы
            const TOTAL_SEATS = 15;
            const STORAGE_KEY = 'itmsk_bookings_v3';      // формат: { [date]: [ [ {userId, type, start, end}, ... ] ] }
            const USER_ID_KEY = 'itmsk_current_user';
            const WORK_START = 9;  // 9:00
            const WORK_END = 18;    // 18:00

            // ---------- Утилиты ----------
            function generateUserId() {
                return 'user_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
            }

            function getCurrentUserId() {
                let userId = sessionStorage.getItem(USER_ID_KEY);
                if (!userId) {
                    userId = generateUserId();
                    sessionStorage.setItem(USER_ID_KEY, userId);
                }
                return userId;
            }

            // Загрузить все брони из localStorage
            function loadAllBookings() {
                const stored = localStorage.getItem(STORAGE_KEY);
                if (stored) {
                    try {
                        return JSON.parse(stored) || {};
                    } catch (e) {}
                }
                return {};
            }

            // Сохранить все брони
            function saveAllBookings(bookings) {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
            }

            // Получить брони для конкретной даты (массив из TOTAL_SEATS, каждый элемент - массив броней)
            function getBookingsForDate(date) {
                const all = loadAllBookings();
                if (!all[date]) {
                    // Инициализируем пустым массивом массивов
                    all[date] = new Array(TOTAL_SEATS).fill().map(() => []);
                }
                return all[date];
            }

            // Сохранить брони для конкретной даты
            function saveBookingsForDate(date, seatsBookings) {
                const all = loadAllBookings();
                all[date] = seatsBookings;
                saveAllBookings(all);
            }

            // Проверить, есть ли у пользователя бронь на эту дату
            function getUserBookingOnDate(date, userId) {
                const seats = getBookingsForDate(date);
                for (let seatIdx = 0; seatIdx < seats.length; seatIdx++) {
                    const bookings = seats[seatIdx];
                    const found = bookings.find(b => b.userId === userId);
                    if (found) return { seatIdx, booking: found };
                }
                return null;
            }

            // Проверить, свободен ли интервал
            function isIntervalFree(seatBookings, start, duration) {
                const startHour = parseInt(start.split(':')[0]);
                const endHour = startHour + duration;
                for (let h = startHour; h < endHour; h++) {
                    const timeStr = h.toString().padStart(2, '0') + ':00';
                    if (seatBookings.some(b => b.start <= timeStr && b.end > timeStr)) {
                        return false;
                    }
                }
                return true;
            }

            // ---------- Состояние ----------
            let currentUserId = getCurrentUserId();
            let currentDate = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
            let currentFilter = 'all'; // 'all', 'CyberPlace', 'DevPlace'
            let selectedCell = null; // { seatIdx, hour }

            // Элементы DOM
            const dateInput = document.getElementById('booking-date');
            const filterBtns = document.querySelectorAll('.filter-btn');
            const infoMessage = document.getElementById('info-message');
            const scheduleContainer = document.getElementById('schedule-container');
            const resetBtn = document.getElementById('reset-demo-btn');

            // Модальное окно
            const modalOverlay = document.getElementById('booking-modal');
            const closeModalBtn = document.getElementById('close-modal');
            const cancelModalBtn = document.getElementById('cancel-modal');
            const bookingForm = document.getElementById('booking-form');
            const modalDuration = document.getElementById('modal-duration');
            const modalError = document.getElementById('modal-error');

            // ---------- Рендеринг таблицы ----------
            function renderSchedule() {
                const seatsBookings = getBookingsForDate(currentDate);
                const userBookingInfo = getUserBookingOnDate(currentDate, currentUserId);

                // Построить HTML таблицы
                let html = '<table class="schedule-table">';

                // Заголовок с часами
                html += '<thead><tr><th>Место</th>';
                for (let h = WORK_START; h < WORK_END; h++) {
                    html += `<th class="time-slot">${h}:00</th>`;
                }
                html += '</tr></thead>';

                // Тело: для каждого места
                html += '<tbody>';
                for (let seatIdx = 0; seatIdx < TOTAL_SEATS; seatIdx++) {
                    const seatNumber = seatIdx + 1;
                    // Определяем зону для фильтра (условно: места 1-8 Cyber, 9-15 Dev - для подсветки в фильтре)
                    const seatZone = seatIdx < 8 ? 'CyberPlace' : 'DevPlace';

                    // Если фильтр включен и не соответствует зоне места, скрываем строку
                    if (currentFilter !== 'all' && currentFilter !== seatZone) {
                        continue;
                    }

                    html += '<tr>';
                    html += `<td class="seat-label">Место ${seatNumber} <span class="zone-badge">${seatZone}</span></td>`;

                    const seatBookings = seatsBookings[seatIdx] || [];

                    for (let h = WORK_START; h < WORK_END; h++) {
                        const timeStr = h.toString().padStart(2, '0') + ':00';
                        // Ищем бронь, покрывающую этот час
                        const booking = seatBookings.find(b => b.start <= timeStr && b.end > timeStr);
                        let cellClass = 'slot-free';
                        let cellText = '';

                        if (booking) {
                            const isMine = booking.userId === currentUserId;
                            if (booking.type === 'CyberPlace') {
                                cellClass = isMine ? 'slot-cyber-mine' : 'slot-cyber-other';
                                cellText = 'Cyber';
                            } else {
                                cellClass = isMine ? 'slot-dev-mine' : 'slot-dev-other';
                                cellText = 'Dev';
                            }
                        } else {
                            cellClass = 'slot-free';
                            cellText = '✓';
                        }

                        html += `<td class="${cellClass}" data-seat="${seatIdx}" data-hour="${h}">${cellText}</td>`;
                    }
                    html += '</tr>';
                }
                html += '</tbody></table>';

                scheduleContainer.innerHTML = html;

                // Обновить информационное сообщение
                if (userBookingInfo) {
                    const b = userBookingInfo.booking;
                    infoMessage.textContent = `✅ Вы забронировали место ${userBookingInfo.seatIdx + 1} (${b.type}, ${b.start}–${b.end}). Чтобы отменить, нажмите на свою бронь.`;
                } else {
                    infoMessage.textContent = '👆 Нажмите на свободную ячейку, чтобы забронировать место.';
                }
            }

            // ---------- Обработчики ----------
            function handleCellClick(e) {
                const td = e.target.closest('td');
                if (!td) return;
                if (!td.dataset.seat || !td.dataset.hour) return; // может быть заголовок

                const seatIdx = parseInt(td.dataset.seat);
                const hour = parseInt(td.dataset.hour);
                const seatsBookings = getBookingsForDate(currentDate);
                const seatBookings = seatsBookings[seatIdx] || [];

                // Определяем, есть ли бронь в этом часе
                const timeStr = hour.toString().padStart(2, '0') + ':00';
                const booking = seatBookings.find(b => b.start <= timeStr && b.end > timeStr);

                if (booking) {
                    // Есть бронь
                    if (booking.userId === currentUserId) {
                        // Своя бронь - предложить отменить
                        if (confirm('Отменить вашу бронь на это место?')) {
                            // Удаляем эту бронь из массива
                            const newSeatBookings = seatBookings.filter(b => b.userId !== currentUserId);
                            seatsBookings[seatIdx] = newSeatBookings;
                            saveBookingsForDate(currentDate, seatsBookings);
                            renderSchedule();
                        }
                    } else {
                        // Чужая бронь - ничего не делаем
                        alert('Это место занято другим пользователем.');
                    }
                } else {
                    // Свободно - проверяем, нет ли у пользователя уже брони на эту дату
                    const userBooking = getUserBookingOnDate(currentDate, currentUserId);
                    if (userBooking) {
                        alert(`У вас уже есть бронь на место ${userBooking.seatIdx + 1} (${userBooking.booking.start}–${userBooking.booking.end}). Отмените её, чтобы забронировать другое.`);
                        return;
                    }

                    // Сохраняем выбранную ячейку и открываем модалку
                    selectedCell = { seatIdx, hour };
                    modalError.textContent = '';
                    modalOverlay.classList.add('active');
                }
            }

            // Подтверждение брони из модалки
            function confirmBooking(e) {
                e.preventDefault();

                if (!selectedCell) return;

                const type = document.querySelector('input[name="place-type"]:checked').value;
                const duration = parseInt(modalDuration.value, 10);
                const startHour = selectedCell.hour;
                const endHour = startHour + duration;

                // Проверка на выход за пределы рабочего дня
                if (endHour > WORK_END) {
                    modalError.textContent = `Бронь не может заканчиваться после ${WORK_END}:00.`;
                    return;
                }

                const seatsBookings = getBookingsForDate(currentDate);
                const seatBookings = seatsBookings[selectedCell.seatIdx] || [];

                // Проверка, не появилась ли бронь в этом интервале (двойная проверка)
                if (!isIntervalFree(seatBookings, startHour.toString().padStart(2, '0') + ':00', duration)) {
                    modalError.textContent = 'Этот интервал уже занят. Обновите страницу.';
                    return;
                }

                // Проверка, нет ли у пользователя другой брони
                if (getUserBookingOnDate(currentDate, currentUserId)) {
                    modalError.textContent = 'У вас уже есть активная бронь.';
                    return;
                }

                // Создаём бронь
                const newBooking = {
                    userId: currentUserId,
                    type: type,
                    start: startHour.toString().padStart(2, '0') + ':00',
                    end: endHour.toString().padStart(2, '0') + ':00'
                };

                seatBookings.push(newBooking);
                seatsBookings[selectedCell.seatIdx] = seatBookings;
                saveBookingsForDate(currentDate, seatsBookings);

                // Закрыть модалку и обновить таблицу
                modalOverlay.classList.remove('active');
                selectedCell = null;
                renderSchedule();
            }

            function closeModal() {
                modalOverlay.classList.remove('active');
                selectedCell = null;
            }

            // Сброс всех броней на текущую дату
            function resetBookings() {
                if (confirm('Сбросить все брони на эту дату? Это действие нельзя отменить.')) {
                    const all = loadAllBookings();
                    all[currentDate] = new Array(TOTAL_SEATS).fill().map(() => []);
                    saveAllBookings(all);
                    renderSchedule();
                }
            }

            // Смена даты
            function changeDate() {
                currentDate = dateInput.value;
                renderSchedule();
            }

            // Смена фильтра
            function setFilter(filter) {
                currentFilter = filter;
                filterBtns.forEach(btn => {
                    const f = btn.dataset.filter;
                    btn.classList.toggle('active', f === filter);
                });
                renderSchedule();
            }

            // Синхронизация между вкладками
            function storageListener(e) {
                if (e.key === STORAGE_KEY) {
                    renderSchedule();
                }
            }

            // Инициализация
            function init() {
                // Установить сегодняшнюю дату в input
                const today = new Date().toISOString().split('T')[0];
                dateInput.value = today;
                currentDate = today;

                // Первый рендер
                renderSchedule();

                // Обработчики
                scheduleContainer.addEventListener('click', handleCellClick);
                filterBtns.forEach(btn => {
                    btn.addEventListener('click', () => setFilter(btn.dataset.filter));
                });
                dateInput.addEventListener('change', changeDate);
                resetBtn.addEventListener('click', resetBookings);
                window.addEventListener('storage', storageListener);

                // Модальное окно
                closeModalBtn.addEventListener('click', closeModal);
                cancelModalBtn.addEventListener('click', closeModal);
                modalOverlay.addEventListener('click', (e) => {
                    if (e.target === modalOverlay) closeModal();
                });
                bookingForm.addEventListener('submit', confirmBooking);
            }

            document.addEventListener('DOMContentLoaded', init);
        })();