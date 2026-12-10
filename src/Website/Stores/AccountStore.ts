import { Session } from "express-session";
import AppDatabase, { Collection } from "../../Systems/database.js";
import BaseStore, { BaseCacheStore } from "./BaseStore.js";
import { NextFunction, Request, Response, Router } from "express";
import config from "../../config.js";

export interface AccountSession {
    id: string;
}

export interface Account {
    id: number;
    eid: string;
    name: string;
    createTime: number;
    connections: Map<string, string>;
    sessions: Map<string, AccountSession>;
}

interface FlatAccount {
    id: number;
    eid: string;
    name: string;
    createTime: number;
    connections: Record<string, string>;
    sessions: Record<string, AccountSession>;
}

function convertFlatToAccountInplace(flat: Partial<FlatAccount> | null): Account | null {
    if (!flat) {
        return null;
    }
    const account = flat as unknown as Account;

    if (!flat.connections)
        account.connections = new Map<string, string>();
    else {
        const connections = new Map<string, string>();
        for (const [key, value] of Object.entries(flat.connections)) {
            connections.set(key, value);
        }
        account.connections = connections;
    }

    if (!flat.sessions)
        account.sessions = new Map<string, AccountSession>();
    else {
        const sessions = new Map<string, AccountSession>();
        for (const [key, value] of Object.entries(flat.sessions)) {
            sessions.set(key, value);
        }
        account.sessions = sessions;
    }

    return account;
}

function convertAccountToFlat(account: Account): FlatAccount {
    const flat: FlatAccount = {
        id: account.id,
        eid: account.eid,
        name: account.name,
        createTime: account.createTime,
        connections: {},
        sessions: {},
    };

    account.connections.forEach((value: string, key: string) => {
        flat.connections[key] = value;
    });

    account.sessions.forEach((value: AccountSession, key: string) => {
        flat.sessions[key] = value;
    });

    return flat;
}

export interface AppConnection {
    id: number;
    connId: string;
}

export default class AccountStore extends BaseStore {
    private accounts: Collection;
    private cache: BaseCacheStore<number, Account>;
    private cacheLocks: Map<number, Promise<Account | null>>;
    private eidCache: Map<string, WeakRef<Account>>;
    private eidLocks: Map<string, Promise<Account | null>>;
    private dirtyAccounts: Set<Account>;
    private dirtyWorker: NodeJS.Timeout;

    public constructor(db: AppDatabase, app: Router) {
        super(config.accountCache.checkTTL);
        this.accounts = db.collection(config.collections.accounts);
        this.cache = new BaseCacheStore(config.accountCache.ttl);
        this.cacheLocks = new Map;
        this.eidCache = new Map;
        this.eidLocks = new Map;
        this.dirtyAccounts = new Set;

        this.dirtyWorker = setInterval(async () => {
            await this.commitDirty();
        }, config.accountCache.checkDirty);

        app.use(this.middleware());
    }

    public async shutdown(): Promise<void> {
        super.shutdown();
        clearInterval(this.dirtyWorker);
        await this.commitAll();
    }

    protected cleanStore(): void {
        this.cache.deleteExpired();

        this.eidCache.forEach((value: WeakRef<Account>, key: string, map: Map<string, WeakRef<Account>>) => {
            if (!value.deref()) {
                map.delete(key);
            }
        });
    }

    private async commitAll(): Promise<void> {
        const requests = new Array<Promise<boolean>>();
        this.cache.forEach((value: Account) => {
            const promise = this.updateAccount(value);
            requests.push(promise);
        });
        await Promise.allSettled(requests);
    }

    private async commitDirty(): Promise<void> {
        const requests = new Array<Promise<boolean>>();
        this.dirtyAccounts.forEach((value: Account) => {
            const promise = this.updateAccount(value);
            requests.push(promise);
        });
        this.dirtyAccounts.clear();
        await Promise.allSettled(requests);
    }

    public async login(session: Session, eid: string): Promise<boolean> {
        const account = await this.getByEid(eid);
        if (!account) {
            return false;
        }

        account.sessions.set(session.id, { id: session.id });
        session.ACCOUNT_ID = account.id;
        session.ACCOUNT = account;

        // touched by this.get()
        this.dirtyAccounts.add(account);
        return true;
    }

    public logout(session: Session): boolean {
        const account = session.ACCOUNT;
        if (!account) {
            return false;
        }

        account.sessions.delete(session.id);
        session.ACCOUNT = null;
        session.ACCOUNT_ID = null;

        this.cache.touch(account.id);
        this.dirtyAccounts.add(account);
        return true;
    }

    private middleware(): (req: Request, res: Response, next: NextFunction) => void {
        const injectAccount = (session: Session, next: () => void): void => {
            if (!session.ACCOUNT_ID) {
                session.ACCOUNT_ID = null;
                session.ACCOUNT = null;
                next();
                return;
            }

            this.getById(session.ACCOUNT_ID).then((value: Account | null) => {
                if (value) {
                    if (value.sessions.has(session.id)) {
                        session.ACCOUNT = value;
                    } else {
                        session.ACCOUNT_ID = null;
                    }
                } else {
                    session.ACCOUNT_ID = null;
                }
                next();
            }, (_reason: unknown) => {
                next();
            });
        };

        const saveAccount = (session: Session): void => {
            session.ACCOUNT = null;
        };

        return (req: Request, _res: Response, next: NextFunction) => {
            const _session = req.session;
            
            const _save = _session.save;
            _session.save = (callback?: (err: unknown) => void): Session => {
                saveAccount(_session);
                _save.call(_session, callback);
                return _session;
            };

            const _reload = _session.reload;
            _session.reload = (callback: (err?: unknown) => void): Session => {
                _reload.call(_session, (err: unknown) => {
                    if (err) {
                        callback(err);
                    } else {
                        injectAccount(_session, callback);
                    }
                });
                return _session;
            };

            injectAccount(_session, next);
        };
    }

    private async getById(id: number): Promise<Account | null> {
        const acc = this.cache.get(id);
        if (acc) {
            return acc;
        }

        let promise = this.cacheLocks.get(id);
        if (!promise) {
            promise = this.getByIdLocked(id);
            this.cacheLocks.set(id, promise);
        }
        return await promise;
    }

    private async getByIdLocked(id: number): Promise<Account | null> {
        try {
            const acc = await this.getAccountById(id);
            if (acc) {
                const acc2 = this.cache.get(id, true);
                if (acc2) {
                    // already got by other request
                    return acc2;
                } else {
                    this.cache.set(id, acc);
                    this.eidCache.set(acc.eid, new WeakRef(acc));
                    return acc;
                }
            }
            return null;
        } catch {
            return null;
        } finally {
            this.cacheLocks.delete(id);
        }
    }

    private async getByEid(eid: string): Promise<Account | null> {
        const entry = this.eidCache.get(eid);
        if (entry) {
            const acc = entry.deref();
            if (acc) {
                return acc;
            }
        }

        let promise = this.eidLocks.get(eid);
        if (!promise) {
            promise = this.getByEidLocked(eid);
            this.eidLocks.set(eid, promise);
        }
        return await promise;
    }

    private async getByEidLocked(eid: string): Promise<Account | null> {
        try {
            const acc = await this.getAccountByEid(eid);
            if (acc) {
                const acc2 = this.cache.get(acc.id, true);
                if (acc2) {
                    // already got by other request
                    return acc2;
                } else {
                    this.cache.set(acc.id, acc);
                    this.eidCache.set(eid, new WeakRef(acc));
                    return acc;
                }
            }
            return null;
        } catch {
            return null;
        } finally {
            this.eidLocks.delete(eid);
        }
    }

    public getAccount(id: number): Promise<Account | null> {
        return this.getById(id);
    }

    private async getAccountByEid(eid: string): Promise<Account | null> {
        try {
            const account = await this.accounts.findOne<FlatAccount>({ eid });
            return convertFlatToAccountInplace(account);
        } catch {
            return null;
        }
    }

    private async getAccountById(id: number): Promise<Account | null> {
        try {
            const account = await this.accounts.findOne<FlatAccount>({ id });
            return convertFlatToAccountInplace(account);
        } catch {
            return null;
        }
    }

    private async updateAccount(account: Account): Promise<boolean> {
        try {
            const flat = convertAccountToFlat(account);
            await this.accounts.replaceOne({ id: account.id }, flat);
            return true;
        } catch {
            return false;
        }
    }
}
