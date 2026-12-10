import Session, { SessionData, Store } from "express-session";
import createMemoryStore from 'memorystore';
import config from "../config.js";
import AppDatabase from "../Systems/database.js";
import MongoStore from "connect-mongo";

export default class HybridStore extends Store {
    private store: MongoStore;
    private memory: InstanceType<ReturnType<typeof createMemoryStore>>;

    public constructor(database: AppDatabase) {
        super();
        this.store = MongoStore.create({ client: database.client, ...config.session.store });

        const MemoryStore = createMemoryStore(Session);
        this.memory = new MemoryStore({
            noDisposeOnSet: true,
            ...config.session.storeCache,
        });
        this.memory.startInterval();
    }

    public close(): void {
        this.memory.stopInterval();
    }

    public get(sid: string, callback: (err: unknown, session?: SessionData | null) => void): void {
        this.memory.get(sid, (err: unknown, session?: SessionData | null) => {
            if (err != null || session != null) {
                callback(err, session);
                return;
            }

            this.store.get(sid, (err: unknown, session?: SessionData | null) => {
                if (session != null) {
                    this.memory.set(sid, session);
                }

                callback(err, session);
            });
        });
    }

    public set(sid: string, session: SessionData, callback?: (err?: unknown) => void): void {
        this.memory.set(sid, session, (err?: unknown) => {
            this.store.set(sid, session, (err2: unknown) => {
                if (callback == null) {
                    return;
                }
                if (err2 != null) {
                    callback(err2);
                } else {
                    callback(err);
                }
            });
        });
    }

    public destroy(sid: string, callback?: (err?: unknown) => void): void {
        this.memory.destroy(sid, (err: unknown) => {
            this.store.destroy(sid, (err2: unknown) => {
                if (callback == null) {
                    return;
                }
                if (err2 != null) {
                    callback(err2);
                } else {
                    callback(err);
                }
            });
        });
    }

    public touch(sid: string, session: SessionData, callback?: () => void): void {
        this.memory.touch(sid, session, () => {
            this.store.touch(sid, session, (_error: unknown) => {
                if (callback != null) {
                    callback();
                }
            });
        });
    }

    public all(callback: (err: unknown, obj?: SessionData[] | { [sid: string]: SessionData } | null) => void): void {
        this.store.all(callback);
    }

    public length(callback: (err: unknown, length?: number) => void): void {
        this.store.length(callback);
    }

    public clear(callback?: (err?: unknown) => void): void {
        this.memory.clear(() => {
            this.store.clear(callback);
        });
    }
}
