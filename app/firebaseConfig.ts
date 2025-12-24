import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';


const firebaseConfig = {
    apiKey: "AIzaSyD0Q93fbkX7ksMp8e_9FbJNqVYYlXE2oak",
    authDomain: "geosnap-3d4c7.firebaseapp.com",
    projectId: "geosnap-3d4c7",
    storageBucket: "geosnap-3d4c7.firebasestorage.app",
    messagingSenderId: "386377263488",
    appId: "1:386377263488:web:56feceb240f8f1a4f53965",
    measurementId: "G-TX2FHFSEQM"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Initialize GeoFirestore
// Note: GeoFirestore creates a wrapper around your firestore instance
// @ts-ignore


export { db };