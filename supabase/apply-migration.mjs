import fs from 'node:fs/promises';
import pg from 'pg';
let envText='';
try{envText=await fs.readFile('.env.local','utf8')}catch{}
const env=Object.fromEntries(envText.split(/\r?\n/).map(l=>l.trim().match(/^([A-Za-z_][\w]*)\s*=\s*(.*)$/)).filter(Boolean).map(m=>[m[1],m[2].replace(/^['\"]|['\"]$/g,'')]));
const connectionString=process.env.SHOP_DATABASE_URL||env.SHOP_DATABASE_URL;
if(!connectionString)throw new Error('Set SHOP_DATABASE_URL for a dedicated Shabik W Labeek Supabase project. DATABASE_URL and other project credentials are intentionally ignored.');
const client=new pg.Client({connectionString,ssl:{rejectUnauthorized:true},connectionTimeoutMillis:12000});
try{await client.connect();const result=await client.query("select table_schema,table_name from information_schema.tables where table_schema='public' and table_type='BASE TABLE'");if(result.rows.length)throw new Error('Target public schema is not empty. No migration was applied. Use a new, dedicated Supabase project.');await client.query('begin');try{await client.query(await fs.readFile('supabase/migrations/202612030001_initial_store.sql','utf8'));await client.query('commit');console.log('Migration applied successfully.')}catch(error){await client.query('rollback');throw error}}finally{await client.end()}
