
        // --- Переключение вкладок ---
        const tabButtons = document.querySelectorAll('.tab-btn');
        const tabPanes = document.querySelectorAll('.tab-pane');

        tabButtons.forEach(button => {
            button.addEventListener('click', () => {
                tabButtons.forEach(btn => btn.classList.remove('active'));
                tabPanes.forEach(pane => pane.classList.remove('active'));
                button.classList.add('active');
                const tabId = button.getAttribute('data-tab');
                document.getElementById(tabId).classList.add('active');
            });
        });

        // --- Работа с модальным окном редактирования ---
        const modalOverlay = document.getElementById('edit-modal');
        const openBtn = document.getElementById('open-edit-modal');
        const closeBtn = document.getElementById('close-modal');
        const cancelBtn = document.getElementById('cancel-edit');
        const editForm = document.getElementById('edit-form');

        const profileAvatar = document.getElementById('profile-avatar');
        const profileName = document.getElementById('profile-name');
        const profileGroup = document.getElementById('profile-group');
        const profileContacts = document.getElementById('profile-contacts');
        const profileBio = document.getElementById('profile-bio');

        const avatarInitials = document.getElementById('avatar-initials');
        const avatarPreview = document.getElementById('avatar-preview');
        const editFullname = document.getElementById('edit-fullname');
        const editGroup = document.getElementById('edit-group');
        const editCourse = document.getElementById('edit-course');
        const editSpecialization = document.getElementById('edit-specialization');
        const editEmail = document.getElementById('edit-email');
        const editPhone = document.getElementById('edit-phone');
        const editTelegram = document.getElementById('edit-telegram');
        const editBio = document.getElementById('edit-bio');

        openBtn.addEventListener('click', () => {
            // Заполняем форму текущими данными
            avatarInitials.value = profileAvatar.textContent;
            avatarPreview.textContent = profileAvatar.textContent;
            editFullname.value = profileName.textContent;

            const groupSpan = profileGroup.querySelector('span');
            const groupMatch = groupSpan.textContent.match(/Группа:\s*(\S+)/);
            if (groupMatch) editGroup.value = groupMatch[1];
            const courseMatch = groupSpan.textContent.match(/(\d+)\s*курс/);
            if (courseMatch) editCourse.value = courseMatch[1];

            const specI = profileGroup.querySelector('i');
            editSpecialization.value = specI.textContent;

            const contactSpans = profileContacts.querySelectorAll('span');
            if (contactSpans[0]) editEmail.value = contactSpans[0].textContent.replace(/^📧\s*/, '');
            if (contactSpans[1]) editPhone.value = contactSpans[1].textContent.replace(/^📱\s*/, '');
            if (contactSpans[2]) editTelegram.value = contactSpans[2].textContent.replace(/^💬\s*@?/, '');

            editBio.value = profileBio.textContent;

            modalOverlay.classList.add('active');
        });

        function closeModal() {
            modalOverlay.classList.remove('active');
        }
        closeBtn.addEventListener('click', closeModal);
        cancelBtn.addEventListener('click', closeModal);
        modalOverlay.addEventListener('click', (e) => {
            if (e.target === modalOverlay) closeModal();
        });

        avatarInitials.addEventListener('input', () => {
            let val = avatarInitials.value.toUpperCase().slice(0, 2);
            avatarPreview.textContent = val || '?';
        });

        editForm.addEventListener('submit', (e) => {
            e.preventDefault();

            const newInitials = avatarInitials.value.toUpperCase().slice(0, 2) || '?';
            profileAvatar.textContent = newInitials;
            avatarPreview.textContent = newInitials;

            profileName.textContent = editFullname.value;

            const groupSpan = profileGroup.querySelector('span');
            groupSpan.textContent = `Группа: ${editGroup.value}, ${editCourse.value} курс`;
            const specI = profileGroup.querySelector('i');
            specI.textContent = editSpecialization.value;

            const contactSpans = profileContacts.querySelectorAll('span');
            contactSpans[0].innerHTML = `📧 ${editEmail.value}`;
            contactSpans[1].innerHTML = `📱 ${editPhone.value}`;
            contactSpans[2].innerHTML = `💬 @${editTelegram.value.replace('@', '')}`;

            profileBio.textContent = editBio.value;

            closeModal();
        });
    