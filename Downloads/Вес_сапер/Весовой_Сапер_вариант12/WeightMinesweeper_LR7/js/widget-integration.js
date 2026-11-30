
import "./game/widget.js";

const controls = {
    up: "w",
    down: "s",
    left: "a",
    right: "d"
};

window.addEventListener("mission:start", () => {
    const widget = window.WeightMinesweeperWidget?.widget;

    if (!widget) {
        console.error("Игровой виджет не найден!");
        return;
    }

    widget.render();
    widget.updateHud();

    console.log("Игровой виджет успешно запущен!");
});

// Обработка виртуальных кнопок
document.querySelectorAll("[data-control]").forEach(button => {
    const action = button.dataset.control;

    if (controls[action]) {
        const key = controls[action];

        button.addEventListener("pointerdown", event => {
            event.preventDefault();
            widgetInput()?.press(key);
        });

        button.addEventListener("pointerup", () => {
            widgetInput()?.release(key);
        });

        button.addEventListener("pointerleave", () => {
            widgetInput()?.release(key);
        });

        button.addEventListener("pointercancel", () => {
            widgetInput()?.release(key);
        });
    }

    if (action === "scan") {
        button.addEventListener("click", () => {
            window.WeightMinesweeperWidget?.widget.performScan();
        });
    }

    if (action === "flag") {
        button.addEventListener("click", () => {
            window.WeightMinesweeperWidget?.widget.toggleFlag();
        });
    }
});

function widgetInput() {
    return window.WeightMinesweeperWidget?.widget?.input;
}
