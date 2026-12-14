export interface ManualTripEnd {
  revenue: boolean;
  endStation: string;
}

export interface ScheduledTripEnd {
  revenue: boolean;
  endStation: string;
}

export interface TripEnd {
  scheduled: ScheduledTripEnd | null;
  manual: ManualTripEnd | null;
}

export const isTripRevenue = (trip: TripEnd | null) =>
  trip?.manual?.revenue ?? trip?.scheduled?.revenue ?? true;
