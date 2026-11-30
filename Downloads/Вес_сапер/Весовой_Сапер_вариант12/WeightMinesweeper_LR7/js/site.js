
import "./widget-integration.js";
import { renderHotbar } from "./hotbar.js";

// Получаем элементы страницы
const startButton = document.getElementById("start-mission");
const backButton = document.getElementById("back-to-rules");

const welcomeSection = document.getElementById("welcome-section");
const gameSection = document.getElementById("game-section");

const burger = document.getElementById("burger");
const mobileMenu = document.getElementById("mobile-menu");

// Отображаем карты при загрузке страницы
renderHotbar();

// Запуск миссии
startButton.addEventListener("click", () => {
    welcomeSection.hidden = true;
    gameSection.hidden = false;

    // Обновляем список доступных карт
    renderHotbar();

    window.dispatchEvent(new CustomEvent("mission:start"));

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
});

// Возврат к правилам
backButton.addEventListener("click", () => {
    gameSection.hidden = true;
    welcomeSection.hidden = false;

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
});

// Открытие и закрытие мобильного меню
burger.addEventListener("click", () => {
    const isOpen = mobileMenu.classList.toggle("open");

    burger.setAttribute("aria-expanded", String(isOpen));
});

// Закрытие меню после перехода по ссылке
mobileMenu.querySelectorAll(".mobile-link").forEach(link => {
    link.addEventListener("click", () => {
        mobileMenu.classList.remove("open");
        burger.setAttribute("aria-expanded", "false");
    });
});

// Закрытие меню при нажатии вне него
document.addEventListener("click", event => {
    if (
        !mobileMenu.contains(event.target) &&
        !burger.contains(event.target)
    ) {
        mobileMenu.classList.remove("open");
        burger.setAttribute("aria-expanded", "false");
    }
});
