declare global {
    var serverMeta: Record<string, unknown>;
}

function loadServerInfo() {
    const e = document.getElementById('server-info');
    if (e) {
        globalThis.serverMeta = JSON.parse(e.textContent);
    } else {
        globalThis.serverMeta = {};
    }
}

export function getMetaValue(prop: string) {
    if (!globalThis.serverMeta) {
        loadServerInfo();
    }

    const value = globalThis.serverMeta[prop];
    return typeof value === 'string' ? value : null;
}

export function getMetaObject<T>(prop: string) {
    if (!globalThis.serverMeta) {
        loadServerInfo();
    }

    const value = globalThis.serverMeta[prop];
    return typeof value === 'object' ? value as T : null;
}
