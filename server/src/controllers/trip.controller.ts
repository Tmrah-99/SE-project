import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { calculateDistanceKm, distanceToSegmentKm } from '../utils/geo';

interface TripStop {
  station: any;
  distanceFromOriginKm: number;
  batterySocOnArrival: number;
  recommendedChargeDurationMins: number;
  chargeToSoc: number;
}

export const planTrip = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const {
      originName = 'Origin',
      originLat,
      originLng,
      destName = 'Destination',
      destLat,
      destLng,
      batteryCapacityKwh = 75,
      currentSoc = 90, // %
      efficiencyKwhPer100Km = 18.0, // typical EV consumption
      maxCorridorDetourKm = 50.0, // max distance from direct line (covers highway corridors like Route 65)
    } = req.body;

    if (!originLat || !originLng || !destLat || !destLng) {
      return res.status(400).json({
        success: false,
        message: 'originLat, originLng, destLat, and destLng are required.',
      });
    }

    const oLat = parseFloat(originLat);
    const oLng = parseFloat(originLng);
    const dLat = parseFloat(destLat);
    const dLng = parseFloat(destLng);

    const totalTripDistanceKm = calculateDistanceKm(oLat, oLng, dLat, dLng);

    // Initial usable battery & range
    const battCap = parseFloat(batteryCapacityKwh);
    const initSoc = parseFloat(currentSoc);
    const eff = parseFloat(efficiencyKwhPer100Km);

    const initialRangeKm = Math.round(((battCap * (initSoc / 100)) / (eff / 100)) * 10) / 10;
    const fullRangeKm = Math.round((battCap / (eff / 100)) * 10) / 10;

    // Fetch all active stations
    const stations = await prisma.station.findMany({
      where: {
        status: { in: ['AVAILABLE', 'BUSY'] },
      },
      include: {
        connectors: true,
      },
    });

    const measuredStations = stations.map((st) => {
      const detourDistKm = distanceToSegmentKm(st.lat, st.lng, oLat, oLng, dLat, dLng);
      const distFromOrigin = calculateDistanceKm(oLat, oLng, st.lat, st.lng);
      const distToDest = calculateDistanceKm(st.lat, st.lng, dLat, dLng);
      return {
        station: st,
        detourDistKm,
        distFromOrigin,
        distToDest,
      };
    });

    // Keep stations reasonably between origin and destination along the highway corridor
    const corridorStations = measuredStations
      .filter((item) => {
        return (
          item.detourDistKm <= maxCorridorDetourKm &&
          item.distFromOrigin > 10 &&
          item.distFromOrigin < totalTripDistanceKm &&
          item.distToDest < totalTripDistanceKm
        );
      })
      .sort((a, b) => a.distFromOrigin - b.distFromOrigin);

    const recommendedStops: TripStop[] = [];
    let currentBatteryKm = initialRangeKm;
    const safetyBufferKm = 35; // minimum buffer when reaching a charger or destination
    let simulatedPositionKm = 0;

    const needsCharging = totalTripDistanceKm > initialRangeKm - safetyBufferKm;

    if (needsCharging) {
      for (let i = 0; i < corridorStations.length; i++) {
        const item = corridorStations[i];
        const stepDist = item.distFromOrigin - simulatedPositionKm;
        if (stepDist <= 0) continue;

        // Cannot reach this station from current battery
        if (stepDist > currentBatteryKm - 10) continue;

        const remainingToDestFromHere = totalTripDistanceKm - simulatedPositionKm;
        // Already have enough battery to reach destination directly
        if (remainingToDestFromHere <= currentBatteryKm - safetyBufferKm) break;

        // Check if we can skip this station and still reach the next reachable station (or dest) safely
        const nextItem = corridorStations[i + 1];
        const distToNext = nextItem
          ? nextItem.distFromOrigin - simulatedPositionKm
          : remainingToDestFromHere;

        const mustStopHere = distToNext > currentBatteryKm - safetyBufferKm;
        if (mustStopHere) {
          const arrivalSoc = Math.max(
            5,
            Math.round(((currentBatteryKm - stepDist) / fullRangeKm) * 100)
          );

          const activeConnectors = item.station.connectors.filter((c: any) => c.status !== 'OUT_OF_SERVICE');
          const pool = activeConnectors.length > 0 ? activeConnectors : item.station.connectors;
          const fastestConnector = pool.reduce(
            (max: any, c: any) => (c.powerKw > (max?.powerKw || 0) ? c : max),
            pool[0]
          );

          const powerKw = fastestConnector?.powerKw || 150;
          const targetSoc = 85;
          const kwhNeeded = Math.max(5, battCap * ((targetSoc - arrivalSoc) / 100));
          const durationMins = Math.round((kwhNeeded / powerKw) * 60) + 5;

          recommendedStops.push({
            station: {
              id: item.station.id,
              name: item.station.name,
              address: item.station.address,
              city: item.station.city,
              lat: item.station.lat,
              lng: item.station.lng,
              operator: item.station.operator,
              fastestKw: powerKw,
              connectorTypes: pool.map((c: any) => c.type),
            },
            distanceFromOriginKm: Math.round(item.distFromOrigin),
            batterySocOnArrival: arrivalSoc,
            recommendedChargeDurationMins: Math.max(15, durationMins),
            chargeToSoc: targetSoc,
          });

          currentBatteryKm = fullRangeKm * (targetSoc / 100);
          simulatedPositionKm = item.distFromOrigin;
        }
      }
    }

    const remainingAfterStopsKm = totalTripDistanceKm - simulatedPositionKm;
    const unreachable = remainingAfterStopsKm > currentBatteryKm;
    let warning: string | null = null;

    if (unreachable) {
      const nearestAlt = [...measuredStations].sort((a, b) => a.detourDistKm - b.detourDistKm)[0];
      warning =
        recommendedStops.length === 0
          ? `Insufficient range (${initialRangeKm} km) for this ${totalTripDistanceKm} km trip and no reachable fast-charging stations exist within ${maxCorridorDetourKm} km of this corridor.${
              nearestAlt
                ? ` Nearest station is "${nearestAlt.station.name}" (${nearestAlt.station.city}, ~${Math.round(nearestAlt.distFromOrigin)} km from origin).`
                : ''
            }`
          : `Final leg (${Math.round(remainingAfterStopsKm)} km) exceeds remaining range (${Math.round(currentBatteryKm)} km) after recommended stops. Consider charging to 100% before departure.`;
    }

    const estimatedDrivingTimeMinutes = Math.round((totalTripDistanceKm / 105) * 60);
    const totalChargingTimeMinutes = recommendedStops.reduce(
      (sum, s) => sum + s.recommendedChargeDurationMins,
      0
    );

    return res.json({
      success: true,
      trip: {
        origin: { name: originName, lat: oLat, lng: oLng },
        destination: { name: destName, lat: dLat, lng: dLng },
        totalDistanceKm: totalTripDistanceKm,
        initialRangeKm,
        fullRangeKm,
        needsCharging,
        unreachable,
        warning,
        stopsCount: recommendedStops.length,
        estimatedDrivingTimeMinutes,
        totalChargingTimeMinutes,
        totalTripTimeMinutes: estimatedDrivingTimeMinutes + totalChargingTimeMinutes,
        recommendedStops,
      },
    });
  } catch (err) {
    next(err);
  }
};
