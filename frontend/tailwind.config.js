/** @type {import('tailwindcss').Config} */
module.exports = {
    // `overline` is a Tailwind utility; without this an app's own eyebrow-label class draws a line above the text.
    blocklist: ["overline"],
    darkMode: ["class"],
    content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./public/index.html"
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter Variable', 'Inter', 'Helvetica Neue', 'Arial', 'sans-serif'],
        serif: ['Inter Variable', 'Inter', 'Helvetica Neue', 'Arial', 'sans-serif'],
        mono: ['Inter Variable', 'Inter', 'Helvetica Neue', 'Arial', 'sans-serif'],
      },
      // One step larger than Tailwind's own, so small print is easy to read
      fontSize: {
        xs: ['14px', '20px'],
        sm: ['16px', '24px'],
        base: ['17px', '26px'],
        lg: ['19px', '28px'],
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)'
      },
      colors: {
        // The shop's colours by role. Each mode (see index.css, [data-mode]) fills them with its own
        // palette, so text-ao-ink or bg-ao-raised/70 follow whichever look the customer chose.
        ao: {
          'page': 'rgb(var(--ao-page) / <alpha-value>)',
          'raised': 'rgb(var(--ao-raised) / <alpha-value>)',
          'well': 'rgb(var(--ao-well) / <alpha-value>)',
          'sunk': 'rgb(var(--ao-sunk) / <alpha-value>)',
          'line': 'rgb(var(--ao-line) / <alpha-value>)',
          'line-strong': 'rgb(var(--ao-line-strong) / <alpha-value>)',
          'ink': 'rgb(var(--ao-ink) / <alpha-value>)',
          'ink-2': 'rgb(var(--ao-ink-2) / <alpha-value>)',
          'muted': 'rgb(var(--ao-muted) / <alpha-value>)',
          'faint': 'rgb(var(--ao-faint) / <alpha-value>)',
          'accent': 'rgb(var(--ao-accent) / <alpha-value>)',
          'accent-soft': 'rgb(var(--ao-accent-soft) / <alpha-value>)',
          'btn': 'rgb(var(--ao-btn) / <alpha-value>)',
          'btn-ink': 'rgb(var(--ao-btn-ink) / <alpha-value>)',
          'btn-hover': 'rgb(var(--ao-btn-hover) / <alpha-value>)',
          'pop': 'rgb(var(--ao-pop) / <alpha-value>)',
          'pop-fill': 'rgb(var(--ao-pop-fill) / <alpha-value>)',
          'pop-ink': 'rgb(var(--ao-pop-ink) / <alpha-value>)',
          'alert': 'rgb(var(--ao-alert) / <alpha-value>)',
          'hilite': 'rgb(var(--ao-hilite) / <alpha-value>)',
          'good': 'rgb(var(--ao-good) / <alpha-value>)',
          'chrome': 'rgb(var(--ao-chrome) / <alpha-value>)',
          'gilt': 'rgb(var(--ao-gilt) / <alpha-value>)',
        },
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))'
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))'
        },
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))'
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))'
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))'
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))'
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))'
        },
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        chart: {
          '1': 'hsl(var(--chart-1))',
          '2': 'hsl(var(--chart-2))',
          '3': 'hsl(var(--chart-3))',
          '4': 'hsl(var(--chart-4))',
          '5': 'hsl(var(--chart-5))'
        }
      },
      keyframes: {
        'accordion-down': {
          from: {
            height: '0'
          },
          to: {
            height: 'var(--radix-accordion-content-height)'
          }
        },
        'accordion-up': {
          from: {
            height: 'var(--radix-accordion-content-height)'
          },
          to: {
            height: '0'
          }
        }
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out'
      }
    }
  },
  plugins: [require("tailwindcss-animate")],
};