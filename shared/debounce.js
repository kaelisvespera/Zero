export function debounceByKey(func, wait) {
    const timers = new Map();
    return (key, ...args) => {
        clearTimeout(timers.get(key));
        timers.set(key, setTimeout(() => {
            timers.delete(key);
            func(key, ...args);
        }, wait));
    };
}
