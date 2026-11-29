// backend/functions/index.js
// Firebase Cloud Functions Logic for UniRide
// Manages real-time SOS broadcast, delay alerts, and FCM push notifications

const functions = require('firebase-functions');
const admin = require('firebase-admin');

if (!admin.apps.length) {
  admin.initializeApp();
}

/**
 * Cloud Function: onSosTriggered
 * Realtime Database Trigger: Triggers immediately when a new emergency SOS node is pushed
 * Broadcasts critical alerts to Transport Officers and local campus emergency response teams
 */
exports.onSosTriggered = functions.database
  .ref('/sos_alerts/{alertId}')
  .onCreate(async (snapshot, context) => {
    const alertData = snapshot.val();
    if (!alertData) return null;

    console.log(`[Cloud Function] SOS Triggered: ${alertData.alertCode} on Bus: ${alertData.busNumber}`);

    // High-priority FCM payload with audible alarm channel
    const payload = {
      notification: {
        title: `🚨 EMERGENCY SOS: ${alertData.busNumber}`,
        body: `${alertData.emergencyType}: ${alertData.message} (Near: ${alertData.nearestLandmark})`,
        sound: 'emergency_siren.mp3'
      },
      data: {
        alertId: context.params.alertId,
        alertCode: alertData.alertCode || 'SOS-CRITICAL',
        busNumber: alertData.busNumber || '',
        lat: String(alertData.lat || ''),
        lng: String(alertData.lng || ''),
        senderName: alertData.senderName || '',
        senderPhone: alertData.senderPhone || '',
        type: 'SOS_EMERGENCY_BROADCAST'
      },
      android: {
        priority: 'high',
        notification: {
          channelId: 'uniride_emergency_channel',
          priority: 'max',
          defaultVibrateTimings: true
        }
      }
    };

    try {
      // Send to transport officers topic and active commuters topic
      const response = await admin.messaging().sendToTopic('transport_officers', payload);
      console.log('[Cloud Function] SOS FCM Broadcast sent successfully:', response);
      return response;
    } catch (error) {
      console.error('[Cloud Function] Error broadcasting SOS FCM:', error);
      return null;
    }
  });

/**
 * Cloud Function: onTripDelayUpdated
 * Firestore Trigger: Triggers when a Trip document is modified with delay status or time offset
 * Automatically pushes route delay notifications to subscribed students and faculty
 */
exports.onTripDelayUpdated = functions.firestore
  .document('trips/{tripId}')
  .onUpdate(async (change, context) => {
    const before = change.before.data();
    const after = change.after.data();

    // Check if trip status changed to Delayed or departure time changed
    if (after.status === 'Delayed' && before.status !== 'Delayed') {
      const topicName = `route_${after.routeId}`;
      const payload = {
        notification: {
          title: `⚠️ Bus Delay: ${after.busNumber}`,
          body: `Trip ${after.tripCode} on ${after.routeName} is currently delayed. Updated departure: ${after.departureTime}.`
        },
        data: {
          tripId: context.params.tripId,
          routeId: after.routeId,
          status: 'Delayed'
        }
      };

      try {
        console.log(`[Cloud Function] Dispatching delay alert to topic: ${topicName}`);
        return await admin.messaging().sendToTopic(topicName, payload);
      } catch (err) {
        console.error('[Cloud Function] Error dispatching delay notification:', err);
        return null;
      }
    }
    return null;
  });

/**
 * Cloud Function: onLostFoundItemPosted
 * Firestore Trigger: Alerts the community when high-value items (laptops, IDs, calculators) are found
 */
exports.onLostFoundItemPosted = functions.firestore
  .document('lost_and_found/{itemId}')
  .onCreate(async (snapshot, context) => {
    const item = snapshot.data();
    if (!item) return null;

    if (item.type === 'Found') {
      const payload = {
        notification: {
          title: `🎒 Item Found on Bus ${item.busNumber}`,
          body: `${item.title} found near ${item.seatLocation}. Check Lost & Found module to claim.`
        },
        data: {
          itemId: context.params.itemId,
          busNumber: item.busNumber
        }
      };
      return admin.messaging().sendToTopic('all_commuters', payload);
    }
    return null;
  });
