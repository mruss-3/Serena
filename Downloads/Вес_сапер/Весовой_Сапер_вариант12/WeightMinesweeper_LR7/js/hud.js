
const STATS_KEY = 'weightMinesweeperStats';

export function getStats() {
    try {
        const saved = localStorage.getItem(STATS_KEY);

        return saved
            ? JSON.parse(saved)
            : {
                wins: 0,
                explosions: 0,
                missions: 0
            };
    } catch (error) {
        console.error('Ошибка загрузки статистики:', error);

        return {
            wins: 0,
            explosions: 0,
            missions: 0
        };
    }
}

function saveStats(stats) {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));

    // Сообщаем странице, что статистика изменилась.
    window.dispatchEvent(new CustomEvent('stats:updated', {
        detail: stats
    }));
}

export function recordResult(result) {
    const stats = getStats();

    stats.missions++;

    if (result === 'win') {
        stats.wins++;
    }

    if (result === 'explosion') {
        stats.explosions++;
    }

    saveStats(stats);

    return stats;
}
