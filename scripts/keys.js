import { generateKeySync, randomBytes } from "crypto";

function generateKey() {
    return generateKeySync('aes', { length: 256 }).export().toString('base64url');
}

function generateSessionSecret() {
    return randomBytes(33).toString('base64url');
}

console.log(`SESSION_SECRET="${generateSessionSecret()}"`);
console.log(`IP_CODE_SECRET="${generateKey()}"`);
console.log(`IP_ACCESS_SECRET="${generateKey()}"`);
console.log(`IP_REFRESH_SECRET="${generateKey()}"`);
