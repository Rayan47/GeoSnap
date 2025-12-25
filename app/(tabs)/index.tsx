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
import { WebView } from 'react-native-webview';

export default function App() {
    const [location, setLocation] = useState<LocationObjectCoords | null>(null);
    const [posts, setPosts] = useState<PostData[]>([]);
    // 1. Create a reference to the MapView component
    const mapRef = useRef<MapView>(null);
    const [selectedPost, setSelectedPost] = useState<PostData | null>(null);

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
            let nearbyPosts: PostData[];
            if(location) {
                nearbyPosts = await fetchNearbyPosts([location.latitude, location.longitude], radiusInMeters);
            }else{
                nearbyPosts = await fetchNearbyPosts([0, 0], radiusInMeters);
            }
            console.log(nearbyPosts);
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
                        coordinate={{ latitude: post.lat, longitude: post.lng }}
                        onPress={() => setSelectedPost(post)} // This replaces the Callout
                    >
                        <View style={styles.customMarker}>
                            <View style={styles.markerDot} />
                        </View>
                    </Marker>
                ))}

            </MapView>
            {selectedPost && (
                <View style={styles.previewCardContainer}>
                    <View style={styles.previewCard}>
                        <Image
                            source={require('@/assets/images/Mario.png')}
                            style={styles.previewImage}
                            resizeMode="cover"
                        />
                        <View style={styles.previewDetails}>
                            <Text style={styles.previewTitle}>Geolocked Photo</Text>
                            <Text style={styles.previewMeta}>
                                {selectedPost.lat.toFixed(4)}, {selectedPost.lng.toFixed(4)}
                            </Text>
                        </View>
                        <TouchableOpacity
                            style={styles.closeButton}
                            onPress={() => setSelectedPost(null)}
                        >
                            <Ionicons name="close" size={20} color="white" />
                        </TouchableOpacity>
                    </View>
                </View>
            )}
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
    container: { flex: 1, backgroundColor: '#f0f0f0' },
    map: { width: '100%', height: '100%' },

    // --- Custom Marker Style ---
    customMarker: {
        height: 20,
        width: 20,
        backgroundColor: 'rgba(0, 0, 0, 0.2)',
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
    markerDot: {
        height: 12,
        width: 12,
        backgroundColor: 'black',
        borderRadius: 6,
        borderWidth: 2,
        borderColor: 'white',
    },

    // --- Preview Card Styles ---
    previewCardContainer: {
        position: 'absolute',
        top: 60, // Shows at the top to stay clear of your bottom buttons
        left: 20,
        right: 20,
        zIndex: 10,
    },
    previewCard: {
        backgroundColor: 'gray',
        borderRadius: 10,
        flexDirection: 'row',
        padding: 10,
        alignItems: 'center',
        // Shadow for iOS
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.15,
        shadowRadius: 10,
        // Elevation for Android
        elevation: 10,
    },
    previewImage: {
        width: 70,
        height: 70,
        borderRadius: 12,
        backgroundColor: '#eee',
    },
    previewDetails: {
        marginLeft: 15,
        flex: 1,
    },
    previewTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#1a1a1a',
    },
    previewMeta: {
        fontSize: 12,
        color: '#666',
        marginTop: 4,
    },
    closeButton: {
        backgroundColor: '#000',
        borderRadius: 15,
        padding: 4,
        marginLeft: 10,
    },

    // --- Bottom Buttons (Updated) ---
    buttonContainer: {
        position: 'absolute',
        bottom: 40,
        left: 20,
        right: 20,
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    iconButton: {
        backgroundColor: 'white',
        paddingVertical: 12,
        paddingHorizontal: 20,
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 30,
        elevation: 8,
        shadowColor: '#000',
        shadowOpacity: 0.2,
        shadowRadius: 5,
    },
    postButton: {
        backgroundColor: 'black',
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 14,
        paddingHorizontal: 25,
        borderRadius: 30,
        elevation: 8,
    },
    postText: {
        color: 'white',
        fontWeight: 'bold',
        marginLeft: 8,
        fontSize: 16,
    },
    RecenterButton: {
        color: 'black',
        fontWeight: '600',
        marginLeft: 8,
    },
});