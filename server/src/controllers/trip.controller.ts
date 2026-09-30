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
      maxCorridorDetourKm = 30.0, // max distance from direct line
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

    // Initial range in km = (batteryKwh * (SOC / 100)) / (efficiency / 100)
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

    // Check stations within the corridor
    const corridorStations = stations
      .map((st) => {
        const detourDistKm = distanceToSegmentKm(st.lat, st.lng, oLat, oLng, dLat, dLng);
        const distFromOrigin = calculateDistanceKm(oLat, oLng, st.lat, st.lng);
        const distToDest = calculateDistanceKm(st.lat, st.lng, dLat, dLng);

        return {
          station: st,
          detourDistKm,
          distFromOrigin,
          distToDest,
        };
      })
      // Only keep stations reasonably between origin and destination
      .filter((item) => {
        return (
          item.detourDistKm <= maxCorridorDetourKm &&
          item.distFromOrigin < totalTripDistanceKm &&
          item.distToDest < totalTripDistanceKm
        );
      })
      .sort((a, b) => a.distFromOrigin - b.distFromOrigin);

    const recommendedStops: TripStop[] = [];
    let currentDist = 0;
    let currentBatteryKm = initialRangeKm;
    const safetyBufferKm = 40; // minimum buffer when reaching a charger

    // If trip requires stops
    if (totalTripDistanceKm > initialRangeKm - safetyBufferKm) {
      let simulatedPositionKm = 0;

      for (const item of corridorStations) {
        const stepDist = item.distFromOrigin - simulatedPositionKm;
        if (stepDist <= 0) continue;

        // If reaching this station leaves less than safety buffer, or can't reach next
        if (currentBatteryKm - stepDist <= safetyBufferKm + 30) {
          const arrivalSoc = Math.max(
            5,
            Math.round(((currentBatteryKm - stepDist) / fullRangeKm) * 100)
          );

          // Fast charge from arrivalSoc to 80%
          const fastestConnector = item.station.connectors.reduce(
            (max: any, c: any) => (c.powerKw > (max?.powerKw || 0) ? c : max),
            item.station.connectors[0]
          );

          const powerKw = fastestConnector?.powerKw || 150;
          const kwhNeeded = battCap * ((80 - arrivalSoc) / 100);
          const durationMins = Math.round((kwhNeeded / powerKw) * 60) + 5; // +5 mins buffer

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
              connectorTypes: item.station.connectors.map((c: any) => c.type),
            },
            distanceFromOriginKm: Math.round(item.distFromOrigin),
            batterySocOnArrival: arrivalSoc,
            recommendedChargeDurationMins: Math.max(15, durationMins),
            chargeToSoc: 80,
          });

          // Reset battery to 80%
          currentBatteryKm = fullRangeKm * 0.8;
          simulatedPositionKm = item.distFromOrigin;
        }
      }
    }

    const estimatedDrivingTimeMinutes = Math.round((totalTripDistanceKm / 105) * 60); // approx 105 km/h highway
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
        needsCharging: recommendedStops.length > 0,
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
