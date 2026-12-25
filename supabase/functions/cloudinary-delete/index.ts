import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { createHash } from 'node:crypto';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405, headers: { ...cors, 'Content-Type': 'application/json' } });
  try {
    const auth = req.headers.get('Authorization');
    if (!auth) throw new Error('Missing authorization');
    const url = Deno.env.get('SUPABASE_URL')!;
    const anon = Deno.env.get('SUPABASE_ANON_KEY')!;
    const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const userClient = createClient(url, anon, { global: { headers: { Authorization: auth } } });
    const { data: { user } } = await userClient.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const admin = createClient(url, service);
    const { data: allowed } = await admin.from('admin_users').select('user_id').eq('user_id', user.id).maybeSingle();
    if (!allowed) throw new Error('Not authorized');

    const { public_id, resource_type } = await req.json();
    const kind = resource_type === 'video' ? 'video' : 'image'; // Cloudinary stores audio as "video"
    if (typeof public_id !== 'string' || !/^(yuvika-memories\/)?yuvika-(gallery|profile)-[a-f0-9-]+$/.test(public_id)) throw new Error('Invalid Cloudinary asset identifier');

    const cloud = Deno.env.get('CLOUDINARY_CLOUD_NAME')!;
    const apiKey = Deno.env.get('CLOUDINARY_API_KEY')!;
    const secret = Deno.env.get('CLOUDINARY_API_SECRET')!;
    const timestamp = Math.floor(Date.now() / 1000);
    const params = { invalidate: 'true', public_id, timestamp: String(timestamp), type: 'upload' };
    const toSign = Object.keys(params).sort().map((key) => `${key}=${params[key as keyof typeof params]}`).join('&') + secret;
    const signature = createHash('sha1').update(toSign).digest('hex');
    const form = new URLSearchParams({ public_id, timestamp: String(timestamp), invalidate: 'true', type: 'upload', api_key: apiKey, signature });
    const response = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/${kind}/destroy`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form });
    const result = await response.json();
    if (!response.ok || !['ok', 'not found'].includes(result.result)) throw new Error(result.error?.message || 'Cloudinary deletion failed');
    return new Response(JSON.stringify({ ok: true }), { headers: { ...cors, 'Content-Type': 'application/json' } });
  } catch (error) {
    console.error('DELETE FAILED:', error instanceof Error ? error.message : error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Request failed' }), { status: 403, headers: { ...cors, 'Content-Type': 'application/json' } });
  }
});
