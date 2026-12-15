export interface SearchResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
  type: string;
  class: string;
  importance: number;
  address?: Record<string, string>;
}

export interface RouteLocation {
  lat: number;
  lon: number;
  name?: string;
}

export interface ValhallaManeuver {
  type: number;
  instruction: string;
  verbal_pre_transition_instruction?: string;
  verbal_post_transition_instruction?: string;
  street_names?: string[];
  time: number;
  length: number;
  begin_shape_index: number;
  end_shape_index: number;
  toll?: boolean;
  highway?: boolean;
  ferry?: boolean;
  rough?: boolean;
  sign?: Record<string, unknown>;
}

export interface ValhallaLeg {
  summary: {
    has_toll: boolean;
    has_highway: boolean;
    has_ferry: boolean;
    min_lat: number;
    min_lon: number;
    max_lat: number;
    max_lon: number;
    time: number;
    length: number;
    average_speed: number;
  };
  maneuvers: ValhallaManeuver[];
  shape: string;
}

export interface ValhallaRoute {
  trip: {
    locations: Array<{
      type: string;
      lat: number;
      lon: number;
      original_index: number;
    }>;
    legs: ValhallaLeg[];
    summary: {
      has_toll: boolean;
      has_highway: boolean;
      has_ferry: boolean;
      min_lat: number;
      min_lon: number;
      max_lat: number;
      max_lon: number;
      time: number;
      length: number;
      average_speed: number;
    };
    status_message: string;
    status: number;
    units: string;
    language: string;
  };
}

export interface RouteSummary {
  time: number;
  distance: number;
  hasToll: boolean;
  hasHighway: boolean;
}

export interface TurnInstruction {
  type: number;
  instruction: string;
  streetName: string;
  distance: number;
  time: number;
  icon: string;
}

export type TransportMode = 'auto' | 'pedestrian' | 'bicycle' | 'bus';

export type RoutingState = 'collapsed' | 'active' | 'preview' | 'navigation';

export type MapStyle = 'dark' | 'light' | 'satellite';

export interface POIInfo {
  id: string;
  name: string;
  type: string;
  address: string;
  lat: number;
  lon: number;
  phone?: string;
  website?: string;
  openingHours?: string;
  distance?: string;
}

export interface DownloadProgress {
  id: string;
  name: string;
  size: number;
  downloaded: number;
  status: 'pending' | 'downloading' | 'paused' | 'completed' | 'error';
  error?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'ai';
  content: string;
  timestamp: number;
}

export interface NavigationPreferences {
  avoidTolls: boolean;
  avoidHighways: boolean;
  avoidFerries: boolean;
  preferScenic: boolean;
  routePreference: 'fastest' | 'shortest' | 'balanced';
  units: 'metric' | 'imperial';
}

export interface MapSettings {
  style: MapStyle;
  labels: 'all' | 'major' | 'none';
  showTraffic: boolean;
  poiCategories: string[];
}

export interface NominatimResult {
  place_id: number;
  licence: string;
  osm_type: string;
  osm_id: number;
  boundingbox: [string, string, string, string];
  lat: string;
  lon: string;
  display_name: string;
  class: string;
  type: string;
  importance: number;
  icon?: string;
  address?: Record<string, string>;
  extratags?: Record<string, string>
  namedetails?: Record<string, string>
}
