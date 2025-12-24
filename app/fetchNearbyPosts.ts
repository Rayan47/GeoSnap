import { db } from './firebaseConfig';
import {
    collection,
    query,
    orderBy,
    startAt,
    endAt,
    getDocs
} from 'firebase/firestore';
import { geohashQueryBounds, distanceBetween } from 'geofire-common';

export const fetchNearbyPosts = async (center: [number, number], radiusInMeters: number) => {
    // 1. Get the bounds for the query
    const bounds = geohashQueryBounds(center, radiusInMeters);
    const promises = [];

    for (const b of bounds) {
        const q = query(
            collection(db, 'posts'),
            orderBy('geohash'),
            startAt(b[0]),
            endAt(b[1])
        );
        promises.push(getDocs(q));
    }

    // 2. Collect all results from the bounds
    const snapshots = await Promise.all(promises);
    const matchingDocs: any[] = [];

    for (const snap of snapshots) {
        for (const doc of snap.docs) {
            const lat = doc.get('lat');
            const lng = doc.get('lng');

            // 3. Filter out "false positives" (geohashes are squares, radius is a circle)
            const distanceInKm = distanceBetween([lat, lng], center);
            const distanceInM = distanceInKm * 1000;

            if (distanceInM <= radiusInMeters) {
                matchingDocs.push({ id: doc.id, ...doc.data() });
            }
        }
    }

    return matchingDocs;
};