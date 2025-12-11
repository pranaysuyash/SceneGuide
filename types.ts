export enum AppMode {
  SELECTION = 'SELECTION',
  BLIND = 'BLIND',
  ELDER = 'ELDER'
}

export enum HazardSeverity {
  HIGH = 'HIGH',
  MEDIUM = 'MEDIUM',
  LOW = 'LOW',
  SAFE = 'SAFE'
}

export interface Hazard {
  name: string;
  description: string;
  severity: HazardSeverity;
  suggestion: string;
  location: string;
  box_2d?: number[]; // [ymin, xmin, ymax, xmax]
}

export interface AnalysisResult {
  summary: string;
  hazards: Hazard[];
}

export interface CameraHandle {
  capture: () => string | null; // Returns base64 image
}