const slots = document.querySelectorAll(".slot");
const modal = document.getElementById("confirmModal");
const infoModal = document.getElementById("infoModal");
const confirmBtn = document.getElementById("confirmBtn");

let selectedSlot = null;

// Проверяем занятые места из localStorage
slots.forEach(slot => {
    const slotNumber = slot.textContent;

    if(localStorage.getItem("slot-" + slotNumber) === "booked"){
        slot.classList.add("booked");
    }
});

// Нажатие на место
slots.forEach(slot => {

    slot.addEventListener("click", function(){

        if(this.classList.contains("booked")) return;

        selectedSlot = this;

        modal.style.display = "flex";

    });

});

// Подтверждение брони
confirmBtn.addEventListener("click", function(){

    if(!selectedSlot) return;

    const slotNumber = selectedSlot.textContent;

    selectedSlot.classList.add("booked");

    localStorage.setItem("slot-" + slotNumber, "booked");

    modal.style.display = "none";
    infoModal.style.display = "flex";

});

// Закрыть окно подтверждения
function closeModal(){
    modal.style.display = "none";
}

// Закрыть окно информации
function closeInfo(){
    infoModal.style.display = "none";
}