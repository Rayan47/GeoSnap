import { db } from './firebaseConfig';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { geohashForLocation } from 'geofire-common';

export interface PostData {
    imageUrl: string;
    lat: number;
    lng: number;
}

export const savePost = async (data: PostData) => {
    // 1. Calculate the Geohash
    const hash = geohashForLocation([data.lat, data.lng]);

    // 2. Prepare the document
    const postDoc = {
        imageUrl: data.imageUrl,
        lat: data.lat,
        lng: data.lng,
        geohash: hash, // Used for querying
        createdAt: serverTimestamp(),
    };

    // 3. Save using standard Firestore SDK

    try {
        console.log(postDoc);
        const docRef = await addDoc(collection(db, 'posts'), postDoc);
        console.log("Post saved with ID: ", docRef.id);
    } catch (e) {
        console.error("Error adding document: ", e);
    }
};