import React, { useState, useEffect, useRef } from 'react'; // Added useRef
import { StyleSheet, View, TouchableOpacity, Text, Image } from 'react-native';
import MapView, { Marker, Callout } from 'react-native-maps';
import * as Location from 'expo-location';
import { LocationObjectCoords } from 'expo-location';
import { Ionicons } from '@expo/vector-icons'; // Built-in with Expo
import * as Haptics from 'expo-haptics';
import {savePost, PostData} from "@/app/savePost";
import {fetchNearbyPosts} from "@/app/fetchNearbyPosts";
import {uploadImageAndGetUrl} from "@/app/storageService";
import * as ImagePicker from 'expo-image-picker';

export default function App() {
    const [location, setLocation] = useState<LocationObjectCoords | null>(null);
    const [posts, setPosts] = useState<PostData[]>([]);
    // 1. Create a reference to the MapView component
    const mapRef = useRef<MapView>(null);
    const recenter = () => {

        if (location) {
            mapRef.current?.animateToRegion({
                latitude: location.latitude,
                longitude: location.longitude,
                latitudeDelta: 0.01,
                longitudeDelta: 0.01,
            }, 1000);
        }
    };

    const handlePostPhoto = async () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        const permissionResult = await ImagePicker.requestCameraPermissionsAsync();

        if (!permissionResult.granted) {
            alert("You refused to allow this app to access your camera!");
            return;
        }

        // 2. Launch Camera
        const result = await ImagePicker.launchCameraAsync({
            allowsEditing: true,
            aspect: [4, 3],
            quality: 0.5, // Keep file size small for Alpha
        });

        if (!result.canceled && location) {
            try {
                const localUri = result.assets[0].uri;

                // 3. Upload to Firebase Storage
                const firebaseUrl = await uploadImageAndGetUrl(localUri);

                // 4. Save metadata + geohash to Firestore
                await savePost({
                    imageUrl: firebaseUrl,
                    lat: location.latitude,
                    lng: location.longitude,
                });

                alert("Photo geolocked successfully!");
            } catch (error) {
                console.error(error);
                alert("Upload failed.");
            }
        }
        recenter();
    };
    useEffect(() => {
        (async () => {
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') return;

            const userLocation = await Location.getCurrentPositionAsync({});
            const { latitude, longitude } = userLocation.coords;

            setLocation(userLocation.coords);

            // 2. Animate to the user's location once coordinates are fetched
            mapRef.current?.animateToRegion({
                latitude,
                longitude,
                latitudeDelta: 0.01, // Smaller number = higher zoom
                longitudeDelta: 0.01,
            }, 1000); // 1000ms duration for the animation
        })();
    }, []);
    useEffect(() => {
        const loadMarkers = async () => {
            const radiusInMeters = 5000; // 5km radius
            let nearbyPosts: PostData[] = [];
            if(location) {
                nearbyPosts = await fetchNearbyPosts([location.latitude, location.longitude], radiusInMeters);
            }else{
                nearbyPosts = await fetchNearbyPosts([0, 0], radiusInMeters);
            }
            setPosts(nearbyPosts as PostData[]);
        };

        loadMarkers();
    }, [location]);

    return (
        <View style={styles.container}>
            <MapView
                ref={mapRef} // 3. Attach the reference here
                style={styles.map}
                initialRegion={{
                    latitude: 37.78825,
                    longitude: -122.4324,
                    latitudeDelta: 0.0922,
                    longitudeDelta: 0.0421,
                }}
            >
                {location && (
                    <Marker
                        coordinate={{
                            latitude: location.latitude,
                            longitude: location.longitude,
                        }}
                        title="You are here"
                    />
                )}
                {posts.map((post) => (
                    <Marker
                        key={post.imageUrl}
                        coordinate={{
                            latitude: post.lat,
                            longitude: post.lng,
                        }}
                    >
                        {/* 4. Use a Callout to show the image when a marker is tapped */}
                        <Callout>
                            <View style={styles.calloutContainer}>
                                <Image
                                    source={{ uri: post.imageUrl }}
                                    style={styles.markerImage}
                                    resizeMode="cover"
                                />
                            </View>
                        </Callout>
                    </Marker>
                ))}

            </MapView>
            <View style={styles.buttonContainer}>
                {/* Recenter Button */}
                <TouchableOpacity style={styles.iconButton} onPress={recenter}>
                    <Ionicons name="locate" size={24} color="black" />
                    <Text style={styles.RecenterButton}>Recenter</Text>
                </TouchableOpacity>

                {/* Post Photo Button */}
                <TouchableOpacity style={styles.postButton} onPress={handlePostPhoto}>
                    <Ionicons name="camera" size={28} color="white" />
                    <Text style={styles.postText}>Post Photo</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    map: { width: '100%', height: '100%' },
    markerImage: {
        width: '100%',
        height: '100%',
    },

    // 1. Position the container at the bottom
    buttonContainer: {
        position: 'absolute',
        bottom: 40, // Space from bottom of screen
        left: 20,
        right: 20,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },

    // 2. Circular button for recentering
    iconButton: {
        backgroundColor: 'white',
        padding: 12,
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 30,
        elevation: 5, // Shadow for Android
        shadowColor: '#000', // Shadow for iOS
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
    },

    // 3. Main action button (Call to Action)
    postButton: {
        backgroundColor: 'black', // iOS Blue
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 25,
        borderRadius: 30,
        elevation: 5,
    },
    postText: {
        color: 'white',
        fontWeight: 'bold',
        marginLeft: 8,
        fontSize: 16,
    },
    RecenterButton: {
        color: 'black',
        fontWeight: 'bold',
        marginLeft: 8,
        fontSize: 16,
    },
    calloutContainer: {
        width: 150,
        height: 100,
        borderRadius: 10,
        overflow: 'hidden',
    },
});