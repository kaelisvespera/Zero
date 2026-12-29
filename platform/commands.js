import { T as __xT } from "../textTable.js?v=1.2.0";
import { panels } from "./runtime.js?v=1.2.0";
export async function registerZeroSlashCommands() {
    try {
        const ctx = SillyTavern.getContext();
        let SlashCommand = null;
        let SlashCommandParser = null;
        if (ctx.SlashCommand && ctx.SlashCommandParser) {
            SlashCommand = ctx.SlashCommand;
            SlashCommandParser = ctx.SlashCommandParser;
        }
        else {
            const scModule = await import("../../../../slash-commands/SlashCommand.js");
            const scpModule = await import("../../../../slash-commands/SlashCommandParser.js");
            SlashCommand = scModule.SlashCommand;
            SlashCommandParser = scpModule.SlashCommandParser;
        }
        if (!SlashCommand || !SlashCommandParser)
            return;
        SlashCommandParser.addCommandObject(SlashCommand.fromProps({
            name: 'zero-snapshot',
            aliases: ['zero-qr', 'zerosnapshot', 'zero-snapshots'],
            helpString: __xT("yaVVh0xsZl7Lp9cdtmSneNR1oMU_jw7Sol1nzO16cdMiH2"),
            callback: () => {
                panels.toggleUI();
                return '';
            },
        }));
        SlashCommandParser.addCommandObject(SlashCommand.fromProps({
            name: 'zero-preset',
            aliases: ['zero-presets', 'zeropreset', 'zero-preset-manager'],
            helpString: __xT("07XXTC8ACYCU6JcI5ObY7_O35Vdg4MIM9ZELTK"),
            callback: async () => {
                await panels.showPanel();
                return '';
            },
        }));
        SlashCommandParser.addCommandObject(SlashCommand.fromProps({
            name: 'zero-reload',
            aliases: ['zero-hot-reload', 'zeroreload', 'zero-refresh'],
            helpString: __xT("tJ-lD-tAhIc74trqs7nFQBky3-uU7wd60IiXo6_51PITRDhMBrTfzz4ynQr"),
            callback: async () => {
                if (typeof window.Zero?.reload === 'function') {
                    await window.Zero.reload();
                }
                return '';
            },
        }));
        SlashCommandParser.addCommandObject(SlashCommand.fromProps({
            name: 'zero-stream',
            aliases: ['zerostream', 'zero-streaming'],
            helpString: __xT("4N4-RBq2hhpm4GzpL9Hk21EI8hSvPKVca4eiugtSbJasOHDW94izz24j9Bs_f51kWQgnk4hqTs4w-LwSrnCf6Rk3l22caCel"),
            callback: async (args) => {
                const rawArg = typeof args === 'string' ? args : (args?.unnamed || '');
                const arg = String(rawArg).trim().toLowerCase();
                let target = undefined;
                if (arg === 'on' || arg === 'true' || arg === '1' || arg === __xT("0NIjW2"))
                    target = true;
                else if (arg === 'off' || arg === 'false' || arg === '0' || arg === __xT("rRFqj0"))
                    target = false;
                const res = await panels.StreamManager.setStreamEnabled(target);
                return res ? __xT("vsls-Seu5yqrEikPcw0") : __xT("vsls-Seu5yqrE3fi1kh");
            },
        }));
        console.log('[Zero] Slash commands /zero-snapshot, /zero-preset, /zero-reload and /zero-stream registered successfully');
    }
    catch (e) {
        console.warn('[Zero] Failed to register slash commands:', e);
    }
}
