export default {
    logs: {
        format: '[:date[iso]] :remote-addr ":sessionId" ":method :url" :status :res[content-length] :response-time ":user-agent"',
        accessFile: 'logs/access.log',
        errorFile: 'logs/error.log',
        fileRotateInterval: '30d',
        runtimeFile: 'logs/runtime.log',  
    },
    frontend: {
        staticEnabled: true,
        static: 'html/static',
        ejs: 'html/ejs',
        react: 'html/react/dist/assets',
        reactManifest: 'html/react/dist/.vite/manifest.json',
    },

    server: {
        ip: '127.0.0.1', //PROD: change
        port: 8080, //PROD: change
        friendlyHost: 'http://127.0.0.1:8080', //used only when proxy is disabled
    },
    // nginx/proxy_pass should pass full path
    // site wont load at all if proxy is misconfigured
    // static react site should use the path as well
    // (vite.config.ts/base)
    proxy: {
        // proxyEnable values: false | 'loopback'
        enable: false, //PROD: change
        path: '/example/proxy',  //PROD: change
        host: 'https://example.com', //PROD: change
    },

    session: {
        cookie: 'mainhub-session', //PROD: change
        secure: false, //PROD: change
        maxAge: 1000 * 3600 * 24 * 14, // 14 days
        store: {
            collectionName: 'sessions', //PROD: change
            dbName: 'mainhub', //PROD: change
            ttl:  3600 * 24 * 14, // 14 days
            autoRemove: 'native',
            autoRemoveInterval: 60 * 24, // 1 day
        },
        storeCache: {
            checkPeriod: 1000 * 60 * 60, // 1 hour
            ttl: 1000 * 3600 * 24, // 1 day
        },
    },
    database: {
        host: '127.0.0.1', //PROD: change
        port: 27017, //PROD: change
        user: 'mainhub', //PROD: change
        database: 'mainhub', //PROD: change
    },

    whitelistedIp: '127.0.0.1',
    apiLimits: {
        errorLimiter: {
            dbName: 'mainhub', //PROD: change
            keyPrefix: 'limit_api_errors',
            points: 400, //1/3 of access limit
            duration: 60,
            blockDuration: 60 * 60 * 24 * 14,
        },
        accessLimiter: {
            dbName: 'mainhub', //PROD: change
            keyPrefix: 'limit_api_access',
            points: 20,
            duration: 1,
            blockDuration: 10,
        },
        endpointLimiter: {
            points: 1200,
            duration: 60,
        },
    },
    globalLimits: {
        errorLimiter: {
            dbName: 'mainhub', //PROD: change
            keyPrefix: 'limit_global_errors',
            points: 2000, //1/3 of access limit
            duration: 60,
            blockDuration: 60 * 60 * 24 * 14,
        },
        accessLimiter: {
            dbName: 'mainhub', //PROD: change
            keyPrefix: 'limit_global_access',
            points: 100,
            duration: 1,
            blockDuration: 10,
        },
    },
    storeCache: {
        checkTTL: 1000 * 60 * 60, // 1 hour
        ttl: 1000 * 3600 * 24, // 1 day
    },
    accountCache: {
        checkTTL: 1000 * 60 * 60, // 1 hour
        ttl: 1000 * 3600 * 24, // 1 day
        checkDirty: 1000 * 60 * 30, // 30 min
    },

    discord: {
        id: 'XXX', //PROD: change
        authorizeLimit: {
            points: 600,
            duration: 60,
        },
    },

    identityProvider: {
        codeExpiresIn: 300, // 5 min
        tokenExpiresIn: 86400, // 24 hour

        checkInterval: 1000 * 3600, // 1 hour

        collections: {
            code: 'ip_code',
            token: 'ip_token',
        },
    },
    collections: {
        accounts: 'accounts',
        applications: 'applications',
    },

    // helmet adjustments
    helmet: {
        contentSecurityPolicy: {
            directives: {
                "img-src": ["'self'", "data:", "*.wikimedia.org"],
            },
        },
    },
} as const;
