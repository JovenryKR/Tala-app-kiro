import { readFileSync } from 'node:fs';
import path from 'node:path';
import { asSystem } from '../src/server/db.ts';
import { hashPassword } from '../src/server/identity.ts';
import { Kinds } from '../src/server/schema.ts';
import { baseConfig } from './base-config.ts';

export const accounts = JSON.parse(readFileSync(path.join(import.meta.dirname, 'demo-accounts.json'), 'utf8'));
const START = new Date('2025-01-01T00:00:00+08:00');

/** Loads the starting configuration once. Services stay off unless `demo` is set. */
/** `everyOffice` lets other offices sign in too, which the settings still allow. The tests cover both ways. */
export async function seedConfig(demo: boolean, everyOffice = process.env.TUGON_EVERY_OFFICE === '1') {
  await asSystem(new Date(), async tx => {
    if ((await tx.one('select 1 from config_revisions limit 1'))) return;
    for (const c of baseConfig) {
      const payload = c.kind === 'service' ? { ...c.payload, enabled: demo } : c.kind === 'policy' && everyOffice ? { ...c.payload, signInOffices: undefined } : c.payload;
      await tx.q(`insert into config_revisions(kind,key,revision,status,payload,effective_from,reason,created_at,published_at) values($1,$2,1,'published',$3,$4,$5,$4,$6)`,
        [c.kind, c.key, JSON.stringify((Kinds[c.kind] as any).parse(payload)), START, 'Starting configuration. Not approved by the office.', tx.now]);
    }
  });
}
export async function seedPeople() {
  await asSystem(new Date(), async tx => {
    if (await tx.one('select 1 from users limit 1')) throw new Error('This database already has people. The demo seed runs only on an empty database.');
    const office = new Map<string, string>(), hash = hashPassword(accounts.password);
    for (const o of accounts.offices) office.set(o.key, (await tx.one('insert into offices(key,name,kind,has_accounts) values($1,$2,$3,$4) returning id', [o.key, o.name, o.kind, o.accounts]))!.id);
    for (const a of [...accounts.accounts, ...accounts.signatoriesWithoutAccounts]) {
      const u = await tx.one('insert into users(username,display_name,password_hash,can_login) values($1,$2,$3,$4) returning id', [a.username ?? null, a.name, a.username ? hash : null, !!a.username]);
      await tx.q(`insert into appointments(user_id,office_id,position_key,valid_from,reason,created_at) values($1,$2,$3,'2025-01-01','Demo appointment',$4)`, [u!.id, office.get(a.office), a.position, START]);
    }
  });
}
