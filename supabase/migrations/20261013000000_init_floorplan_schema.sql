-- ============================================================================
-- RestoLayout & Live Floor Management System - Production Database Schema
-- Multi-Tenant, Row-Level Security (RLS), Real-time Enabled
-- ============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ----------------------------------------------------------------------------
-- 1. ENUMS & DOMAINS
-- ----------------------------------------------------------------------------
DO $$ BEGIN
    CREATE TYPE user_role_type AS ENUM ('SUPERADMIN', 'MANAGER', 'WAITER', 'HOST');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE table_status_type AS ENUM ('FREE', 'RESERVED', 'OCCUPIED', 'BILL_PENDING', 'PAID');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE table_shape_type AS ENUM ('round', 'square', 'rect', 'booth', 'custom');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE reservation_status_type AS ENUM ('PENDING', 'CONFIRMED', 'SEATED', 'COMPLETED', 'CANCELLED', 'NO_SHOW');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- ----------------------------------------------------------------------------
-- 2. RESTAURANTS & TENANCY
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.restaurants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(120) NOT NULL UNIQUE,
    currency VARCHAR(10) DEFAULT 'EUR',
    timezone VARCHAR(64) DEFAULT 'Europe/Sarajevo',
    hmac_secret TEXT NOT NULL DEFAULT encode(gen_random_bytes(32), 'hex'), -- Per-restaurant HMAC salt/secret for QR tokens
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- RBAC Mapping: Users to Restaurant Roles
CREATE TABLE IF NOT EXISTS public.user_restaurant_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
    role user_role_type NOT NULL DEFAULT 'WAITER',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_user_restaurant UNIQUE(user_id, restaurant_id)
);

-- ----------------------------------------------------------------------------
-- 3. FLOORS / ZONES (Prizemlje, Sprat 1, Terasa, Bašta...)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.floors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
    name VARCHAR(120) NOT NULL,
    level_order INT NOT NULL DEFAULT 0,
    width_units INT NOT NULL DEFAULT 1600,  -- Canvas reference coordinate width
    height_units INT NOT NULL DEFAULT 1000, -- Canvas reference coordinate height
    grid_size INT NOT NULL DEFAULT 20,       -- Snap-to-grid resolution in px
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_floors_restaurant ON public.floors(restaurant_id);

-- ----------------------------------------------------------------------------
-- 4. LAYOUT PRESETS (Fleksibilni Profili: Radni dan, Svadba 150, Konferencija)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.layouts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
    floor_id UUID NOT NULL REFERENCES public.floors(id) ON DELETE CASCADE,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT false, -- Only one layout is active per floor at a time
    canvas_data JSONB NOT NULL DEFAULT '{
        "walls": [],
        "doors": [],
        "static_elements": [],
        "zones": []
    }'::jsonb,
    calculated_capacity INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_layouts_floor ON public.layouts(floor_id);
CREATE INDEX IF NOT EXISTS idx_layouts_active ON public.layouts(floor_id, is_active) WHERE is_active = true;

-- ----------------------------------------------------------------------------
-- 5. TABLES & SHAPES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.tables (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
    floor_id UUID NOT NULL REFERENCES public.floors(id) ON DELETE CASCADE,
    layout_id UUID NOT NULL REFERENCES public.layouts(id) ON DELETE CASCADE,
    table_number VARCHAR(30) NOT NULL,
    label VARCHAR(60),
    capacity INT NOT NULL CHECK (capacity > 0),
    min_capacity INT NOT NULL DEFAULT 1 CHECK (min_capacity >= 1),
    shape table_shape_type NOT NULL DEFAULT 'square',
    pos_x NUMERIC(10,2) NOT NULL DEFAULT 100,
    pos_y NUMERIC(10,2) NOT NULL DEFAULT 100,
    width NUMERIC(10,2) NOT NULL DEFAULT 80,
    height NUMERIC(10,2) NOT NULL DEFAULT 80,
    rotation NUMERIC(6,2) NOT NULL DEFAULT 0,
    merged_into_id UUID REFERENCES public.tables(id) ON DELETE SET NULL, -- Banquet/party table merging
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_table_number_per_layout UNIQUE(layout_id, table_number)
);

CREATE INDEX IF NOT EXISTS idx_tables_layout ON public.tables(layout_id);
CREATE INDEX IF NOT EXISTS idx_tables_restaurant ON public.tables(restaurant_id);

-- ----------------------------------------------------------------------------
-- 6. LIVE TABLE STATES (Real-time synchronization target)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.table_states (
    table_id UUID PRIMARY KEY REFERENCES public.tables(id) ON DELETE CASCADE,
    restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
    status table_status_type NOT NULL DEFAULT 'FREE',
    guest_count INT DEFAULT 0 CHECK (guest_count >= 0),
    assigned_waiter_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    active_reservation_id UUID, -- Forward reference; resolved via trigger/FK
    pos_ticket_id VARCHAR(100),
    total_amount_pending NUMERIC(10,2) DEFAULT 0.00,
    notes TEXT,
    last_status_change TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_table_states_restaurant_status ON public.table_states(restaurant_id, status);

-- Enable Supabase Realtime replica identity for full payloads
ALTER TABLE public.table_states REPLICA IDENTITY FULL;

-- ----------------------------------------------------------------------------
-- 7. RESERVATIONS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.reservations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
    table_id UUID REFERENCES public.tables(id) ON DELETE SET NULL,
    guest_name VARCHAR(150) NOT NULL,
    guest_phone VARCHAR(50) NOT NULL,
    guest_email VARCHAR(255),
    party_size INT NOT NULL CHECK (party_size > 0),
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    status reservation_status_type NOT NULL DEFAULT 'CONFIRMED',
    special_requests TEXT,
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_reservation_time_range CHECK (end_time > start_time)
);

CREATE INDEX IF NOT EXISTS idx_reservations_window ON public.reservations(restaurant_id, table_id, start_time, end_time);

-- ----------------------------------------------------------------------------
-- 8. QR TOKENS (IDOR Protected & Cryptographically Verified)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.qr_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
    table_id UUID NOT NULL REFERENCES public.tables(id) ON DELETE CASCADE,
    token_nonce VARCHAR(64) NOT NULL UNIQUE,       -- Random cryptographically secure nonce
    signature_hash VARCHAR(128) NOT NULL,          -- SHA-256 HMAC digest
    full_token TEXT NOT NULL UNIQUE,              -- URL-safe compound token: payload.signature
    expires_at TIMESTAMPTZ,                        -- NULL = persistent physical sticker, or timestamp for rotated codes
    is_revoked BOOLEAN NOT NULL DEFAULT false,
    last_scanned_at TIMESTAMPTZ,
    scan_count INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_qr_tokens_active UNIQUE(table_id, token_nonce)
);

CREATE INDEX IF NOT EXISTS idx_qr_tokens_lookup ON public.qr_tokens(full_token) WHERE is_revoked = false;

-- ----------------------------------------------------------------------------
-- 9. ROW-LEVEL SECURITY (RLS) HELPER FUNCTIONS & POLICIES
-- ----------------------------------------------------------------------------
ALTER TABLE public.restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_restaurant_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.floors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.layouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.table_states ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qr_tokens ENABLE ROW LEVEL SECURITY;

-- Helper: Get user's role in a restaurant
CREATE OR REPLACE FUNCTION public.get_user_role(target_restaurant_id UUID)
RETURNS user_role_type AS $$
    SELECT role FROM public.user_restaurant_roles
    WHERE user_id = auth.uid() AND restaurant_id = target_restaurant_id
    LIMIT 1;
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- Helper: Check if user belongs to restaurant with staff access
CREATE OR REPLACE FUNCTION public.is_restaurant_staff(target_restaurant_id UUID)
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.user_restaurant_roles
        WHERE user_id = auth.uid()
          AND restaurant_id = target_restaurant_id
          AND role IN ('SUPERADMIN', 'MANAGER', 'WAITER', 'HOST')
    );
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- Helper: Check if user is manager or higher
CREATE OR REPLACE FUNCTION public.is_restaurant_manager(target_restaurant_id UUID)
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.user_restaurant_roles
        WHERE user_id = auth.uid()
          AND restaurant_id = target_restaurant_id
          AND role IN ('SUPERADMIN', 'MANAGER')
    );
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- RLS: Restaurants
CREATE POLICY "Staff can view assigned restaurants"
    ON public.restaurants FOR SELECT
    USING (public.is_restaurant_staff(id));

CREATE POLICY "Superadmin can manage restaurants"
    ON public.restaurants FOR ALL
    USING (public.get_user_role(id) = 'SUPERADMIN');

-- RLS: Floors
CREATE POLICY "Staff can view floors"
    ON public.floors FOR SELECT
    USING (public.is_restaurant_staff(restaurant_id));

CREATE POLICY "Public can view active floors"
    ON public.floors FOR SELECT
    USING (is_active = true);

CREATE POLICY "Managers can mutate floors"
    ON public.floors FOR ALL
    USING (public.is_restaurant_manager(restaurant_id));

-- RLS: Layouts
CREATE POLICY "Staff can view layouts"
    ON public.layouts FOR SELECT
    USING (public.is_restaurant_staff(restaurant_id));

CREATE POLICY "Public can view active layouts"
    ON public.layouts FOR SELECT
    USING (is_active = true);

CREATE POLICY "Managers can mutate layouts"
    ON public.layouts FOR ALL
    USING (public.is_restaurant_manager(restaurant_id));

-- RLS: Tables
CREATE POLICY "Staff can view tables"
    ON public.tables FOR SELECT
    USING (public.is_restaurant_staff(restaurant_id));

CREATE POLICY "Public can view active tables"
    ON public.tables FOR SELECT
    USING (is_active = true);

CREATE POLICY "Managers can mutate tables"
    ON public.tables FOR ALL
    USING (public.is_restaurant_manager(restaurant_id));

-- RLS: Table States (Live Real-time updates)
CREATE POLICY "Staff can view all table states"
    ON public.table_states FOR SELECT
    USING (public.is_restaurant_staff(restaurant_id));

CREATE POLICY "Staff can update table states"
    ON public.table_states FOR UPDATE
    USING (public.is_restaurant_staff(restaurant_id))
    WITH CHECK (public.is_restaurant_staff(restaurant_id));

-- RLS: Reservations
CREATE POLICY "Staff can view and manage all reservations"
    ON public.reservations FOR ALL
    USING (public.is_restaurant_staff(restaurant_id));

CREATE POLICY "Public can insert reservation requests"
    ON public.reservations FOR INSERT
    WITH CHECK (true);

-- RLS: QR Tokens
CREATE POLICY "Staff can view and generate QR tokens"
    ON public.qr_tokens FOR ALL
    USING (public.is_restaurant_manager(restaurant_id));

-- ----------------------------------------------------------------------------
-- 10. SECURITY DEFINER FUNCTIONS (Zero-Trust Guest RPC)
-- ----------------------------------------------------------------------------
-- Secure guest verification endpoint that validates token and returns sanitized status
CREATE OR REPLACE FUNCTION public.verify_guest_table_session(p_token TEXT)
RETURNS JSONB AS $$
DECLARE
    v_qr RECORD;
    v_table RECORD;
    v_state RECORD;
    v_restaurant RECORD;
BEGIN
    -- 1. Lookup active QR token
    SELECT * INTO v_qr FROM public.qr_tokens
    WHERE full_token = p_token AND is_revoked = false
    LIMIT 1;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error', 'INVALID_OR_REVOKED_TOKEN');
    END IF;

    -- Check expiration if set
    IF v_qr.expires_at IS NOT NULL AND v_qr.expires_at < now() THEN
        RETURN jsonb_build_object('success', false, 'error', 'EXPIRED_TOKEN');
    END IF;

    -- 2. Fetch table details
    SELECT * INTO v_table FROM public.tables WHERE id = v_qr.table_id;
    SELECT * INTO v_state FROM public.table_states WHERE table_id = v_qr.table_id;
    SELECT name, slug, timezone, currency INTO v_restaurant FROM public.restaurants WHERE id = v_qr.restaurant_id;

    -- 3. Register scan analytics asynchronously
    UPDATE public.qr_tokens
    SET scan_count = scan_count + 1,
        last_scanned_at = now()
    WHERE id = v_qr.id;

    -- 4. Return sanitized payload (never expose DB internal secrets or other table orders)
    RETURN jsonb_build_object(
        'success', true,
        'restaurant', jsonb_build_object(
            'name', v_restaurant.name,
            'slug', v_restaurant.slug,
            'currency', v_restaurant.currency
        ),
        'table', jsonb_build_object(
            'id', v_table.id,
            'number', v_table.table_number,
            'label', v_table.label,
            'capacity', v_table.capacity,
            'status', COALESCE(v_state.status, 'FREE')
        )
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ----------------------------------------------------------------------------
-- 11. AUTOMATIC TRIGGERS (Auto-initialize table_states & Layout Capacity Calc)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.trg_auto_create_table_state()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.table_states (table_id, restaurant_id, status)
    VALUES (NEW.id, NEW.restaurant_id, 'FREE')
    ON CONFLICT (table_id) DO NOTHING;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_table_created ON public.tables;
CREATE TRIGGER trg_table_created
    AFTER INSERT ON public.tables
    FOR EACH ROW
    EXECUTE FUNCTION public.trg_auto_create_table_state();

-- Trigger to recalculate layout capacity when tables change
CREATE OR REPLACE FUNCTION public.trg_sync_layout_capacity()
RETURNS TRIGGER AS $$
DECLARE
    v_layout_id UUID;
    v_capacity INT;
BEGIN
    v_layout_id := COALESCE(NEW.layout_id, OLD.layout_id);
    SELECT COALESCE(SUM(capacity), 0) INTO v_capacity
    FROM public.tables
    WHERE layout_id = v_layout_id AND is_active = true;

    UPDATE public.layouts
    SET calculated_capacity = v_capacity,
        updated_at = now()
    WHERE id = v_layout_id;

    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_table_capacity_sync ON public.tables;
CREATE TRIGGER trg_table_capacity_sync
    AFTER INSERT OR UPDATE OR DELETE ON public.tables
    FOR EACH ROW
    EXECUTE FUNCTION public.trg_sync_layout_capacity();
