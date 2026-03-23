import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { setUser, setLoading, setError } from "../store/authSlice";
import {
  onAuthChange,
  signIn as authSignIn,
  signOut as authSignOut,
  getStoredUser,
} from "../lib/auth";
import { useNavigation } from "@react-navigation/native";

export function useAuth() {
  const navigation = useNavigation();
  const dispatch = useDispatch();
  const { user, isLoading, error } = useSelector(
    (state) => state.auth
  );

  useEffect(() => {
    let mounted = true;

    // 1. Storage-First Check: 
    // Try to restore user instantly from AsyncStorage before the listener even fires.
    getStoredUser().then(storedUser => {
      if (mounted && storedUser) {
        const user = {
          uid: storedUser.uid,
          email: storedUser.email,
          name: storedUser.name,
          role: storedUser.role,
          activeSessionId: storedUser.activeSessionId,
        };
        dispatch(setUser(user));
        // We set loading false here because we have a valid-looking user. 
        // The AppNavigator will show the Dashboard instantly.
        dispatch(setLoading(false));
      }
    });

    // 2. Auth Listener:
    // Handles formal Firebase authentication and background updates.
    const unsubscribe = onAuthChange((authUser) => {
      if (mounted) {
        const user = authUser
          ? {
              uid: authUser.uid,
              email: authUser.email,
              name: authUser.name,
              role: authUser.role,
              activeSessionId: authUser.activeSessionId,
            }
          : null;
        
        // If we already set the user from storage, this will just confirm it.
        // If user is null, it will push them to login.
        dispatch(setUser(user));
        dispatch(setLoading(false));
      }
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, [dispatch]);

  const signIn = async (email, password, role) => {
    try {
      dispatch(setLoading(true));
      dispatch(setError(null));
      
      // Perform Auth
      const authUser = await authSignIn(email, password, role);
      
      // Instant Success Response:
      // We don't wait for the onAuthChange listener to fire. 
      // We update the state IMMEDIATELY so the view switches to Dashboard instantly.
      const user = {
        uid: authUser.uid,
        email: authUser.email,
        name: authUser.name,
        role: authUser.role,
        activeSessionId: authUser.activeSessionId,
      };
      
      dispatch(setUser(user));
      dispatch(setLoading(false));
      
      return authUser;
    } catch (error) {
      dispatch(setError(error.message));
      dispatch(setLoading(false));
      throw error;
    }
  };

  const signOut = async () => {
    try {
      dispatch(setLoading(true));
      await authSignOut();
      dispatch(setUser(null));
      dispatch(setLoading(false));
      navigation.reset({
        index: 0,
        routes: [{ name: 'Login' }],
      });
    } catch (error) {
      dispatch(setError(error.message));
      dispatch(setLoading(false));
    }
  };

  return {
    user,
    isLoading,
    isInitialized: useSelector((state) => state.auth.isInitialized),
    error,
    signIn,
    signOut,
  };
}
