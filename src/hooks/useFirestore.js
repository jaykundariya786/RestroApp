import { useEffect, useState } from "react";
import {
  collection,
  query,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  Timestamp,
} from "firebase/firestore";
import { db } from "../lib/firebase";
import { firebaseDocumentService } from "../lib/firebaseDocumentService";

export function useFirestoreCollection(
  collectionName,
  queryConstraints = []
) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const queryConstraint = JSON.stringify(queryConstraints);

  useEffect(() => {
    // Check if Firebase Document Service is enabled and if this collection is controlled
    const serviceConfig = firebaseDocumentService.getConfig();
    const controlledCollections = [
      "orders",
      "menuItems",
      "users",
      "invoices",
      "categories",
    ];

    if (
      !serviceConfig.enabled &&
      controlledCollections.includes(collectionName)
    ) {
      console.log(
        `Firebase Document Service is disabled - blocking access to ${collectionName} collection`
      );
      setData([]);
      setLoading(false);
      setError(
        `Service is disabled. Collection '${collectionName}' is not accessible.`
      );
      return;
    }

    const q = query(collection(db, collectionName), ...queryConstraints);

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((doc) => {
          const data = doc.data();

          // Helper function to safely convert timestamps
          const convertTimestamp = (field) => {
            if (!field) return undefined;
            // If it's already a string (ISO format), return as is
            if (typeof field === "string") return field;
            // If it's a Firestore Timestamp, convert to ISO string
            if (field && typeof field.toDate === "function")
              return field.toDate().toISOString();
            return undefined;
          };

          return {
            id: doc.id,
            ...data,
            // Convert Firestore timestamps to ISO strings for Redux serialization
            ...(data.createdAt && {
              createdAt: convertTimestamp(data.createdAt),
            }),
            ...(data.updatedAt && {
              updatedAt: convertTimestamp(data.updatedAt),
            }),
            ...(data.servedAt && { servedAt: convertTimestamp(data.servedAt) }),
            ...(data.readyAt && { readyAt: convertTimestamp(data.readyAt) }),
            ...(data.startedPreparingAt && {
              startedPreparingAt: convertTimestamp(data.startedPreparingAt),
            }),
            ...(data.billedAt && { billedAt: convertTimestamp(data.billedAt) }),
            ...(data.completedAt && {
              completedAt: convertTimestamp(data.completedAt),
            }),
            ...(data.generatedAt && {
              generatedAt: convertTimestamp(data.generatedAt),
            }),
          };
        });

        setData(items);
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );

    return unsubscribe;
  }, [collectionName, queryConstraint]);

  return { data, loading, error };
}

export function useFirestoreDocument(
  collectionName,
  documentId
) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!documentId) {
      setData(null);
      setLoading(false);
      return;
    }

    // Check if Firebase Document Service is enabled and if this collection is controlled
    const serviceConfig = firebaseDocumentService.getConfig();
    const controlledCollections = [
      "orders",
      "menuItems",
      "users",
      "invoices",
      "categories",
    ];

    if (
      !serviceConfig.enabled &&
      controlledCollections.includes(collectionName)
    ) {
      console.log(
        `Firebase Document Service is disabled - blocking access to ${collectionName} collection`
      );
      setData(null);
      setLoading(false);
      setError(
        `Service is disabled. Collection '${collectionName}' is not accessible.`
      );
      return;
    }

    const unsubscribe = onSnapshot(
      doc(db, collectionName, documentId),
      (doc) => {
        if (doc.exists()) {
          const data = doc.data();

          // Helper function to safely convert timestamps
          const convertTimestamp = (field) => {
            if (!field) return undefined;
            // If it's already a string (ISO format), return as is
            if (typeof field === "string") return field;
            // If it's a Firestore Timestamp, convert to ISO string
            if (field && typeof field.toDate === "function")
              return field.toDate().toISOString();
            return undefined;
          };

          const docData = {
            id: doc.id,
            ...data,
            // Convert Firestore timestamps to ISO strings for Redux serialization
            ...(data.createdAt && {
              createdAt: convertTimestamp(data.createdAt),
            }),
            ...(data.updatedAt && {
              updatedAt: convertTimestamp(data.updatedAt),
            }),
            ...(data.servedAt && { servedAt: convertTimestamp(data.servedAt) }),
            ...(data.readyAt && { readyAt: convertTimestamp(data.readyAt) }),
            ...(data.startedPreparingAt && {
              startedPreparingAt: convertTimestamp(data.startedPreparingAt),
            }),
            ...(data.billedAt && { billedAt: convertTimestamp(data.billedAt) }),
            ...(data.completedAt && {
              completedAt: convertTimestamp(data.completedAt),
            }),
            ...(data.generatedAt && {
              generatedAt: convertTimestamp(data.generatedAt),
            }),
          };
          setData(docData);
        } else {
          setData(null);
        }
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );

    return unsubscribe;
  }, [collectionName, documentId]);

  return { data, loading, error };
}

export async function addDocument(collectionName, data) {
  try {
    // Check if Firebase Document Service is enabled and if this collection is controlled
    const serviceConfig = firebaseDocumentService.getConfig();
    const controlledCollections = [
      "orders",
      "menuItems",
      "users",
      "invoices",
      "categories",
    ];

    if (
      !serviceConfig.enabled &&
      controlledCollections.includes(collectionName)
    ) {
      console.log(
        `Firebase Document Service is disabled - blocking add operation on ${collectionName} collection`
      );
      throw new Error(
        `Service is disabled. Cannot add documents to '${collectionName}' collection.`
      );
    }

    // Filter out undefined values to prevent Firestore errors
    const cleanData = Object.fromEntries(
      Object.entries(data).filter(([key, value]) => {
        const isValid = value !== undefined;
        if (!isValid) {
          console.log(`Filtering out undefined field '${key}' in addDocument`);
        }
        return isValid;
      })
    );

    // Only add if there's actual data to add
    if (Object.keys(cleanData).length === 0) {
      console.warn("No valid data to add for new document");
      throw new Error("No valid data provided for document creation");
    }

    const docRef = await addDoc(collection(db, collectionName), {
      ...cleanData,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    });
    return docRef.id;
  } catch (error) {
    console.error("Firestore addDocument error:", {
      collection: collectionName,
      originalData: data,
      error: error.message,
    });
    throw new Error(error.message);
  }
}

export async function updateDocument(
  collectionName,
  documentId,
  data
) {
  try {
    // Check if Firebase Document Service is enabled and if this collection is controlled
    const serviceConfig = firebaseDocumentService.getConfig();
    const controlledCollections = [
      "orders",
      "menuItems",
      "users",
      "invoices",
      "categories",
    ];

    if (
      !serviceConfig.enabled &&
      controlledCollections.includes(collectionName)
    ) {
      console.log(
        `Firebase Document Service is disabled - blocking update operation on ${collectionName} collection`
      );
      throw new Error(
        `Service is disabled. Cannot update documents in '${collectionName}' collection.`
      );
    }

    // Filter out undefined values and null values to prevent Firestore errors
    // Allow null for specific fields that need to be cleared
    const fieldsAllowingNull = ["currentOrderId"];
    const cleanData = Object.fromEntries(
      Object.entries(data).filter(([key, value]) => {
        const isValid =
          value !== undefined &&
          (value !== null || fieldsAllowingNull.includes(key));
        if (!isValid && !fieldsAllowingNull.includes(key)) {
          console.log(`Filtering out field '${key}' with value:`, value);
        }
        return isValid;
      })
    );

    // Only update if there's actual data to update
    if (Object.keys(cleanData).length === 0) {
      console.warn("No valid data to update for document:", documentId);
      return;
    }

    const updatePayload = {
      ...cleanData,
      updatedAt: Timestamp.now(),
    };

    await updateDoc(doc(db, collectionName, documentId), updatePayload);
  } catch (error) {
    console.error("Firestore updateDocument error:", {
      collection: collectionName,
      documentId,
      originalData: data,
      cleanData: Object.fromEntries(
        Object.entries(data).filter(
          ([_, value]) => value !== undefined && value !== null
        )
      ),
      error: error.message,
    });
    throw new Error(`Failed to update ${collectionName}: ${error.message}`);
  }
}

export async function deleteDocument(
  collectionName,
  documentId
) {
  try {
    // Check if Firebase Document Service is enabled and if this collection is controlled
    const serviceConfig = firebaseDocumentService.getConfig();
    const controlledCollections = [
      "orders",
      "menuItems",
      "users",
      "invoices",
      "categories",
    ];

    if (
      !serviceConfig.enabled &&
      controlledCollections.includes(collectionName)
    ) {
      console.log(
        `Firebase Document Service is disabled - blocking delete operation on ${collectionName} collection`
      );
      throw new Error(
        `Service is disabled. Cannot delete documents from '${collectionName}' collection.`
      );
    }

    await deleteDoc(doc(db, collectionName, documentId));
  } catch (error) {
    throw new Error(error.message);
  }
}
