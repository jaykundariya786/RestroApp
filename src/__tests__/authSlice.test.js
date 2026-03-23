import authReducer, { setUser, setLoading, setError, resetAuth } from "../store/authSlice";

describe("authSlice", () => {
  const initialState = {
    user: null,
    isLoading: true,
    error: null,
    isInitialized: false,
  };

  it("should handle initial state", () => {
    expect(authReducer(undefined, { type: "unknown" })).toEqual(initialState);
  });

  it("should handle setUser", () => {
    const user = {
      uid: "123",
      email: "test@example.com",
      name: "Test User",
      role: "admin",
    };
    const actual = authReducer(initialState, setUser(user));
    expect(actual.user).toEqual(user);
    expect(actual.isLoading).toBe(false);
    expect(actual.isInitialized).toBe(true);
  });

  it("should handle setLoading", () => {
    const actual = authReducer(initialState, setLoading(false));
    expect(actual.isLoading).toBe(false);
    expect(actual.isInitialized).toBe(true);
  });

  it("should handle setError", () => {
    const actual = authReducer(initialState, setError("Error message"));
    expect(actual.error).toBe("Error message");
    expect(actual.isLoading).toBe(false);
    expect(actual.isInitialized).toBe(true);
  });

  it("should handle resetAuth", () => {
    const stateWithUser = {
      user: { uid: "1", email: "a@b.com", name: "Waiter", role: "waiter" },
      isLoading: false,
      error: null,
      isInitialized: true,
    };
    const actual = authReducer(stateWithUser, resetAuth());
    expect(actual).toEqual(initialState);
  });
});
