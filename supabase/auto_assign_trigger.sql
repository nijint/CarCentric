-- ===================================================
-- Automated Same-Location Technician Dispatch Trigger
-- Runs automatically on every inspection order insertion
-- ===================================================

CREATE OR REPLACE FUNCTION public.auto_assign_order_inspector()
RETURNS TRIGGER AS $$
DECLARE
  v_inspector_id UUID;
BEGIN
  -- Only execute auto-assignment if inspector_id is not already provided
  IF NEW.inspector_id IS NULL THEN
    -- Look for an active, approved inspector in the same city with the least active workload
    SELECT p.id INTO v_inspector_id
    FROM public.profiles p
    LEFT JOIN public.inspector_registrations r ON (r.user_id = p.id OR r.email = p.email)
    LEFT JOIN (
      SELECT inspector_id, COUNT(*) AS active_load
      FROM public.inspection_orders
      WHERE status IN ('BOOKED', 'IN_PROGRESS')
      GROUP BY inspector_id
    ) loads ON loads.inspector_id = p.id
    WHERE p.role = 'INSPECTOR'
      AND (r.status IS NULL OR r.status = 'APPROVED')
      AND (
        LOWER(TRIM(p.city)) = LOWER(TRIM(NEW.city))
        OR (LOWER(NEW.city) LIKE '%bengaluru%' AND LOWER(p.city) LIKE '%bengaluru%')
        OR (LOWER(NEW.city) LIKE '%bangalore%' AND LOWER(p.city) LIKE '%bangalore%')
        OR (LOWER(NEW.city) LIKE '%delhi%' AND LOWER(p.city) LIKE '%delhi%')
        OR (LOWER(NEW.city) LIKE '%mumbai%' AND LOWER(p.city) LIKE '%mumbai%')
        OR (LOWER(NEW.city) LIKE '%kochi%' AND LOWER(p.city) LIKE '%kochi%')
        OR (LOWER(NEW.city) LIKE '%hyderabad%' AND LOWER(p.city) LIKE '%hyderabad%')
        OR (LOWER(NEW.city) LIKE '%chennai%' AND LOWER(p.city) LIKE '%chennai%')
        OR (LOWER(NEW.city) LIKE '%pune%' AND LOWER(p.city) LIKE '%pune%')
      )
    ORDER BY COALESCE(loads.active_load, 0) ASC, p.created_at ASC
    LIMIT 1;

    IF v_inspector_id IS NOT NULL THEN
      NEW.inspector_id := v_inspector_id;
    END IF;
  END IF;

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Fallback so order insertion never crashes
  RAISE WARNING 'auto_assign_order_inspector failed: %', SQLERRM;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_order_created_auto_assign ON public.inspection_orders;
CREATE TRIGGER on_order_created_auto_assign
  BEFORE INSERT ON public.inspection_orders
  FOR EACH ROW EXECUTE FUNCTION public.auto_assign_order_inspector();
