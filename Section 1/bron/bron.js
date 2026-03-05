 (function() {
            // Константы
            const TOTAL_SEATS = 15;
            const STORAGE_KEY = 'itmsk_bookings_v2';  // новая версия хранилища
            const USER_ID_KEY = 'itmsk_current_user';

            // Типы мест
            const PLACE_TYPES = {
                CYBER: 'CyberPlace',
                DEV: 'DevPlace'
            };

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

            // Загрузить брони из localStorage (массив объектов или null)
            function loadBookings() {
                const stored = localStorage.getItem(STORAGE_KEY);
                if (stored) {
                    try {
                        const parsed = JSON.parse(stored);
                        if (Array.isArray(parsed) && parsed.length === TOTAL_SEATS) {
                            return parsed;
                        }
                    } catch (e) {}
                }
                return new Array(TOTAL_SEATS).fill(null);
            }

            function saveBookings(bookings) {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
            }

            // Проверка, есть ли у пользователя активная бронь (любая)
            function userHasBooking(bookings, userId) {
                return bookings.some(b => b && b.userId === userId);
            }

            // ---------- Состояние ----------
            let currentUserId = getCurrentUserId();
            let selectedSeatIndex = null;          // индекс предварительно выбранного места
            let globalBookings = loadBookings();    // массив: null или { userId, type, start, end } (start/end в формате "ЧЧ:ММ")

            // Элементы DOM
            const seatsGrid = document.getElementById('seats-grid');
            const infoMessage = document.getElementById('info-message');
            const confirmBtn = document.getElementById('confirm-btn');
            const resetDemoBtn = document.getElementById('reset-demo-btn');
            const modalOverlay = document.getElementById('booking-modal');
            const closeModalBtn = document.getElementById('close-modal');
            const cancelModalBtn = document.getElementById('cancel-modal');
            const bookingForm = document.getElementById('booking-form');
            const startTimeInput = document.getElementById('start-time');
            const durationSelect = document.getElementById('duration');
            const timeError = document.getElementById('time-error');

            // ---------- Функции для работы с временем ----------
            function getCurrentHourRounded() {
                const now = new Date();
                const hours = now.getHours();
                const minutes = now.getMinutes();
                // Округляем до следующего часа, если осталось меньше 15 минут? Просто текущий час +1 если минуты >0? Для простоты используем текущий час +1, если минуты >0, иначе текущий час.
                let hour = hours;
                if (minutes > 0) {
                    hour = hours + 1;
                }
                return hour;
            }

            function formatTime(hour) {
                return hour.toString().padStart(2, '0') + ':00';
            }

            // Установить минимальное и максимальное время для input
            function setStartTimeLimits() {
                const minHour = getCurrentHourRounded();
                const maxHour = 18; // не позже 18:00
                const minTime = formatTime(minHour);
                const maxTime = '18:00';
                startTimeInput.min = minTime;
                startTimeInput.max = maxTime;
                // Устанавливаем значение по умолчанию (ближайшее допустимое)
                if (!startTimeInput.value) {
                    startTimeInput.value = minTime;
                }
            }

            // Проверить, что время окончания не превышает 18:00 и длительность ≤4
            function validateTime(start, duration) {
                if (!start) return 'Укажите время начала';
                const [hour, minute] = start.split(':').map(Number);
                const endHour = hour + duration;
                if (endHour > 18 || (endHour === 18 && minute > 0)) {
                    return `Бронь не может заканчиваться после 18:00.`;
                }
                if (duration > 4) {
                    return 'Максимальная длительность — 4 часа.';
                }
                return '';
            }

            // ---------- Рендеринг ----------
            function getSeatClass(index) {
                const booking = globalBookings[index];
                if (booking && booking.userId === currentUserId) {
                    return 'seat-card booked-by-me';
                } else if (booking) {
                    return 'seat-card booked-by-other';
                } else if (selectedSeatIndex === index) {
                    return 'seat-card selected';
                } else {
                    return 'seat-card free';
                }
            }

            function getBadgeText(index) {
                const booking = globalBookings[index];
                if (booking && booking.userId === currentUserId) return 'Ваше место';
                if (booking) return 'Занято';
                if (selectedSeatIndex === index) return 'Выбрано';
                return 'Свободно';
            }

            function renderSeats() {
                let html = '';
                for (let i = 0; i < TOTAL_SEATS; i++) {
                    const booking = globalBookings[i];
                    const seatNumber = i + 1;
                    const seatClass = getSeatClass(i);
                    const badgeText = getBadgeText(i);

                    let detailsHtml = '';
                    if (booking) {
                        const typeSymbol = booking.type === PLACE_TYPES.CYBER ? '🎮' : '💻';
                        detailsHtml = `
                            <div class="booking-details">
                                <div class="booking-type">${typeSymbol} ${booking.type}</div>
                                <div class="booking-time">${booking.start}–${booking.end}</div>
                            </div>
                        `;
                    }

                    html += `
                        <div class="${seatClass}" data-seat-index="${i}">
                            <div class="seat-number">${seatNumber}</div>
                            <div class="seat-label">Место ${seatNumber}</div>
                            ${detailsHtml}
                            <div class="status-badge">${badgeText}</div>
                        </div>
                    `;
                }
                seatsGrid.innerHTML = html;

                // Обновить кнопку подтверждения: активна, если есть выбранное место и оно свободно
                const canConfirm = selectedSeatIndex !== null && globalBookings[selectedSeatIndex] === null;
                confirmBtn.disabled = !canConfirm;

                updateInfoMessage();
            }

            function updateInfoMessage() {
                const myBooking = globalBookings.find(b => b && b.userId === currentUserId);
                if (myBooking) {
                    infoMessage.textContent = `✅ Вы забронировали место №${globalBookings.indexOf(myBooking) + 1} (${myBooking.type}, ${myBooking.start}–${myBooking.end}). Чтобы отменить, нажмите на него.`;
                } else if (selectedSeatIndex !== null) {
                    infoMessage.textContent = `📍 Вы выбрали место №${selectedSeatIndex + 1}. Нажмите "Подтвердить бронь" для продолжения.`;
                } else {
                    infoMessage.textContent = '👆 Нажмите на свободное место, чтобы выбрать.';
                }
            }

            // ---------- Обработчики кликов ----------
            function handleSeatClick(e) {
                const card = e.target.closest('.seat-card');
                if (!card) return;
                const index = parseInt(card.dataset.seatIndex, 10);
                if (isNaN(index)) return;

                const booking = globalBookings[index];

                // Если место занято другим
                if (booking && booking.userId !== currentUserId) {
                    return;
                }

                // Если место занято текущим пользователем — отмена брони
                if (booking && booking.userId === currentUserId) {
                    // Снимаем бронь
                    globalBookings[index] = null;
                    saveBookings(globalBookings);
                    selectedSeatIndex = null;
                    renderSeats();
                    return;
                }

                // Место свободное
                // Проверяем, есть ли у пользователя уже бронь
                if (userHasBooking(globalBookings, currentUserId)) {
                    const myBookingIndex = globalBookings.findIndex(b => b && b.userId === currentUserId);
                    infoMessage.textContent = `⚠️ У вас уже есть бронь места №${myBookingIndex + 1}. Отмените её, чтобы забронировать другое.`;
                    return;
                }

                // Устанавливаем предварительный выбор
                selectedSeatIndex = index;
                renderSeats();
            }

            // Открыть модалку после нажатия "Подтвердить"
            function openBookingModal() {
                if (selectedSeatIndex === null || globalBookings[selectedSeatIndex] !== null) return;

                // Установить ограничения времени
                setStartTimeLimits();
                timeError.textContent = '';
                modalOverlay.classList.add('active');
            }

            // Закрыть модалку без сохранения
            function closeModal() {
                modalOverlay.classList.remove('active');
                // Сбрасывать selectedSeatIndex? Если пользователь передумал, лучше сбросить выбор, чтобы не висел синим.
                // Но можно оставить, чтобы он мог снова нажать Подтвердить. Логичнее сбросить.
                selectedSeatIndex = null;
                renderSeats();
            }

            // Подтверждение брони с деталями
            function confirmBookingWithDetails(e) {
                e.preventDefault();

                const type = document.querySelector('input[name="place-type"]:checked').value;
                const start = startTimeInput.value;
                const duration = parseInt(durationSelect.value, 10);

                // Валидация времени
                const error = validateTime(start, duration);
                if (error) {
                    timeError.textContent = error;
                    return;
                }

                // Рассчитать время окончания
                const [hour, minute] = start.split(':').map(Number);
                const endHour = hour + duration;
                const end = formatTime(endHour);

                // Проверить, не занято ли место уже (может измениться, пока модалка открыта)
                if (globalBookings[selectedSeatIndex] !== null) {
                    timeError.textContent = 'Это место уже занято. Обновите страницу.';
                    return;
                }

                // Проверить, нет ли у пользователя уже брони (на всякий случай)
                if (userHasBooking(globalBookings, currentUserId)) {
                    timeError.textContent = 'У вас уже есть активная бронь.';
                    return;
                }

                // Сохраняем бронь
                const bookingData = {
                    userId: currentUserId,
                    type: type,
                    start: start,
                    end: end
                };
                globalBookings[selectedSeatIndex] = bookingData;
                saveBookings(globalBookings);

                // Сброс выбора и закрытие модалки
                selectedSeatIndex = null;
                modalOverlay.classList.remove('active');
                renderSeats();
            }

            // Сброс всех броней (для демо)
            function resetAllBookings() {
                if (confirm('Сбросить все брони? Это действие нельзя отменить.')) {
                    globalBookings = new Array(TOTAL_SEATS).fill(null);
                    saveBookings(globalBookings);
                    selectedSeatIndex = null;
                    renderSeats();
                }
            }

            // Синхронизация между вкладками
            function storageListener(e) {
                if (e.key === STORAGE_KEY) {
                    const newBookings = loadBookings();
                    globalBookings = newBookings;

                    // Проверить, есть ли у текущего пользователя бронь
                    const myBooking = globalBookings.find(b => b && b.userId === currentUserId);
                    if (!myBooking) {
                        // Если наша бронь исчезла, сбрасываем выбор
                        selectedSeatIndex = null;
                    } else {
                        // Если бронь есть, но у нас был выбран какой-то индекс, сбрасываем его
                        selectedSeatIndex = null;
                    }
                    renderSeats();
                }
            }

            // ---------- Инициализация ----------
            function init() {
                renderSeats();

                seatsGrid.addEventListener('click', handleSeatClick);
                confirmBtn.addEventListener('click', openBookingModal);
                resetDemoBtn.addEventListener('click', resetAllBookings);
                window.addEventListener('storage', storageListener);

                // Модальное окно
                closeModalBtn.addEventListener('click', closeModal);
                cancelModalBtn.addEventListener('click', closeModal);
                modalOverlay.addEventListener('click', (e) => {
                    if (e.target === modalOverlay) closeModal();
                });
                bookingForm.addEventListener('submit', confirmBookingWithDetails);
            }

            document.addEventListener('DOMContentLoaded', init);
        })();