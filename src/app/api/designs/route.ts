import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAuthContext } from '@/lib/auth/roles';
import { PARAMETER_PRODUCTS } from '@/lib/catalogue/divisions';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx.userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('saved_designs')
    .select('*')
    .eq('user_id', ctx.userId)
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ designs: data });
}

export async function POST(request: Request) {
  const ctx = await getAuthContext();
  if (!ctx.userId) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  }

  const body = await request.json();
  const { productId, name, config, canvasState, uploadedFilePath } = body;

  if (!productId || !name || !config) {
    return NextResponse.json(
      { error: 'Missing required fields: productId, name, config' },
      { status: 400 }
    );
  }

  const supabase = await createClient();

  // Resolve non-UUID product identifiers (e.g. "prod-mtb-01") to Supabase products.id UUID
  let resolvedProductId = productId;
  if (!UUID_RE.test(productId)) {
    const localProduct = PARAMETER_PRODUCTS.find(
      (p) => p.id === productId || p.slug === productId
    );
    if (!localProduct) {
      return NextResponse.json({ error: 'Invalid product' }, { status: 400 });
    }

    const { data: existing } = await supabase
      .from('products')
      .select('id')
      .eq('slug', localProduct.slug)
      .single();

    if (existing?.id) {
      resolvedProductId = existing.id;
    } else {
      const admin = createAdminClient();
      const { data: created, error: seedErr } = await admin
        .from('products')
        .upsert(
          {
            division: localProduct.division,
            slug: localProduct.slug,
            name: localProduct.name,
            description: localProduct.description,
            base_setup_fee: localProduct.baseSetupFee,
            rate_per_sqcm: localProduct.ratePerSqCm,
            min_width_mm: localProduct.minWidthMm,
            max_width_mm: localProduct.maxWidthMm,
            min_height_mm: localProduct.minHeightMm,
            max_height_mm: localProduct.maxHeightMm,
            bleed_mm: localProduct.bleedMm,
            safe_margin_mm: localProduct.safeMarginMm,
            dpi: localProduct.dpi,
            materials: localProduct.materials,
            volume_tiers: localProduct.volumeTiers,
            fitting_rules: localProduct.fittingRules,
          },
          { onConflict: 'slug' }
        )
        .select('id')
        .single();

      if (seedErr || !created) {
        return NextResponse.json(
          { error: seedErr?.message ?? 'Failed to resolve product' },
          { status: 500 }
        );
      }
      resolvedProductId = created.id;
    }
  }

  const { data, error } = await supabase
    .from('saved_designs')
    .insert({
      user_id: ctx.userId,
      product_id: resolvedProductId,
      name,
      config,
      canvas_state: canvasState ?? null,
      uploaded_file_path: uploadedFilePath ?? null,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ design: data }, { status: 201 });
}
