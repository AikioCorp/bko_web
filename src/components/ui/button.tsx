import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#FFBF00] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-[#FFBF00] text-[#0B0B0B] shadow hover:bg-[#E5AB00]",
        destructive:
          "bg-red-600 text-white shadow-sm hover:bg-red-700",
        outline:
          "border border-[#E5E7EB] dark:border-[#262626] bg-white dark:bg-[#141414] text-[#0B0B0B] dark:text-white shadow-sm hover:bg-[#F3F4F6] dark:hover:bg-[#1E1E1E]",
        secondary:
          "bg-[#F3F4F6] dark:bg-[#1E1E1E] text-[#0B0B0B] dark:text-white shadow-sm hover:bg-[#E5E7EB] dark:hover:bg-[#262626]",
        ghost:
          "text-[#374151] dark:text-[#D4D4D8] hover:bg-[#F3F4F6] dark:hover:bg-[#1E1E1E] hover:text-[#0B0B0B] dark:hover:text-white",
        link: "text-[#E5A800] dark:text-[#FFBF00] underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-10 rounded-md px-8",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
