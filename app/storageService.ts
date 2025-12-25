import Uuid from "expo-modules-core/src/uuid";

{/*

import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';

const storage = getStorage();

export const uploadImageAndGetUrl = async (uri: string): Promise<string> => {
    // 1. Convert URI to Blob
    const response = await fetch(uri);
    const blob = await response.blob();

    // 2. Create a unique filename
    const filename = `posts/${Date.now()}-${Math.random().toString(36).substring(7)}.jpg`;
    const storageRef = ref(storage, filename);

    // 3. Upload and return the public URL
    await uploadBytes(storageRef, blob);
    return await getDownloadURL(storageRef);
};

 */}

export const uploadImageAndGetUrl = async (uri: string): Promise<string> => {
    return Uuid.v4();
}

