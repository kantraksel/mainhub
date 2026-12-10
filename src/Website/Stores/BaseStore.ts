import config from "../../config.js";

export interface CacheObject<T> {
    expiration: number;
    object: T;
}

export class BaseCacheStore<K, V> {
    protected map: Map<K, CacheObject<V>>;
    protected ttl: number;

    public constructor(ttl?: number) {
        this.map = new Map();
        this.ttl = ttl || config.storeCache.ttl;
    }

    public clear(): void {
        this.map.clear();
    }

    public set(key: K, value?: V | null): void {
        if (!value) {
            return;
        }
        this.map.set(key, { expiration: Date.now(), object: value });
    }

    public get(key: K, touch?: true): V | null {
        const obj = this.map.get(key);
        if (!obj) {
            return null;
        }

        if (touch) {
            obj.expiration = Date.now();
        }
        return obj.object;
    }

    public delete(key: K): boolean {
        return this.map.delete(key);
    }

    public deleteExpired(now?: number): void {
        now ??= Date.now();
        now -= this.ttl;
        this.map.forEach((value: CacheObject<V>, key: K) => {
            if (value.expiration <= now) {
                this.map.delete(key);
            }
        });
    }

    public forEach(callbackfn: (value: V, key: K, map: BaseCacheStore<K, V>) => void): void {
        this.map.forEach((value: CacheObject<V>, key: K) => {
            callbackfn(value.object, key, this);
        });
    }

    public touch(key: K): void {
        const obj = this.map.get(key);
        if (obj) {
            obj.expiration = Date.now();
        }
    }
}

export class CacheStore<V> extends BaseCacheStore<string, V> {
    public constructor(ttl?: number) {
        super(ttl);
    }
};

export default class BaseStore {
    protected task: NodeJS.Timeout;

    public constructor(checkTTL?: number) {
        checkTTL ??= config.storeCache.checkTTL;

        this.task = setInterval(() => {
            this.cleanStore();
        }, checkTTL);
    }

    public shutdown(): void {
        clearInterval(this.task);
    }

    protected cleanStore(): void {
        logger.warn('Unused cleanStore()');
    }
}
