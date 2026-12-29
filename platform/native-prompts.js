export function bindNativePrompts() {
    $('body').off('.zero-input').on('keydown.zero-input keyup.zero-input keypress.zero-input input.zero-input', '#zero-preset-manager-panel input, #zero-preset-manager-panel textarea, #zero-overview-sheet input, #zero-overview-sheet textarea, #zero-quick-editor input, #zero-quick-editor textarea', function (e) {
        e.stopPropagation();
    });
    $('body').off('change.zero-native-prompt-toggle').on('change.zero-native-prompt-toggle', '#openai_completion_prompts input[type="checkbox"]', function () {
        const cb = this;
        const enabled = cb.checked;
        const $el = $(cb);
        const $promptContainer = $el.closest('.completion_prompt, [data-id], .prompt-entry, .prompt_entry, [data-prompt-id]');
        try {
            const ctx = SillyTavern.getContext();
            const pm = ctx.getPresetManager ? ctx.getPresetManager('openai') : null;
            const presetName = pm ? pm.getSelectedPresetName() : '';
            if (!presetName) {
                import("../core/regex/sync.js?v=1.2.0").then(m => m.syncBoundRegexOnPromptToggle(null)).catch(() => { });
                return;
            }
            const presetObj = pm.getCompletionPresetByName(presetName);
            if (!presetObj || !Array.isArray(presetObj.prompts)) {
                import("../core/regex/sync.js?v=1.2.0").then(m => m.syncBoundRegexOnPromptToggle(null)).catch(() => { });
                return;
            }
            let promptId = $el.closest('[data-id]').data('id') ||
                $promptContainer.data('id') ||
                $promptContainer.attr('data-id') ||
                $promptContainer.data('prompt-id') ||
                $promptContainer.attr('data-prompt-id');
            if (!promptId) {
                const promptName = $promptContainer.find('.prompt-name, .name, label, span, h4').first().text().trim();
                const matched = presetObj.prompts.find(p => p.name === promptName || p.identifier === promptName);
                if (matched)
                    promptId = matched.identifier;
            }
            if (promptId) {
                import("../qr-snapshot/state.js?v=1.2.0").then(({ resolvePromptConstraints, PresetManager }) => {
                    const resolvedMap = resolvePromptConstraints(presetName, new Map([[promptId, enabled]]), presetObj.prompts);
                    if (resolvedMap.size > 1) {
                        PresetManager.batchToggleMap(resolvedMap).catch(() => { });
                    }
                    else {
                        import("../core/regex/sync.js?v=1.2.0").then(m => m.syncBoundRegexOnPromptToggle(resolvedMap, presetName)).catch(() => { });
                    }
                }).catch(() => {
                    import("../core/regex/sync.js?v=1.2.0").then(m => m.syncBoundRegexOnPromptToggle(null, presetName)).catch(() => { });
                });
            }
            else {
                import("../core/regex/sync.js?v=1.2.0").then(m => m.syncBoundRegexOnPromptToggle(null, presetName)).catch(() => { });
            }
        }
        catch (e) {
            import("../core/regex/sync.js?v=1.2.0").then(m => m.syncBoundRegexOnPromptToggle(null)).catch(() => { });
        }
    });
}
