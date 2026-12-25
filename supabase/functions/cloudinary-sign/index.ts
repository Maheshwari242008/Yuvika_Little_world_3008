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
    const url = Deno.env.get('SUPABASE_URL');
    const anon = Deno.env.get('SUPABASE_ANON_KEY');
    const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const cloud = Deno.env.get('CLOUDINARY_CLOUD_NAME');
    const apiKey = Deno.env.get('CLOUDINARY_API_KEY');
    const secret = Deno.env.get('CLOUDINARY_API_SECRET');
    if (!url || !anon || !service || !cloud || !apiKey || !secret) throw new Error('Server configuration is incomplete. Check Supabase and Cloudinary function secrets.');

    const userClient = createClient(url, anon, { global: { headers: { Authorization: auth } } });
    const { data: { user } } = await userClient.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const admin = createClient(url, service);
    const { data: allowed, error: adminError } = await admin.from('admin_users').select('user_id').eq('user_id', user.id).maybeSingle();
    if (adminError || !allowed) throw new Error('Not authorized');

    const body = await req.json().catch(() => ({}));
    const kind = body?.folder === 'profile' ? 'profile' : 'gallery';
    const publicId = `yuvika-${kind}-${crypto.randomUUID()}`;
    const folder = 'yuvika-memories';
    const timestamp = Math.floor(Date.now() / 1000);
    const params = { folder, public_id: publicId, timestamp: String(timestamp), type: 'upload' };
    const toSign = Object.keys(params).sort().map((key) => `${key}=${params[key as keyof typeof params]}`).join('&') + secret;
    const signature = createHash('sha1').update(toSign).digest('hex');

    return new Response(JSON.stringify({ cloud_name: cloud, api_key: apiKey, signature, timestamp, folder, public_id: publicId }), {
      headers: { ...cors, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Request failed' }), {
      status: 403, headers: { ...cors, 'Content-Type': 'application/json' },
    });
  }
});
