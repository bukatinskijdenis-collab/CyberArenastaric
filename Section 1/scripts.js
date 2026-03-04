const slots = document.querySelectorAll('.slot');

slots.forEach(slot => {
    slot.addEventListener('click', () => {
        slot.classList.toggle('active');
    });
});

