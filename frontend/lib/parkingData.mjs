export function distanceInKm(from, to) {
  const radians = (degrees) => (degrees * Math.PI) / 180;
  const latitudeDifference = radians(to.lat - from.lat);
  const longitudeDifference = radians(to.lng - from.lng);
  const startLatitude = radians(from.lat);
  const endLatitude = radians(to.lat);
  const haversine =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(startLatitude) *
      Math.cos(endLatitude) *
      Math.sin(longitudeDifference / 2) ** 2;

  return 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

export function parseParkingFacilities(elements = []) {
  const seen = new Set();

  return elements.flatMap((element) => {
    const tags = element.tags || {};
    const id = `${element.type}/${element.id}`;
    const lat = element.lat ?? element.center?.lat;
    const lng = element.lon ?? element.center?.lon;

    if (
      seen.has(id) ||
      tags.amenity !== 'parking' ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng)
    ) {
      return [];
    }

    seen.add(id);
    return [{
      id,
      name: tags.name || tags.operator || 'Unnamed parking facility',
      lat,
      lng,
      fee: tags.fee === 'no' ? 'Free' : tags.fee === 'yes' ? 'Paid' : 'Fee not listed',
      capacity: /^\d+$/.test(tags.capacity || '') ? Number(tags.capacity) : null,
      covered: tags.covered === 'yes' || tags.parking === 'multi-storey' || tags.parking === 'underground',
      evCharging: tags['capacity:charging'] > 0 || tags.charging_station === 'yes' || Boolean(tags['socket:type2']),
      accessible: tags.wheelchair === 'yes',
      open24Hours: tags.opening_hours === '24/7',
      parkingType: tags.parking || '',
      demo: false,
    }];
  });
}