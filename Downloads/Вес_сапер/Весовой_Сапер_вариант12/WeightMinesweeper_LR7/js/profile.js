
import { getStats } from './hud.js';

// Обновление статистики профиля
function updateProfile() {
    const stats = getStats();

    const wins = stats.wins || 0;
    const explosions = stats.explosions || 0;
    const missions = stats.missions || 0;

    const success = missions > 0
        ? Math.round((wins / missions) * 100)
        : 0;

    document.querySelector('#profile-wins').textContent = wins;
    document.querySelector('#profile-explosions').textContent = explosions;
    document.querySelector('#profile-missions').textContent = missions;
    document.querySelector('#profile-success').textContent = `${success}%`;

    document.querySelector('#success-label').textContent =
        `${wins} из ${missions}`;

    document.querySelector('#success-progress').style.width =
        `${success}%`;

    const message = document.querySelector('#profile-message');

    if (missions === 0) {
        message.textContent =
            'Твои первые миссии ещё впереди. Удачи, сапёр!';
    } else if (success >= 70) {
        message.textContent =
            'Отличная работа! Ты настоящий профессионал!';
    } else if (success >= 40) {
        message.textContent =
            'Хороший результат! Продолжай тренироваться!';
    } else {
        message.textContent =
            'Не сдавайся! Каждая миссия делает тебя опытнее.';
    }
}

// Обновление при изменении статистики
updateProfile();

window.addEventListener('focus', updateProfile);
window.addEventListener('storage', updateProfile);
window.addEventListener('stats:updated', updateProfile);

// Работа мобильного меню
const burger = document.querySelector('#burger');
const mobileMenu = document.querySelector('#mobile-menu');

if (burger && mobileMenu) {
    burger.addEventListener('click', () => {
        const isOpen = mobileMenu.classList.toggle('open');

        burger.setAttribute('aria-expanded', String(isOpen));
    });

    mobileMenu.querySelectorAll('.mobile-link').forEach(link => {
        link.addEventListener('click', () => {
            mobileMenu.classList.remove('open');
            burger.setAttribute('aria-expanded', 'false');
        });
    });

    document.addEventListener('click', event => {
        if (
            !mobileMenu.contains(event.target) &&
            !burger.contains(event.target)
        ) {
            mobileMenu.classList.remove('open');
            burger.setAttribute('aria-expanded', 'false');
        }
    });
}
