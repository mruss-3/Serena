
export function createInput() {
    const keys = Object.create(null);

    const controlled = new Set([
        'w', 'a', 's', 'd',
        'arrowup', 'arrowdown',
        'arrowleft', 'arrowright',
        'enter', 'f', 'r', ' '
    ]);

    function norm(key) {
        return key.toLowerCase();
    }

    window.addEventListener('keydown', e => {
        const key = norm(e.key);

        if (controlled.has(key)) {
            e.preventDefault();
        }

        keys[key] = true;
    });

    window.addEventListener('keyup', e => {
        keys[norm(e.key)] = false;
    });

    window.addEventListener('blur', () => {
        clearAll();
    });

    function clearAll() {
        for (const key of Object.keys(keys)) {
            keys[key] = false;
        }
    }

    return {
        isDown(key) {
            return keys[norm(key)] === true;
        },

        press(key) {
            keys[norm(key)] = true;
        },

        release(key) {
            keys[norm(key)] = false;
        },

        clearAll
    };
}
