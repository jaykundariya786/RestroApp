import { collection, addDoc, doc, setDoc, getDocs } from "firebase/firestore";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { auth, db } from "./firebase";

export const initializeFirebaseCollections = async () => {
  try {
    // Check if admin user exists
    const usersSnapshot = await getDocs(collection(db, "users"));
    const hasAdminUser = usersSnapshot.docs.some(
      (doc) => doc.data().role === "admin"
    );

    if (!hasAdminUser) {
      console.log("Creating admin user...");
      const adminCredential = await createUserWithEmailAndPassword(
        auth,
        "admin@restaurant.com",
        "admin123"
      );
      await setDoc(doc(db, "users", adminCredential.user.uid), {
        email: "admin@restaurant.com",
        name: "Restaurant Admin",
        role: "admin",
        activeSessionId: null,
        lastLogin: null,
        createdAt: new Date(),
      });
    }

    // Check if settings exist
    const settingsSnapshot = await getDocs(collection(db, "settings"));
    if (settingsSnapshot.empty) {
      console.log("Creating default settings...");
      const defaultSettings = [
        { key: "restaurantName", value: "My Restaurant" },
        { key: "address", value: "123 Main Street, City, State" },
        { key: "phone", value: "(555) 123-4567" },
        { key: "email", value: "info@restaurant.com" },
        { key: "taxRate", value: "10" },
        { key: "currency", value: "INR" },
        { key: "tableCount", value: "20" },
        { key: "darkMode", value: "false" },
        { key: "autoPrint", value: "true" },
      ];

      for (const setting of defaultSettings) {
        await addDoc(collection(db, "settings"), {
          ...setting,
          updatedAt: new Date(),
        });
      }
    }

    // Check if categories exist
    const categoriesSnapshot = await getDocs(collection(db, "categories"));
    if (categoriesSnapshot.empty) {
      console.log("Creating default categories...");
      const defaultCategories = [
        {
          name: "Appetizers",
          description: "Starters and small plates",
          displayOrder: 1,
          active: true,
        },
        {
          name: "Main Courses",
          description: "Primary dishes",
          displayOrder: 2,
          active: true,
        },
        {
          name: "Beverages",
          description: "Drinks and refreshments",
          displayOrder: 3,
          active: true,
        },
        {
          name: "Desserts",
          description: "Sweet endings",
          displayOrder: 4,
          active: true,
        },
      ];

      for (const category of defaultCategories) {
        await addDoc(collection(db, "categories"), {
          ...category,
          createdAt: new Date(),
        });
      }
    }

    console.log("Iinitialized successfully");
    return true;
  } catch (error) {
    console.error("Error initializing:", error);
    return false;
  }
};
