
const STORAGE_KEY = 'weightMinesweeperMaps';

let selectedMapId = null;

// Получение сохранённых карт.
function getMaps() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        return saved ? JSON.parse(saved) : [];
    } catch (error) {
        console.error('Ошибка загрузки карт:', error);
        return [];
    }
}

// Отображение карточек.
function renderHotbar() {
    const hotbar = document.querySelector('#hotbar');

    if (!hotbar) return;

    const maps = getMaps();

    hotbar.innerHTML = '';

    if (!Array.isArray(maps) || maps.length === 0) {
        hotbar.innerHTML = `
            <p class="empty-message">
                Карты пока не добавлены.
            </p>
        `;
        return;
    }

    maps.forEach(map => {
        const card = document.createElement('button');

        card.type = 'button';
        card.className = 'map-card';

        if (map.id === selectedMapId) {
            card.classList.add('selected');
        }

        const mines = Array.isArray(map.mines) ? map.mines : [];

        const light = mines.filter(mine => mine.weight === 1).length;
        const heavy = mines.filter(mine => mine.weight === 3).length;

        const title = document.createElement('strong');
        title.textContent = map.name || 'Без названия';

        const size = document.createElement('span');
        size.textContent = `Поле: ${map.rows} × ${map.columns}`;

        const mineInfo = document.createElement('span');
        mineInfo.textContent = `Обычные: ${light} | Тяжёлые: ${heavy}`;

        card.append(title, size, mineInfo);

        card.addEventListener('click', () => {
            selectedMapId = map.id;
            renderHotbar();

            // Передаём выбранную карту игровому виджету.
            window.dispatchEvent(
                new CustomEvent('map:selected', {
                    detail: map
                })
            );
        });

        hotbar.appendChild(card);
    });
}

// Обновление при изменении localStorage в другой вкладке.
window.addEventListener('storage', event => {
    if (event.key === STORAGE_KEY) {
        renderHotbar();
    }
});

// Обновление при возвращении на вкладку.
window.addEventListener('focus', renderHotbar);

document.addEventListener('DOMContentLoaded', renderHotbar);

// Доступ к обновлению списка из других модулей.
export { renderHotbar, getMaps };
