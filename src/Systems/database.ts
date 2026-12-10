import { Collection, Db, MongoClient } from 'mongodb';
import config from '../config.js';

export default class AppDatabase {
    public client: MongoClient;
    private db: Db;

    public constructor() {
        this.client = new MongoClient(AppDatabase.getConnectString(), { maxPoolSize: 500 });
        this.db = this.client.db();

        logger.info('Constructed AppDatabase');
    }

    public async init(): Promise<void> {
        logger.info('Initializing AppDatabase');
        await this.client.connect();
        logger.info('Initialized AppDatabase');
    }

    public async shutdown(): Promise<void> {
        try {
            await this.client.close();
        } catch {

        }
        logger.info('Shutdown AppDatabase');
    }

    private static getConnectString(): string {
        const dbPwd = process.env.MONGO_PASSWORD;
        if (!dbPwd || dbPwd.length < 15) {
            throw new Error('MONGO_PASSWORD is too short - expected 15 chars');
        }
        
        const cfg = config.database;
        return `mongodb://${cfg.user}:${encodeURIComponent(dbPwd)}@${cfg.host}:${cfg.port}/${cfg.database}`;
    }

    public collection(name: string): Collection {
        return this.db.collection(name);
    }
}

export { Collection };
