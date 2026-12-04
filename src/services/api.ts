// ============================================================================
// ARBORVISION — MODULE 10B
// API SERVICE LAYER
// ============================================================================

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "http://127.0.0.1:8000";

export { API_BASE_URL };

export async function createTreeRecord(input: {
  tree_id?: string;
  area_id: string;
  latitude: number;
  longitude: number;
  condition: string;
}) {
  const response = await fetch(`${API_BASE_URL}/api/trees`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw new Error(payload?.detail || `Unable to create tree record (${response.status}).`);
  }
  return response.json() as Promise<{ tree_id: string; status: string }>;
}


// ============================================================================
// TYPES
// ============================================================================

export interface DashboardSummary {
  total_trees: number;
  total_areas: number;

  risk: {
    high: number;
    medium: number;
    low: number;
  };

  system_status: string;
}


export interface Area {
  area_id: string;
  area_name: string;
  area_type: string;
  status: string;
  tree_count: number;
}


export interface Tree {
  tree_id: string;

  track_id: number;

  area_id: string;

  latitude: number;
  longitude: number;

  coordinate_status: string;

  condition: string;

  /** Optional species value when an API deployment provides it. */
  species?: string | null;

  record_status: string;

  source_date: string;

  data_version: string;

  wind_speed_kmh: number | null;

  wind_gust_kmh: number | null;

  wind_direction_degrees: number | null;

  wind_source: string | null;

  wind_observation_time_utc: string | null;

  risk_score: number | null;

  risk_level: string;

  risk_status: string;

  assessment_time_utc: string | null;
}


export interface Alert {
  tree_id: string;

  area_id: string;

  latitude: number;

  longitude: number;

  condition: string;

  risk_score: number;

  risk_level: string;

  risk_status: string;
}


// ============================================================================
// GENERIC API REQUEST
// ============================================================================

async function apiRequest<T>(
  endpoint: string
): Promise<T> {

  const response = await fetch(
    `${API_BASE_URL}${endpoint}`,
    {
      method: "GET",

      headers: {
        Accept: "application/json",
      },
    }
  );


  if (!response.ok) {

    throw new Error(
      `ArborVision API error: ${response.status}`
    );

  }


  return response.json();
}


// ============================================================================
// HEALTH
// ============================================================================

export function getHealth() {

  return apiRequest<{
    status: string;
    service: string;
    database: string;
  }>(
    "/api/health"
  );

}


// ============================================================================
// DASHBOARD SUMMARY
// ============================================================================

export function getDashboardSummary() {

  return apiRequest<DashboardSummary>(
    "/api/dashboard/summary"
  );

}


// ============================================================================
// AREAS
// ============================================================================

export async function getAreas() {

  const response =
    await apiRequest<{
      count: number;
      areas: Area[];
    }>(
      "/api/areas"
    );


  return response.areas;

}


// ============================================================================
// SINGLE AREA
// ============================================================================

export function getArea(
  areaId: string
) {

  return apiRequest<Area>(
    `/api/areas/${encodeURIComponent(
      areaId
    )}`
  );

}


// ============================================================================
// TREES IN AREA
// ============================================================================

export async function getAreaTrees(
  areaId: string
) {

  const response =
    await apiRequest<{
      area_id: string;
      count: number;
      trees: Tree[];
    }>(
      `/api/areas/${encodeURIComponent(
        areaId
      )}/trees`
    );


  return response.trees;

}


// ============================================================================
// SINGLE TREE
// ============================================================================

export async function getTree(
  treeId: string
) {

  const response =
    await apiRequest<{
      tree: Tree;
    }>(
      `/api/trees/${encodeURIComponent(
        treeId
      )}`
    );


  return response.tree;

}


// ============================================================================
// ALERTS
// ============================================================================

export async function getAlerts() {

  const response =
    await apiRequest<{
      count: number;
      alerts: Alert[];
    }>(
      "/api/alerts"
    );


  return response.alerts;

}


// ============================================================================
// AREA RISK SUMMARY
// ============================================================================

export function getAreaRiskSummary(
  areaId: string
) {

  return apiRequest<{
    area_id: string;

    summary: {
      total_trees: number;
      high: number;
      medium: number;
      low: number;
    };

  }>(
    `/api/areas/${encodeURIComponent(
      areaId
    )}/risk-summary`
  );

}


// ============================================================================
// API BASE URL — DEBUG EXPORT
// ============================================================================

export function getApiBaseUrl() {

  return API_BASE_URL;

}

