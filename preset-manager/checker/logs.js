import { T as __xT } from "../../textTable.js?v=1.2.0";
import { escapeHtml } from "../../shared/ui/text.js?v=1.2.0";
export const checkLogs = {
    getLogs() {
        try {
            return JSON.parse(localStorage.getItem('zero_check_op_logs') || '[]');
        }
        catch (e) {
            return [];
        }
    },
    addLog(action, details) {
        const logs = this.getLogs();
        const now = new Date();
        const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
        logs.unshift({ time: timeStr, action, details });
        if (logs.length > 50)
            logs.pop();
        localStorage.setItem('zero_check_op_logs', JSON.stringify(logs));
        this.renderLogs();
    },
    clearLogs() {
        localStorage.setItem('zero_check_op_logs', '[]');
        this.renderLogs();
    },
    renderLogs() {
        const $list = $('#var-log-entries-list');
        if ($list.length === 0)
            return;
        const logs = this.getLogs();
        if (logs.length === 0) {
            $list.html(__xT("ayit9oo9ctSAm8E466ilBkWPeHkkCM_rcVXsbnSX54rp7ERmaBapDN4fYkB6m9M-Wd8x_1pU8WyOqcCpC75XcFx6IMTBiQR7_GPl_SmfJq7zWFF6xrDmAMLuf02f4x5DH9aY3zFFR3grjt8ioVqSvWet8OnJedvq3nVLTJiswd5DvUkgpwftirgcHQ1iCbcJ5fB1CtjM7O6dSLa4HAzFwSu7hNnuqk8dTK4qfPIpJdhtYi5_5hxwEFBOJPQ2w0Bh"));
            return;
        }
        const html = logs.map(l => `
            <div style="padding: 4px 6px; border-bottom: 1px dashed rgba(255,255,255,0.05); font-size: 11px; display: flex; gap: 6px; align-items: flex-start; color: var(--SmartThemeBodyColor);">
                <span style="opacity: 0.5; flex-shrink: 0; font-family: monospace;">[${escapeHtml(l.time)}]</span>
                <span style="color: var(--SmartThemeQuoteColor); font-weight: bold; flex-shrink: 0;">[${escapeHtml(l.action)}]</span>
                <span style="opacity: 0.9; flex: 1; word-break: break-all;">${escapeHtml(l.details)}</span>
            </div>
        `).join('');
        $list.html(html);
    },
};
