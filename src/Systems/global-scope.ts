import LoginPortal from "../Website/LoginSystem/login-portal.js";
import IdentityProviderPortal from "../Website/IdentityProvider/identity-portal.js";
import { Router } from 'express';
import AppDatabase from "./database.js";
import ResourcePortal from "../Website/IdentityProvider/resource-portal.js";
import apiRouter from '../Website/api-router.js';
import staticPortal from "../Website/static-portal.js";
import ReactPortal from "../Website/react-portal.js";
import ClientApiPortal from "../Website/client-api-portal.js";
import AppServer from '../Main/server.js';
import ApplicationStore from "../Website/Stores/ApplicationStore.js";
import AccountStore from "../Website/Stores/AccountStore.js";
import TokenStore from "../Website/Stores/TokenStore.js";
import { defaultErrorMiddleware, userErrorMiddleware } from "./error-senders.js";

export default class GlobalScope {
    public server: AppServer;
    public database: AppDatabase;

    public accountStore: AccountStore;
    public applicationStore: ApplicationStore;
    public tokenStore: TokenStore;

    public apiRouter: Router;
    public loginPortal: LoginPortal;
    public idProviderPortal: IdentityProviderPortal;
    public resourcePortal: ResourcePortal;
    public reactPortal: ReactPortal;
    public clientApiPortal: ClientApiPortal;

    public constructor(database: AppDatabase) {
        this.server = new AppServer(database);
        this.database = database;

        this.accountStore = new AccountStore(this.database, this.server.app);
        this.applicationStore = new ApplicationStore(this.database);
        this.tokenStore = new TokenStore(this.database);

        this.server.app.use(defaultErrorMiddleware());
        // route overrider
        staticPortal(this.server.app);

        this.apiRouter = apiRouter(this.server.app, this.database);
        this.idProviderPortal = new IdentityProviderPortal(this.apiRouter, this.tokenStore, this.applicationStore);
        this.resourcePortal = new ResourcePortal(this.apiRouter, this.accountStore, this.idProviderPortal);
        this.clientApiPortal = new ClientApiPortal(this.apiRouter, this.applicationStore);

        this.server.app.use(userErrorMiddleware(this));
        this.loginPortal = new LoginPortal(this.server.app, this.accountStore);
        this.reactPortal = new ReactPortal(this.server.app, this.applicationStore);
    }

    public static async init(): Promise<GlobalScope> {
        const database = new AppDatabase();
        await database.init();
        const obj = new GlobalScope(database);

        return obj;
    }

    public async shutdown(): Promise<void> {
        await this.server.stop();

        this.idProviderPortal.shutdown();
        await this.accountStore.shutdown();
        this.applicationStore.shutdown();
        this.tokenStore.shutdown();

        await this.database.shutdown();
    }
}
