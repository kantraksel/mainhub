import { Document, Filter } from 'mongodb';
import config from '../../config.js';
import AppDatabase, { Collection } from '../../Systems/database.js';
import BaseStore, { CacheStore } from './BaseStore.js';

export interface Application {
    id: string;
    secret: string;
    redirect_uri: string;
    name: string;
    login_url: string;
    id2: string;
}

export default class ApplicationStore extends BaseStore {
    private applications: Collection;
    private appCache: CacheStore<Application>;

    public constructor(db: AppDatabase) {
        super();
        this.applications = db.collection(config.collections.applications);
        this.appCache = new CacheStore();
    }

    public async getApplication(id: string): Promise<Application | null> {
        const app = this.appCache.get(id);
        if (app) {
            return app;
        }

        try {
            const app = await this.applications.findOne<Application>({ id });
            this.appCache.set(id, app);
            return app;
        } catch {
            return null;
        }
    }

    public async getApplications(query?: Filter<Document>): Promise<Application[] | null> {
        try {
            return await this.applications.find<Application>(query ?? {}).toArray();
        } catch {
            return null;
        }
    }

    protected cleanStore(): void {
        this.appCache.deleteExpired();
    }
}
