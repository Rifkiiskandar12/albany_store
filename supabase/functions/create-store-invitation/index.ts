import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateSecureToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing Authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { invitee_email, role } = await req.json();
    if (!invitee_email || !role) {
      return new Response(JSON.stringify({ error: 'invitee_email and role are required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const rawToken = generateSecureToken();
    const tokenHash = await sha256Hex(rawToken);

    const { data, error } = await supabase.rpc('create_store_invitation', {
      p_invitee_email: String(invitee_email).trim(),
      p_role: String(role).trim(),
      p_token_hash: tokenHash,
    });

    if (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const row = Array.isArray(data) ? data[0] : data;
    const appOrigin = Deno.env.get('APP_ORIGIN') ?? '';
    const invitationLink = appOrigin
      ? `${appOrigin}/accept-invitation?token=${rawToken}`
      : `/accept-invitation?token=${rawToken}`;

    let emailSent = false;
    const resendApiKey = Deno.env.get('RESEND_API_KEY');
    const resendFrom = Deno.env.get('RESEND_FROM_EMAIL');

    if (resendApiKey && resendFrom) {
      const emailRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: resendFrom,
          to: [String(invitee_email).trim()],
          subject: 'Undangan Bergabung ke Albany Store',
          html: `<p>Anda diundang sebagai <strong>${String(role)}</strong> di Albany Store. Tautan berlaku 1 jam:</p><p><a href="${invitationLink}">${invitationLink}</a></p>`,
        }),
      });
      emailSent = emailRes.ok;
    }

    return new Response(
      JSON.stringify({
        created_invitation_id: row?.created_invitation_id,
        invitation_expires_at: row?.invitation_expires_at,
        email_sent: emailSent,
        invitation_link: emailSent ? undefined : invitationLink,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch {
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
