export interface ManualTripEnd {
  revenue: boolean;
}

export interface ScheduledTripEnd {
  revenue: boolean;
}

export type TripAdjustment = "short_turn" | "extension";

export interface TripEnd {
  scheduled: ScheduledTripEnd | null;
  manual: ManualTripEnd | null;
  adjustment?: TripAdjustment | null;
}

export const isTripRevenue = (trip: TripEnd | null) =>
  trip?.manual?.revenue ?? trip?.scheduled?.revenue ?? true;
