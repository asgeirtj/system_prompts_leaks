export const settingsProblems = (raw) => raw === undefined || raw === null || Array.isArray(raw) && !raw.length ? [] : ["settings: a widget has no settings. Leave the list empty, or out"];
