

  const slides = document.querySelectorAll(".slide");
const dots = document.querySelectorAll(".dot");
const nextBtn = document.querySelector(".next");
const prevBtn = document.querySelector(".prev");

let currentSlide = 0;
let autoSlide = setInterval(nextSlide, 5000);
let resumeTimeout;

function showSlide(index) {
  if (index === currentSlide) return;

  if (index >= slides.length) index = 0;
  if (index < 0) index = slides.length - 1;

  const oldSlide = slides[currentSlide];
  const newSlide = slides[index];

  oldSlide.classList.add("exit-left");
  newSlide.classList.add("active");

  oldSlide.addEventListener("transitionend", function handler() {
    oldSlide.classList.remove("exit-left");
    oldSlide.classList.remove("active");
    oldSlide.removeEventListener("transitionend", handler);
  });

  currentSlide = index;

  dots.forEach(d => d.classList.remove("active"));
  dots[index].classList.add("active");
}

function nextSlide() {
    showSlide(currentSlide + 1);
}

function stopAutoSlide() {
    clearInterval(autoSlide);
    clearTimeout(resumeTimeout);
}

function restartAutoSlide(delay = 3000) {
    stopAutoSlide();
    resumeTimeout = setTimeout(() => {
        autoSlide = setInterval(nextSlide, 4000);
    }, delay);
}

nextBtn.addEventListener("click", function() {
    showSlide(currentSlide + 1);
    restartAutoSlide();
});

prevBtn.addEventListener("click", function() {
    showSlide(currentSlide - 1);
    restartAutoSlide();
});

dots.forEach((dot, index) => {
    dot.addEventListener("click", function() {
        showSlide(index);
        restartAutoSlide();
    });
});

// Плавный скролл
function scrollToSection(id) {
    document.getElementById(id).scrollIntoView({ behavior: 'smooth' });
    // Закрываем раздел, если он открыт
    document.getElementById('fullScreenSection').classList.remove('open');
}

// Открытие раздела по клику на иконку
const menuIcon = document.getElementById('menuIcon');
const fullScreenDiv = document.getElementById('fullScreenSection');
const closeFullBtn = document.getElementById('closeFullScreenBtn');

menuIcon.addEventListener('click', () => {
    fullScreenDiv.classList.add('open');
});
closeFullBtn.addEventListener('click', () => {
    fullScreenDiv.classList.remove('open');
});
 function toggleQuestionBox() {
    const box = document.getElementById('questionBox');
    if (box.style.display === 'none' || box.style.display === '') {
      box.style.display = 'flex';
      box.classList.add('show');
    } else {
      box.style.display = 'none';
    }
  }
function toggleChat() {
  const chat = document.getElementById('chatWindow');
  if (chat.style.display === 'none' || chat.style.display === '') {
    chat.style.display = 'flex';
  } else {
    chat.style.display = 'none';
  }
}

// Отправка сообщения
function sendMessage() {
  const input = document.getElementById('messageInput');
  const text = input.value.trim();
  if (text === '') return;

  const messages = document.getElementById('messages');

  // Создаем сообщение пользователя
  const userMsg = document.createElement('div');
  userMsg.className = 'message-user';
  userMsg.innerText = text;
  messages.appendChild(userMsg);

  // Очистка поля
  input.value = '';

  // Скроллим вниз
  messages.scrollTop = messages.scrollHeight;

  // Автоматический ответ менеджера
  setTimeout(() => {
    const managerMsg = document.createElement('div');
    managerMsg.className = 'message-manager';
    managerMsg.innerText = 'Спасибо за сообщение! Мы свяжемся с вами в ближайшее время.';
    messages.appendChild(managerMsg);
    // Скроллим вниз
    messages.scrollTop = messages.scrollHeight;
  }, 1000);
}

// Обработка Enter
document.getElementById('messageInput').addEventListener('keydown', function(e) {
  if (e.key === 'Enter') {
    sendMessage();
  }
});

  // Обработчики для анимации при наведении
  const buttons = document.querySelectorAll('#prev, #next');

  buttons.forEach(btn => {
    btn.addEventListener('mouseenter', () => {
      btn.style.transform = 'scale(1.2)';
      btn.style.backgroundColor = '#333'; // Можно изменить цвет по желанию
    });
    btn.addEventListener('mouseleave', () => {
      btn.style.transform = 'scale(1)';
      btn.style.backgroundColor = '#000'; // Возвращение к исходному цвету
    });
  });
