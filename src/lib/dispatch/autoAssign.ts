import { createAdminClient } from '@/lib/supabase/admin';

export interface MatchedTechnician {
  id: string; // Profile UUID
  name: string;
  email: string;
  phone: string;
  city: string;
  expYears: number;
  assignedInspectorId?: string;
  activeWorkload: number;
}

export interface AutoAssignResult {
  orderId: string;
  orderNo: string;
  city: string;
  matched: boolean;
  technician?: MatchedTechnician;
  message: string;
}

/**
 * Normalizes city names to handle regional variations
 * (e.g. Bangalore vs Bengaluru, Delhi vs Delhi NCR)
 */
export function normalizeCity(city: string): string {
  if (!city) return '';
  const clean = city.trim().toLowerCase();
  if (clean === 'bangalore' || clean === 'bengaluru' || clean.includes('bengaluru') || clean.includes('bangalore')) {
    return 'bengaluru';
  }
  if (clean === 'delhi' || clean === 'delhi ncr' || clean.includes('delhi') || clean.includes('noida') || clean.includes('gurgaon') || clean.includes('gurugram')) {
    return 'delhi ncr';
  }
  if (clean === 'mumbai' || clean.includes('mumbai') || clean === 'bombay') {
    return 'mumbai';
  }
  if (clean === 'pune' || clean.includes('pune')) {
    return 'pune';
  }
  if (clean === 'hyderabad' || clean.includes('hyderabad')) {
    return 'hyderabad';
  }
  if (clean === 'chennai' || clean.includes('chennai') || clean === 'madras') {
    return 'chennai';
  }
  if (clean === 'kochi' || clean === 'cochin' || clean.includes('kochi') || clean.includes('ernakulam')) {
    return 'kochi';
  }
  return clean;
}

/**
 * Finds the optimal certified technician operating in the same city as the vehicle.
 * Implements workload-balancing across technicians in that city.
 */
export async function findMatchingTechnician(orderCity: string): Promise<MatchedTechnician | null> {
  const supabase = createAdminClient();
  const normalizedTargetCity = normalizeCity(orderCity);

  // 1. Fetch all profiles with role INSPECTOR
  const { data: inspectorProfiles, error: profError } = await supabase
    .from('profiles')
    .select('id, name, email, phone, city, role, created_at')
    .eq('role', 'INSPECTOR');

  if (profError || !inspectorProfiles || inspectorProfiles.length === 0) {
    console.warn('[AutoAssign] No inspector profiles found in database:', profError);
    return null;
  }

  // 2. Fetch inspector registrations to check approval & assigned tech codes
  const { data: registrations } = await supabase
    .from('inspector_registrations')
    .select('id, user_id, full_name, email, city, status, assigned_inspector_id, exp_years');

  const regMap = new Map<string, any>();
  const regEmailMap = new Map<string, any>();
  if (registrations) {
    for (const r of registrations) {
      if (r.user_id) regMap.set(r.user_id, r);
      if (r.email) regEmailMap.set(r.email.toLowerCase(), r);
    }
  }

  // 3. Filter inspectors located in the same city
  const cityInspectors = inspectorProfiles.filter((prof) => {
    const profCityNorm = normalizeCity(prof.city || '');
    const reg = regMap.get(prof.id) || regEmailMap.get(prof.email?.toLowerCase() || '');
    const regCityNorm = reg ? normalizeCity(reg.city || '') : '';

    return (
      profCityNorm === normalizedTargetCity ||
      regCityNorm === normalizedTargetCity ||
      (normalizedTargetCity && (profCityNorm.includes(normalizedTargetCity) || regCityNorm.includes(normalizedTargetCity)))
    );
  });

  if (cityInspectors.length === 0) {
    console.info(`[AutoAssign] No inspector currently registered in city: ${orderCity}`);
    return null;
  }

  // 4. Calculate active workload and check if currently conducting an inspection (IN_PROGRESS)
  const candidateIds = cityInspectors.map((i) => i.id);
  const { data: activeOrders } = await supabase
    .from('inspection_orders')
    .select('inspector_id, status')
    .in('inspector_id', candidateIds)
    .in('status', ['BOOKED', 'IN_PROGRESS']);

  const loadMap = new Map<string, number>();
  const busySet = new Set<string>(); // Inspectors currently under a car (IN_PROGRESS)
  for (const id of candidateIds) loadMap.set(id, 0);

  if (activeOrders) {
    for (const ord of activeOrders) {
      if (ord.inspector_id) {
        loadMap.set(ord.inspector_id, (loadMap.get(ord.inspector_id) || 0) + 1);
        if (ord.status === 'IN_PROGRESS') {
          busySet.add(ord.inspector_id);
        }
      }
    }
  }

  // 5. Score candidates:
  //    - Approved status (weight +10)
  //    - NOT currently busy with an active job (vital concurrency protection)
  //    - Lowest active workload
  //    - Highest experience years
  const scoredCandidates: MatchedTechnician[] = cityInspectors.map((prof) => {
    const reg = regMap.get(prof.id) || regEmailMap.get(prof.email?.toLowerCase() || '');
    const isApproved = reg ? reg.status === 'APPROVED' : true;
    const expYears = Number(reg?.exp_years || 5);
    const activeWorkload = loadMap.get(prof.id) || 0;
    const isBusy = busySet.has(prof.id);

    return {
      id: prof.id,
      name: prof.name || reg?.full_name || 'Field Inspector',
      email: prof.email,
      phone: prof.phone || reg?.phone || '',
      city: prof.city || reg?.city || orderCity,
      expYears,
      assignedInspectorId: reg?.assigned_inspector_id,
      activeWorkload,
      _isApproved: isApproved,
      _isBusy: isBusy,
    } as any;
  });

  // Filter out any inspector who is currently on a job (IN_PROGRESS)
  const availableCandidates = scoredCandidates.filter((c: any) => !c._isBusy && c.activeWorkload < 3);

  if (availableCandidates.length === 0) {
    console.info(`[AutoAssign] No free inspector in ${orderCity} (all candidates are either busy or at capacity).`);
    return null;
  }

  availableCandidates.sort((a: any, b: any) => {
    // Approved inspectors first
    if (a._isApproved !== b._isApproved) return a._isApproved ? -1 : 1;
    // Lowest workload first
    if (a.activeWorkload !== b.activeWorkload) return a.activeWorkload - b.activeWorkload;
    // Higher experience
    return b.expYears - a.expYears;
  });

  const bestCandidate = availableCandidates[0];
  return bestCandidate || null;
}

/**
 * Automatically assigns a matching local technician to an individual order.
 */
export async function autoAssignOrder(orderId: string, orderCity: string): Promise<AutoAssignResult> {
  const supabase = createAdminClient();

  const matchingTech = await findMatchingTechnician(orderCity);
  if (!matchingTech) {
    return {
      orderId,
      orderNo: '',
      city: orderCity,
      matched: false,
      message: `No active field technician found in ${orderCity}. Order placed in standby queue.`,
    };
  }

  const { data: updatedOrder, error } = await supabase
    .from('inspection_orders')
    .update({
      inspector_id: matchingTech.id,
      updated_at: new Date().toISOString(),
    })
    .eq('id', orderId)
    .select('order_no')
    .single();

  if (error) {
    console.error(`[AutoAssign] Failed to update order ${orderId}:`, error);
    return {
      orderId,
      orderNo: '',
      city: orderCity,
      matched: false,
      message: `Database update error: ${error.message}`,
    };
  }

  return {
    orderId,
    orderNo: updatedOrder?.order_no || orderId,
    city: orderCity,
    matched: true,
    technician: matchingTech,
    message: `Successfully auto-assigned to ${matchingTech.name} (${matchingTech.city} Local Specialist, Load: ${matchingTech.activeWorkload}).`,
  };
}

/**
 * Sweeps all unassigned orders and assigns respective same-location technicians.
 */
export async function autoAssignAllPendingOrders(olderThanMinutes?: number): Promise<{
  totalUnassigned: number;
  assignedCount: number;
  unassignedCount: number;
  results: AutoAssignResult[];
}> {
  const supabase = createAdminClient();

  // Find all orders without an inspector
  let query = supabase
    .from('inspection_orders')
    .select('id, order_no, city, status, created_at')
    .is('inspector_id', null)
    .in('status', ['BOOKED', 'IN_PROGRESS']);

  if (olderThanMinutes && olderThanMinutes > 0) {
    const cutoffDate = new Date(Date.now() - olderThanMinutes * 60 * 1000).toISOString();
    query = query.lte('created_at', cutoffDate);
  }

  const { data: unassignedOrders, error } = await query;

  if (error || !unassignedOrders || unassignedOrders.length === 0) {
    return {
      totalUnassigned: 0,
      assignedCount: 0,
      unassignedCount: 0,
      results: [],
    };
  }

  const results: AutoAssignResult[] = [];
  let assignedCount = 0;

  for (const ord of unassignedOrders) {
    const res = await autoAssignOrder(ord.id, ord.city);
    res.orderNo = ord.order_no;
    results.push(res);
    if (res.matched) {
      assignedCount++;
    }
  }

  return {
    totalUnassigned: unassignedOrders.length,
    assignedCount,
    unassignedCount: unassignedOrders.length - assignedCount,
    results,
  };
}
