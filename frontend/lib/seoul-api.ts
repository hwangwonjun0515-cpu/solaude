// /seoul/... API 계약 (백엔드 map_model.py, allocation_request.py의 Pydantic 모델과 같은 필드)

export type MetricKey = "crime_count" | "crime_per_10k" | "arrest_count" | "cctv_count" | "population";

// GET /seoul/map 응답 한 줄
export type DistrictMap = {
  district: string;
  crime_count: number;
  arrest_count: number;
  crime_per_10k: number;
  cctv_count: number;
  population: number;
  station_lat: number;
  station_lng: number;
  levels: Record<MetricKey, number>;
  boundary: [number, number][];
};

export type AllocationStrategy = "equal" | "proportional" | "weighted" | "greedy" | "integer_programming" | "genetic";

// POST /seoul/allocation 요청·응답
export type AllocationParams = {
  year: number;
  total: number;
  minimum: number;
  maximum: number;
  strategy: AllocationStrategy;
};

// POST /seoul/optimize 응답: 검거율을 최대로 만드는 구별 배분 (백엔드 allocation_result.py)
export type DistrictAllocation = {
  district: string;
  allocated: number;
  cctv_before: number;
  cctv_after: number;
  arrest_rate_before: number;
  arrest_rate_after: number;
};

export type AllocationResult = {
  params: AllocationParams;
  arrest_rate_before: number;
  arrest_rate_after: number;
  added_arrests: number;
  districts: DistrictAllocation[];
};
