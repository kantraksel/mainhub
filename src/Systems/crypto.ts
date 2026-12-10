import crypto from 'crypto';

export function random(length: number): string {
    return crypto.randomBytes(length).toString('base64url');
}

export function fromBase64(text: string): Uint8Array {
    return Buffer.from(text, 'base64url');
}

export function toBase64(array: Uint8Array): string {
    return Buffer.from(array.buffer).toString('base64url');
}

export function compare(str1: string | undefined, str2: string | undefined): boolean {
    if (typeof(str1) !== 'string' || typeof(str2) !== 'string') {
        return false;
    }
    if (str1.length === 0 || str2.length === 0) {
        return false;
    }

    const arr1 = Buffer.from(str1);
    const arr2 = Buffer.from(str2);

    if (arr1.length != arr2.length) {
        crypto.timingSafeEqual(arr1, arr1);
        return false;
    }
    return crypto.timingSafeEqual(arr1, arr2);
}

export function createSecretKey(): Uint8Array {
    return crypto.generateKeySync('aes', { length: 256 }).export();
}

export function createNonce(): Uint8Array {
    return crypto.randomBytes(12);
}

export function encrypt(text: string, key: Uint8Array, nonce: Uint8Array): string | null {
    try {
        const cipher = crypto.createCipheriv('chacha20-poly1305', key, nonce, { authTagLength: 16 });
        return Buffer.concat([ cipher.update(text, 'utf-8'), cipher.final(), cipher.getAuthTag() ]).toString('base64url');
    } catch {
        return null;
    }
}

export function decrypt(cipher: string, key: Uint8Array, nonce: Uint8Array): string | null {
    try {
        const buff = Buffer.from(cipher, 'base64url');
        const decipher = crypto.createDecipheriv('chacha20-poly1305', key, nonce, { authTagLength: 16 });
        decipher.setAuthTag(buff.subarray(-16));
        return Buffer.concat([ decipher.update(buff.subarray(0, -16)), decipher.final() ]).toString('utf-8');
    } catch {
        return null;
    }
}

export const SECRET_KEY_SIZE = 256 / 8;
