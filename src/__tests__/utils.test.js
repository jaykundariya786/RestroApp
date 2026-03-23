import { cn } from "../lib/utils";

describe("cn utility", () => {
  it("merges class names correctly", () => {
    expect(cn("bg-red-500", "text-white")).toBe("bg-red-500 text-white");
  });

  it("handles conditional class names", () => {
    expect(cn("bg-red-500", true && "text-white", false && "hidden")).toBe(
      "bg-red-500 text-white"
    );
  });

  it("resolves tailwind conflicts", () => {
    expect(cn("p-4", "p-2")).toBe("p-2");
  });
});
