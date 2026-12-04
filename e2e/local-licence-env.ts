// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 HULO Global Limited
/**
 * Imported FIRST by the e2e specs: the licence SDK reads these at module load.
 * Points every licence-server call (evaluation, heartbeat, revocation) at a
 * local stub so a test run never talks to the live HULO licence server.
 */
import { createSign, generateKeyPairSync } from 'crypto';
import * as http from 'http';

export const LICENCE_STUB_PORT = Number(process.env.GEO_LICENCE_STUB_PORT || 3469);
const base = `http://127.0.0.1:${LICENCE_STUB_PORT}`;
process.env.HULO_LICENCE_EVAL_URL = `${base}/licence/eval/register`;
process.env.HULO_LICENCE_HEARTBEAT_URL = `${base}/licence/heartbeat`;
process.env.HULO_LICENCE_REVOCATION_URL = `${base}/licence/revoked.json`;
process.env.HULO_HEARTBEAT_DISABLED = 'true';

// The SDK only trusts signed, nonce-bound evaluation answers (0.15.8+). The stub
// signs with its own key; specs point the plugin's EvaluationClient at it with
// trustLicenceStub().
const stubKeys = generateKeyPairSync('rsa', { modulusLength: 2048 });
export const EVAL_STUB_PUBLIC_KEY = stubKeys.publicKey.export({ type: 'spki', format: 'pem' }) as string;

/** Make an EvaluationClient accept the stub's signature (tests only). */
export function trustLicenceStub(client: any): void {
    if (client?.opts) client.opts.publicKey = EVAL_STUB_PUBLIC_KEY;
}

function evalAnswer(body: any, active: boolean) {
    const now = Math.floor(Date.now() / 1000);
    const payload = {
        typ: 'hulo-eval', plugin: body?.plugin, site: null, instanceId: body?.instanceId, nonce: body?.nonce,
        status: active ? 'eval' : 'expired', startedAt: now - 4 * 86400, endsAt: active ? now + 10 * 86400 : now - 86400, iat: now,
    };
    const input = 'hulo-eval.v1.' + Buffer.from(JSON.stringify(payload)).toString('base64url');
    const signer = createSign('RSA-SHA256');
    signer.update(input);
    signer.end();
    return { status: payload.status, daysRemaining: active ? 10 : 0, token: `${input}.${signer.sign(stubKeys.privateKey).toString('base64url')}` };
}

/** Start the stub. `evalActive` decides what /eval/register answers. */
export function startLicenceStub(evalActive: boolean): Promise<http.Server> {
    const srv = http.createServer((req, res) => {
        res.setHeader('content-type', 'application/json');
        if (req.url?.startsWith('/licence/eval/register')) {
            let raw = '';
            req.on('data', c => { raw += c; });
            req.on('end', () => {
                let body: any = null;
                try { body = JSON.parse(raw); } catch { /* bad request: answer anyway */ }
                res.end(JSON.stringify(evalAnswer(body, evalActive)));
            });
            return;
        }
        if (req.url?.startsWith('/licence/revoked.json')) return res.end(JSON.stringify({ revoked: [] }));
        res.statusCode = 404;
        res.end('{}');
    });
    return new Promise(resolve => srv.listen(LICENCE_STUB_PORT, '127.0.0.1', () => resolve(srv)));
}
