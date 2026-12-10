import crypto from 'node:crypto';
import * as readline from 'node:readline/promises';
import express from 'express';

const clientId = '123456789';
const clientSecret = 'abcdefghijklmnopqrstuvwxyz';
const scope = 'identify';

const redirectUri = 'http://127.0.0.1:1111/';
const state = crypto.randomInt(281474976710655).toString();

const server = express();

server.get('/', (req, res) => {
    res.send('Continue in terminal');
    setTimeout(() => continueTest(req.query));
});
const http = server.listen(1111);
const startUrl = `http://127.0.0.1:8080/api/oauth/authorize?response_type=code&client_id=${clientId}&scope=${scope}&state=${state}&redirect_uri=${encodeURI(redirectUri)}`;
console.info('Open following URL to start the test');
console.info(startUrl);

async function continueTest(authorizeData) {
    console.info('Processing response...');
    const responseCode = authorizeData.code;
    const responseState = authorizeData.state;

    if (state !== responseState) {
        console.error(`Invalid state - sent ${state}, received ${responseState}`);
    }
    if (!responseCode) {
        console.error('Code is undefined');
    }

    console.info('Exchanging code for token');
    let response = await fetch('http://127.0.0.1:8080/api/oauth/token', {
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
        },
        method: 'POST',
        body: new URLSearchParams({
            client_id: clientId,
            client_secret: clientSecret,
            grant_type: 'authorization_code',
            redirect_uri: redirectUri,
            code: responseCode,
        }),
    });
    console.info(`Response: ${response.status}`);
    const tokenResponse = await response.json();

    console.info(tokenResponse);
    console.info('Processing response...');

    if (tokenResponse.token_type !== 'Bearer') {
        console.error('Token type is not Bearer');
    }
    if (tokenResponse.scope !== scope) {
        console.error(`Invalid scope - requested ${scope}, got ${tokenResponse.scope}`);
    }
    if (!tokenResponse.access_token || tokenResponse.access_token.length == 0) {
        console.error('Missing access token');
    }
    if (tokenResponse.refresh_token && tokenResponse.refresh_token.length > 0) {
        console.info('Refresh token is present');
    }

    const accessResource = async () => {
        console.info('Accessing resource...');
        const response = await fetch('http://127.0.0.1:8080/api/user/app', {
            headers: {
                'Authorization': `${tokenResponse.token_type} ${tokenResponse.access_token}`,
            },
        });
        console.info(`Response: ${response.status}`);
        console.info(await response.json());
    };
    await accessResource();

    console.info('Revoking tokens...');
    response = await fetch('http://127.0.0.1:8080/api/oauth/token/revoke', {
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
        },
        method: 'POST',
        body: new URLSearchParams({
            client_id: clientId,
            client_secret: clientSecret,
            token: tokenResponse.access_token,
        }),
    });
    console.info(`Response: ${response.status}`);

    try {
        await accessResource();
    } catch {
    }

    http.close();
    http.closeAllConnections();
}
