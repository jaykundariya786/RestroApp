
import {
  collection,
  query,
  orderBy,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  Timestamp,
} from "firebase/firestore";
import { db } from "./firebase";

export class TableLocationService {
  // Subscribe to all table locations with real-time updates
  static subscribeToTableLocations(
    tableId,
    callback
  ) {
    const q = query(
      collection(db, "tables", tableId, "locations"),
      orderBy("name", "asc")
    );

    return onSnapshot(q, (snapshot) => {
      const locations = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        createdAt:
          doc.data().createdAt instanceof Timestamp
            ? doc.data().createdAt.toDate().toISOString()
            : doc.data().createdAt,
        updatedAt:
          doc.data().updatedAt instanceof Timestamp
            ? doc.data().updatedAt.toDate().toISOString()
            : doc.data().updatedAt,
      }));

      callback(locations);
    });
  }

  // Add a new table location
  static async addTableLocation(
    tableId,
    location
  ) {
    const locationData = {
      ...location,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    };

    const docRef = await addDoc(
      collection(db, "tables", tableId, "locations"),
      locationData
    );
    return docRef.id;
  }

  // Update a table location
  static async updateTableLocation(
    tableId,
    locationId,
    updates
  ) {
    const locationRef = doc(db, "tables", tableId, "locations", locationId);
    await updateDoc(locationRef, {
      ...updates,
      updatedAt: Timestamp.now(),
    });
  }

  // Delete a table location
  static async deleteTableLocation(
    tableId,
    locationId
  ) {
    const locationRef = doc(db, "tables", tableId, "locations", locationId);
    await deleteDoc(locationRef);
  }

  // Get all unique location names across all tables
  static subscribeToAllLocationNames(callback) {
    // This would require a more complex query or aggregation
    // For now, we'll implement a simple version that gets locations from a specific table
    // In a real implementation, you might want to maintain a separate "locationNames" collection
    const locationNames = new Set();
    
    // You would need to implement this based on your specific requirements
    // For example, by querying all tables and their subcollections
    callback(Array.from(locationNames));
  }
}
