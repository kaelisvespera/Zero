export function createSnapshotTasks() {
    const timers = new Set(), frames = new Set();
    let disposed = false;
    function delay(fn, ms) {
        if (disposed)
            return;
        const id = setTimeout(() => {
            timers.delete(id);
            fn();
        }, ms);
        timers.add(id);
        return id;
    }
    function frame(fn) {
        if (disposed)
            return;
        const id = requestAnimationFrame(time => {
            frames.delete(id);
            fn(time);
        });
        frames.add(id);
        return id;
    }
    function dispose() {
        disposed = true;
        for (const id of timers)
            clearTimeout(id);
        for (const id of frames)
            cancelAnimationFrame(id);
        timers.clear();
        frames.clear();
    }
    return { delay, frame, dispose, get disposed() { return disposed; } };
}
