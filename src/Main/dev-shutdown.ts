declare global {
    var shutdownDebug: () => void;
}

let createDebugShutdown: (stop: (s: NodeJS.Signals) => void) => void;

if (process.env.NODE_ENV === 'development' || process.env.NODE_ENV == null) {
    const { default: logShutdown } = await import('why-is-node-running');
    
    createDebugShutdown = (stop: (s: NodeJS.Signals) => void) => {
        global.shutdownDebug = () => {
            stop('SIGTERM');
            setTimeout(logShutdown, 3000);
        };
        console.info('Development environment - "shutdownDebug()" in debug console is available');
    };
} else {
    createDebugShutdown = () => {};
}

export default createDebugShutdown;
