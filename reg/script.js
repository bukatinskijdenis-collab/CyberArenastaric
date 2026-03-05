const submit = document.getElementsByClassName('submit')[0];
const password = document.getElementsByClassName('password')[0];
const email = document.getElementsByClassName('email')[0];
const name = document.getElementsByClassName('name')[0];
const correctDiv = document.getElementsByClassName('correct')[0];

submit.addEventListener('click', function(event) {
    event.preventDefault();
    
    if (!email.value.includes('@') || !email.value.includes('.')) {
        correctDiv.textContent = "Введите корректный email";
        return;
    }
    
    fetch('http://localhost:3000/register', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            username: name.value,
            email: email.value,
            password: password.value
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            correctDiv.textContent = "Регистрация выполнена";
            window.location.href = "../Section 1/index.html";
        } else {
            correctDiv.textContent = "Неправильная почта";
        }
    })
    .catch(error => {
        correctDiv.textContent = "Ошибка";
        console.error('Ошибка:', error);
    });
});