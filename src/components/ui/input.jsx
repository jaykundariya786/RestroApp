import * as React from "react";
import { TextInput } from "react-native";
import { cn } from "../../lib/utils";

const Input = React.forwardRef(
  ({ className, ...props }, ref) => {
    return (
      <TextInput
        ref={ref}
        className={cn(
          "h-10 w-full rounded-md border border-input bg-background px-3 text-base text-foreground leading-tight",
          className
        )}
        placeholderTextColor="#64748b"
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };
