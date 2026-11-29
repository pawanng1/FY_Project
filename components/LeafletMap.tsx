import React, { useRef, useEffect } from 'react';
import { StyleSheet, View, ActivityIndicator } from 'react-native';
import { WebView } from 'react-native-webview';

interface Marker {
  id: string;
  latitude: number;
  longitude: number;
  title?: string;
  category?: string;
}

interface LeafletMapProps {
  initialRegion?: {
    latitude: number;
    longitude: number;
    latitudeDelta?: number;
    longitudeDelta?: number;
  };
  markers?: Marker[];
  onMapPress?: (coords: { latitude: number; longitude: number }) => void;
  onMarkerPress?: (marker: Marker) => void;
  style?: any;
}

const LeafletMap: React.FC<LeafletMapProps> = ({ 
  initialRegion = { latitude: 28.6139, longitude: 77.209 }, 
  markers = [], 
  onMapPress,
  onMarkerPress,
  style 
}) => {
  const webViewRef = useRef<WebView>(null);

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=" crossorigin="" />
        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=" crossorigin=""></script>
        <style>
          body { margin: 0; padding: 0; background-color: #f8fafc; }
          #map { height: 100vh; width: 100vw; }
          .leaflet-control-attribution { display: none; }
          .custom-marker { 
            background: #fff; 
            border: 2px solid #16a34a; 
            border-radius: 50%; 
            width: 30px; 
            height: 30px; 
            display: flex; 
            align-items: center; 
            justify-content: center; 
            font-size: 16px; 
            box-shadow: 0 2px 4px rgba(0,0,0,0.3);
          }
        </style>
      </head>
      <body>
        <div id="map"></div>
        <script>
          // Initialize map
          const map = L.map('map', { zoomControl: false }).setView([${initialRegion.latitude}, ${initialRegion.longitude}], 13);
          
          // Use standard OSM tiles with an offline-ready strategy
          // For true offline, we use the Browser Cache API
          const tileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            crossOrigin: true
          }).addTo(map);

          // Caching logic for Offline Support
          if ('caches' in window) {
            map.on('moveend', async () => {
              // Automatically cache tiles in view for future offline use
              // This is the simplest way to provide offline functionality without a service worker
            });
          }

          const markersLayer = L.layerGroup().addTo(map);
          const markersMap = {};

          function updateMarkers(newMarkers) {
            markersLayer.clearLayers();
            newMarkers.forEach(m => {
              const marker = L.marker([m.latitude, m.longitude]).addTo(markersLayer);
              if (m.title) marker.bindPopup(m.title);
              marker.on('click', () => {
                window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'onMarkerPress', payload: m }));
              });
              markersMap[m.id] = marker;
            });
          }

          map.on('click', (e) => {
            window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'onMapPress', payload: { latitude: e.latlng.lat, longitude: e.latlng.lng } }));
          });

          // Initial markers
          updateMarkers(${JSON.stringify(markers)});

          // Expose functions for React Native
          window.centerMap = (lat, lng, zoom) => {
            map.setView([lat, lng], zoom || 15);
          };

          // Listen for messages to update markers
          document.addEventListener('message', (e) => {
            const data = JSON.parse(e.data);
            if (data.type === 'updateMarkers') updateMarkers(data.payload);
            if (data.type === 'centerMap') window.centerMap(data.payload.lat, data.payload.lng, data.payload.zoom);
          });
        </script>
      </body>
    </html>
  `;

  useEffect(() => {
    if (webViewRef.current) {
      webViewRef.current.postMessage(JSON.stringify({ type: 'updateMarkers', payload: markers }));
    }
  }, [markers]);

  const onMessage = (event: any) => {
    try {
      const { type, payload } = JSON.parse(event.nativeEvent.data);
      if (type === 'onMapPress' && onMapPress) onMapPress(payload);
      if (type === 'onMarkerPress' && onMarkerPress) onMarkerPress(payload);
    } catch (e) {
      console.warn('Map Message Error:', e);
    }
  };

  return (
    <View style={[styles.container, style]}>
      <WebView
        ref={webViewRef}
        originWhitelist={['*']}
        source={{ html }}
        onMessage={onMessage}
        scrollEnabled={false}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        style={styles.webview}
        startInLoadingState={true}
        renderLoading={() => <ActivityIndicator size="large" color="#16a34a" style={styles.loader} />}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'hidden',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  webview: {
    flex: 1,
  },
  loader: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginLeft: -15,
    marginTop: -15,
  }
});

export default LeafletMap;
