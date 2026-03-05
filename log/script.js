const submit = document.getElementsByClassName('submit')[0];
const password = document.getElementsByClassName('password')[0];
const email = document.getElementsByClassName('email')[0];
submit.addEventListener('click', function(event){
  event.preventDefault();
  fetch('http://localhost:3000/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      email: email.value,
      password: password.value,
    })
  })
  .then(response => response.json())
  .then(data => {
    if (data.success){
      document.getElementsByClassName('correct')[0].textContent = "Вход выполнен";
      window.location.href = "../Section 1/index.html";
    } else {
      document.getElementsByClassName('correct')[0].textContent = "Неправильная почта или пароль";
    }
  })
  .catch(error => {
    document.getElementsByClassName('correct')[0].textContent = "Ошибка";
    console.error('Ошибка:', error);
  });
});