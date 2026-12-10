import config from '../../config.js';
import AppDatabase, { Collection } from '../../Systems/database.js';
import BaseStore, { CacheStore } from './BaseStore.js';

export interface TokenId {
    id: string;
    uid: string;
}

export interface Token {
    id: string;
    uid: string;
    accountId: number;
    scope: string;
    expires: number;
}

export default class TokenStore extends BaseStore {
    private codes: Collection;
    private tokens: Collection;
    private codeCache: CacheStore<Token>;
    private tokenCache: CacheStore<Token>;

    public constructor(db: AppDatabase) {
        super();
        const conf = config.identityProvider.collections;
        this.codes = db.collection(conf.code);
        this.tokens = db.collection(conf.token);
        this.codeCache = new CacheStore();
        this.tokenCache = new CacheStore();
    }

    public async addCode(obj: Token): Promise<void> {
        this.codeCache.set(`${obj.id}-${obj.uid}`, obj);
        await this.codes.insertOne(obj);
    }

    public async getDeleteCode(tid: TokenId): Promise<Token | null> {
        const key = `${tid.id}-${tid.uid}`;
        const token = this.codeCache.get(key);
        if (token) {
            await this.deleteCode(tid);
            return token;
        }

        try {
            const token = await this.codes.findOneAndDelete({ id: tid.id, uid: tid.uid });
            return token as Token | null;
        } catch {
            return null;
        }
    }

    public async deleteCode(tid: TokenId): Promise<void> {
        await this.codes.deleteOne({ id: tid.id, uid: tid.uid });
        this.codeCache.delete(`${tid.id}-${tid.uid}`);
    }

    public async addToken(obj: Token): Promise<void> {
        this.tokenCache.set(`${obj.id}-${obj.uid}`, obj);
        await this.tokens.insertOne(obj);
    }

    public async getToken(tid: TokenId): Promise<Token | null> {
        const key = `${tid.id}-${tid.uid}`;
        const token = this.tokenCache.get(key);
        if (token) {
            return token;
        }

        try {
            const token = await this.tokens.findOne<Token>({ id: tid.id, uid: tid.uid });
            this.tokenCache.set(key, token);
            return token;
        } catch {
            return null;
        }
    }

    public async deleteToken(tid: TokenId): Promise<void> {
        await this.tokens.deleteOne({ id: tid.id, uid: tid.uid });
        this.tokenCache.delete(`${tid.id}-${tid.uid}`);
    }

    public async updateToken(obj: Token): Promise<void> {
        await this.tokens.replaceOne({ id: obj.id, uid: obj.uid }, obj);
    }

    public async deleteExpiredTokens(): Promise<void> {
        const now = Date.now() / 1000;
        const dbQuery = Promise.all([
            this.deleteExpiredCodes(now),
            this.deleteExpiredAccessTokens(now),
        ]);

        const func = (value: Token, key: string, map: CacheStore<Token>): void => {
            if (value.expires <= now) {
                map.delete(key);
            }
        };

        this.codeCache.forEach(func);
        this.tokenCache.forEach(func);

        await dbQuery;
    }

    private async deleteExpiredCodes(expires: number): Promise<void> {
        try {
            await this.codes.deleteMany({ expires: { $lte: expires } });
        } catch {
        }
    }

    private async deleteExpiredAccessTokens(expires: number): Promise<void> {
        try {
            await this.tokens.deleteMany({ expires: { $lte: expires } });
        } catch {
        }
    }

    protected cleanStore(): void {
        const now = Date.now();

        this.codeCache.deleteExpired(now);
        this.tokenCache.deleteExpired(now);
    }
}
