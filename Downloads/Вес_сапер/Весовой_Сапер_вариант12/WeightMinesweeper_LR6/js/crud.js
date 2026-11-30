
const STORAGE_KEY = "weightMinesweeperMaps";

let maps = loadMaps();

const mapForm = document.getElementById("mapForm");
const mapsTableBody = document.getElementById("mapsTableBody");
const searchInput = document.getElementById("searchInput");
const mineFilter = document.getElementById("mineFilter");

// Загрузка карт из localStorage
function loadMaps() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
        return [];
    }
}

// Сохранение карт
function saveMaps() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(maps));
}

// Защита от XSS
function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

// Разбор координат мин
function parseMines(text, rows, columns) {
    const mines = [];
    const occupied = new Set();

    const lines = text.split("\n").filter(line => line.trim());

    for (const line of lines) {
        const parts = line.split(",").map(value => value.trim());

        if (parts.length !== 3) {
            throw new Error("Каждая мина должна иметь формат: строка, столбец, вес.");
        }

        const [row, col, weight] = parts.map(Number);

        if (![row, col, weight].every(Number.isInteger)) {
            throw new Error("Координаты и вес должны быть целыми числами.");
        }

        if (row < 1 || row > rows || col < 1 || col > columns) {
            throw new Error("Координаты мины выходят за границы игрового поля.");
        }

        if (weight !== 1 && weight !== 3) {
            throw new Error("Вес мины может быть только 1 или 3.");
        }

        const key = `${row}-${col}`;

        if (occupied.has(key)) {
            throw new Error("На одной клетке не может находиться две мины.");
        }

        occupied.add(key);
        mines.push({ row, col, weight });
    }

    return mines;
}

// Суммарный вес мин
function getTotalWeight(mines) {
    return mines.reduce((sum, mine) => sum + mine.weight, 0);
}

// Получение текста с координатами мин
function minesToText(mines) {
    return mines.map(mine =>
        `${mine.row},${mine.col},${mine.weight}`
    ).join("\n");
}

// Создание новой карты
mapForm.addEventListener("submit", function(event) {
    event.preventDefault();

    try {
        const name = document.getElementById("mapName").value.trim();
        const rows = Number(document.getElementById("mapRows").value);
        const columns = Number(document.getElementById("mapColumns").value);
        const minesText = document.getElementById("mapMines").value;

        if (!name) {
            throw new Error("Введите название карты.");
        }

        if (!Number.isInteger(rows) || rows < 2 || rows > 30 ||
            !Number.isInteger(columns) || columns < 2 || columns > 30) {
            throw new Error("Размер поля должен быть от 2 до 30 клеток.");
        }

        const mines = parseMines(minesText, rows, columns);

        const newMap = {
            id: crypto.randomUUID(),
            name,
            rows,
            columns,
            mines
        };

        maps.push(newMap);
        saveMaps();
        renderMaps();
        mapForm.reset();

        alert("Карта успешно создана!");
    } catch (error) {
        alert(error.message);
    }
});

// Отображение таблицы
function renderMaps() {
    const search = searchInput.value.trim().toLowerCase();
    const maxWeight = mineFilter.value.trim();

    const filteredMaps = maps.filter(map => {
        const matchesName = map.name.toLowerCase().includes(search);
        const totalWeight = getTotalWeight(map.mines);
        const matchesWeight = maxWeight === "" ||
            totalWeight <= Number(maxWeight);

        return matchesName && matchesWeight;
    });

    if (filteredMaps.length === 0) {
        mapsTableBody.innerHTML = `
            <tr>
                <td colspan="5" class="empty-message">
                    Карты не найдены
                </td>
            </tr>
        `;
        return;
    }

    mapsTableBody.innerHTML = filteredMaps.map(map => `
        <tr data-id="${escapeHtml(map.id)}">
            <td>${escapeHtml(map.name)}</td>
            <td>${map.rows} × ${map.columns}</td>
            <td>${map.mines.length}</td>
            <td>${getTotalWeight(map.mines)}</td>
            <td>
                <button class="btn-primary" data-action="edit">Изменить</button>
                <button class="btn-primary" data-action="delete">Удалить</button>
            </td>
        </tr>
    `).join("");
}

// Редактирование строки таблицы
function editMapRow(row, map) {
    row.innerHTML = `
        <td>
            <input data-field="name" value="${escapeHtml(map.name)}">
        </td>
        <td>
            <input data-field="rows" type="number" min="2" max="30"
                value="${map.rows}" style="width:65px">
            ×
            <input data-field="columns" type="number" min="2" max="30"
                value="${map.columns}" style="width:65px">
        </td>
        <td colspan="2">
            <textarea data-field="mines" rows="4">${escapeHtml(minesToText(map.mines))}</textarea>
        </td>
        <td>
            <button class="btn-primary" data-action="save">Сохранить</button>
            <button class="btn-primary" data-action="cancel">Отмена</button>
        </td>
    `;
}

// Обработка кнопок через делегирование событий
mapsTableBody.addEventListener("click", function(event) {
    const button = event.target.closest("button");

    if (!button) return;

    const row = button.closest("tr");
    const id = row.dataset.id;
    const action = button.dataset.action;

    const map = maps.find(item => item.id === id);

    if (!map) return;

    if (action === "delete") {
        if (confirm(`Удалить карту «${map.name}»?`)) {
            maps = maps.filter(item => item.id !== id);
            saveMaps();
            renderMaps();
        }
    }

    if (action === "edit") {
        editMapRow(row, map);
    }

    if (action === "cancel") {
        renderMaps();
    }

    if (action === "save") {
        try {
            const name = row.querySelector('[data-field="name"]').value.trim();
            const rows = Number(row.querySelector('[data-field="rows"]').value);
            const columns = Number(row.querySelector('[data-field="columns"]').value);
            const minesText = row.querySelector('[data-field="mines"]').value;

            if (!name) {
                throw new Error("Введите название карты.");
            }

            if (!Number.isInteger(rows) || rows < 2 || rows > 30 ||
                !Number.isInteger(columns) || columns < 2 || columns > 30) {
                throw new Error("Размер поля должен быть от 2 до 30 клеток.");
            }

            const mines = parseMines(minesText, rows, columns);

            map.name = name;
            map.rows = rows;
            map.columns = columns;
            map.mines = mines;

            saveMaps();
            renderMaps();

            alert("Изменения сохранены!");
        } catch (error) {
            alert(error.message);
        }
    }
});

// Поиск и числовой фильтр
searchInput.addEventListener("input", renderMaps);
mineFilter.addEventListener("input", renderMaps);

// Первоначальное отображение
renderMaps();
